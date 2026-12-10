# 本地报价查询系统 V3.0

本项目是本地单机报价查询和数据库管理软件。当前交付目录包含：FastAPI 本地服务、浏览器开发运行入口、PySide6 独立桌面窗口入口、Mac/Windows 构建脚本，以及已迁移的报价数据库。

## 1. 重要数据保护说明

- 原始上传数据库文件没有被覆盖；升级工作在独立副本中完成。
- `data/quotes.db` 是本次升级副本，包含原有 919 条报价记录。
- 启动时会检查数据库结构。旧版数据库升级前会通过 SQLite backup API 创建一致性备份。
- 正式桌面版将数据库放在系统用户数据目录，不放在 `.app` 或 EXE 安装目录。程序更新不覆盖用户数据库。
- 删除单条报价、批量删除、按 Excel 批次永久删除前会自动备份；备份失败时阻止删除。
- 数据库管理提供备份列表和恢复入口；恢复前会自动备份当前数据库。
- Excel 上传管理中的“删除”只隐藏上传记录，不删除报价。永久删除批次数据在“数据库管理 → Excel 来源批次管理”中操作。

首次使用建议先复制保存 `data/quotes.db` 和 `data/backups/`。

## 2. 源码开发运行

需要 Python 3.11 或更新版本。

### macOS
双击 `start_mac.command`，或在项目目录终端执行：

```bash
python3 -m pip install -r requirements.txt
python3 -m uvicorn app.main:app --host 127.0.0.1 --port 8765
```

打开 `http://127.0.0.1:8765`。

### Windows
双击 `start_windows.bat`，或执行：

```bat
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8765
```

打开 `http://127.0.0.1:8765`。

> 上述源码运行方式用于开发和测试，依赖本机 Python。正式桌面包由 PyInstaller 将 Python 运行环境一起封装，用户不需要单独安装 Python。

## 3. 正式桌面版构建

完整的 GitHub 原生构建流程见 `BUILD_GUIDE_桌面安装包.md`。项目内 `.github/workflows/build-desktop.yml` 可在 GitHub Actions 的 macOS 和 Windows 原生环境中分别构建安装包；本地 Linux 环境不能代替这两种原生构建。

桌面版使用 PySide6 + Qt WebEngine 显示本地页面，并在后台线程启动 FastAPI。关闭窗口会通知服务退出并等待线程结束。

### macOS
在 macOS 本机执行 `build_mac.sh`，输出 `dist/本地报价查询系统.app`。如需 DMG，可使用 macOS 的 `hdiutil` 对 `.app` 制作磁盘映像。

### Windows
在 Windows 本机执行 `build_windows.bat`，输出 `dist\本地报价查询系统\本地报价查询系统.exe`。可再使用 Inno Setup 等工具制作安装程序。

**注意：** macOS 和 Windows 安装包必须分别在对应操作系统上构建并在干净设备上验收。本次工作环境不是 macOS/Windows 原生构建环境，因此提供了完整桌面入口和构建脚本，但不把未实际构建的 `.app`、`.dmg` 或 `.exe` 冒称为已完成。

## 4. 功能说明

### 报价查询
- 支持多个货号查询，支持换行、逗号、分号分隔。
- 显示最新报价、采购价、折扣系数、推荐销售折扣和推荐销售价格。
- 支持历史报价查看。
- 一键复制字段可勾选，选择仅在本次软件运行期间有效；默认选项在关闭软件后恢复。
- 复制字段之间使用空行分隔；推荐销售折扣系数高于 0.90 时高亮。

### Excel 上传管理
- 多次上传形成独立批次。
- 同一文件哈希重复上传会被识别。
- 删除上传记录仅隐藏记录；数据库报价继续参与查询、历史和导出。
- 隐藏批次可在数据库管理的来源列表中恢复。
- 替换旧批次入口已改为新文件形成新批次，不覆盖旧批次报价。

### 数据库管理
- 查看 Excel 来源和手动新增的报价记录。
- 单条新增、修改、删除。
- 删除操作先备份数据库。
- 支持全部有效数据、当前筛选结果、指定 Excel 批次、手动勾选记录四种导出范围。
- Excel 来源批次永久删除报价时保留批次来源元数据，并先自动备份。

### 统一价格规则
- 52 折对应折扣系数 0.52。
- 采购价格为空且折扣系数存在：采购价格 = 原价 × 折扣系数。
- 有采购价格但没有折扣：折扣系数 = 采购价格 ÷ 原价。
- 采购价格和折扣系数同时存在时，不一致也不自动改写原始值。
- 推荐销售折扣：原系数 ≤ 0.52 时为 0.60；否则为原系数 + 0.05，最高 1.00。
- 推荐销售价格 = 原价 × 推荐销售折扣系数。
- 推荐销售折扣系数严格高于 0.90 时高亮。
- 原价为空或为零时不推算价格，避免生成错误数值。

## 5. 目录说明

```text
app/
  config.py                 路径和运行参数
  database.py               SQLite 连接、迁移、备份
  main.py                   FastAPI 应用入口
  routes/
    imports.py              Excel 上传批次管理
    quotes.py               搜索、历史、报价编辑接口
    database.py             数据库 CRUD、批次来源、导入导出接口
  services/
    pricing.py              价格/折扣统一计算
    excel_service.py        Excel 模板解析和导出
    quote_service.py        最新报价和历史报价查询
static/
  app.js                    页面交互
  style.css                 页面样式
 templates/index.html       页面结构
 data/quotes.db             本次迁移后的数据库副本
 data/backups/              自动备份目录
desktop.py                  PySide6 独立桌面启动入口
build_mac.sh                macOS 构建脚本
build_windows.bat            Windows 构建脚本
```

## 6. 自动化规则测试

在安装项目依赖后执行：

```bash
python -m unittest discover -s tests
```

测试覆盖折扣补算、采购价反算折扣、不一致值保留、推荐折扣封顶和 Excel 导入导出往返。

## 7. 运行与维护建议

- 不要直接用 SQLite 浏览器或 Excel 修改数据库文件。
- 删除或修改前先备份；不要把 `.app`/EXE 安装目录当作数据目录。
- 升级程序时保留用户数据目录。
- 修改价格规则时只改 `app/services/pricing.py`，导入、手动新增和编辑会共用该规则。
- 修改 Excel 列名、别名或导出列时，检查 `app/services/excel_service.py` 的 `FIELDS` 与 `HEADER_MAP`。
- 修改复制字段时，调整 `static/app.js` 中的 `COPY_FIELDS` 和 `COPY_FIELDS_DEFAULT`。
