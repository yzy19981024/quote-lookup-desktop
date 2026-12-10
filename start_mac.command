#!/bin/bash
# 开发/源码运行入口。正式交付桌面版请双击 dist 中的 .app。
cd "$(dirname "$0")"
if ! command -v python3 >/dev/null 2>&1; then echo "未检测到 Python 3，请安装 Python 3.11+ 或使用正式打包版。"; read -r; exit 1; fi
python3 -m pip install -r requirements.txt
python3 -m uvicorn app.main:app --host 127.0.0.1 --port 8765
