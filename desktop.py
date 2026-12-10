"""桌面版启动入口。

运行流程：
1. 根据操作系统选择用户数据目录，不把数据库写入安装目录；
2. 首次运行时仅将安装包内的初始数据库复制到用户数据目录；
3. 在随机可用的本机端口启动 FastAPI；
4. 使用 Qt WebEngine 在独立窗口显示页面；
5. 关闭窗口时请求 Uvicorn 停止，并等待服务线程退出。

维护提示：若要修改产品名称，请同步检查 app_name、窗口标题、安装脚本和 README。
"""
from __future__ import annotations

import os
import shutil
import socket
import sys
import threading
import time
import urllib.request
from pathlib import Path


def resource_dir() -> Path:
    """返回源码目录或 PyInstaller 解包目录。"""
    return Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))


def user_data_dir() -> Path:
    """返回跨平台、稳定且不随软件升级删除的用户数据目录。"""
    home = Path.home()
    if sys.platform == "darwin":
        path = home / "Library" / "Application Support" / "QuoteLookup"
    elif sys.platform == "win32":
        base = Path(os.environ.get("LOCALAPPDATA", home / "AppData" / "Local"))
        path = base / "QuoteLookup"
    else:
        base = Path(os.environ.get("XDG_DATA_HOME", home / ".local" / "share"))
        path = base / "QuoteLookup"
    path.mkdir(parents=True, exist_ok=True)
    return path


# 必须在导入 app.main 之前设置环境变量，确保数据库路径已切换到用户数据目录。
DATA_HOME = user_data_dir()
os.environ["QUOTE_LOOKUP_DATA_DIR"] = str(DATA_HOME)
seed_database = resource_dir() / "data" / "quotes.db"
user_database = DATA_HOME / "quotes.db"
if not user_database.exists() and seed_database.exists():
    shutil.copy2(seed_database, user_database)

from PySide6.QtCore import QUrl  # noqa: E402
from PySide6.QtWidgets import QApplication, QMainWindow, QMessageBox  # noqa: E402
from PySide6.QtWebEngineWidgets import QWebEngineView  # noqa: E402
import uvicorn  # noqa: E402
from app.main import app  # noqa: E402


APP_NAME = "本地报价查询系统"


def free_port() -> int:
    """让操作系统分配一个当前空闲的本机端口。"""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


class ServerThread(threading.Thread):
    """运行本地 API 的后台线程。"""

    def __init__(self, port: int):
        super().__init__(name="QuoteLookup-API", daemon=True)
        config = uvicorn.Config(
            app,
            host="127.0.0.1",
            port=port,
            log_level="warning",
            access_log=False,
            reload=False,
        )
        self.server = uvicorn.Server(config)

    def run(self) -> None:
        self.server.run()

    def stop(self) -> None:
        """通知服务退出，并等待最多 10 秒，避免窗口关闭后遗留服务线程。"""
        self.server.should_exit = True
        self.join(timeout=10)
        if self.is_alive():
            # 给 Uvicorn 一个强制退出请求；不使用 os._exit，避免损坏 SQLite 写入。
            self.server.force_exit = True
            self.join(timeout=3)


class MainWindow(QMainWindow):
    def __init__(self, port: int, server: ServerThread):
        super().__init__()
        self.server = server
        self.setWindowTitle(APP_NAME)
        self.resize(1450, 950)
        self.setMinimumSize(900, 650)
        self.view = QWebEngineView(self)
        self.view.setUrl(QUrl(f"http://127.0.0.1:{port}"))
        self.setCentralWidget(self.view)

    def closeEvent(self, event) -> None:  # noqa: N802 - Qt 固定方法名
        self.server.stop()
        event.accept()


def main() -> int:
    qt = QApplication(sys.argv)
    qt.setApplicationName("QuoteLookup")
    qt.setOrganizationName("QuoteLookup")

    port = free_port()
    server = ServerThread(port)
    server.start()

    # 最多等待 10 秒；每 100 毫秒检查一次服务是否已能响应。
    ready = False
    for _ in range(100):
        if not server.is_alive():
            break
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=0.3):
                ready = True
                break
        except Exception:
            time.sleep(0.1)

    if not ready:
        server.stop()
        QMessageBox.critical(
            None,
            "启动失败",
            f"本地服务启动失败。\n请检查用户数据目录：{DATA_HOME}",
        )
        return 1

    window = MainWindow(port, server)
    window.show()
    result = qt.exec()
    server.stop()
    return result


if __name__ == "__main__":
    sys.exit(main())
