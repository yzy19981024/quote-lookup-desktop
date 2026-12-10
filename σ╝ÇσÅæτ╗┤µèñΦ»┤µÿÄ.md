# 开发维护说明

## 核心文件
- `app/database.py`：数据库连接、结构迁移和 SQLite 一致性备份。
- `app/services/pricing.py`：价格计算的唯一规则入口。不要在路由或前端重复实现计算。
- `app/services/excel_service.py`：Excel 字段定义、别名、导入解析和导出模板。
- `app/routes/imports.py`：上传批次、隐藏和恢复、按批次永久清除报价。
- `app/routes/database.py`：数据库记录增删改查、备份、四种导出范围。
- `app/routes/quotes.py`：货号查询、历史查询和兼容编辑接口。
- `static/app.js`：搜索、复制字段选择、数据库管理界面交互。
- `static/style.css`：页面布局和高亮样式。
- `desktop.py`：独立桌面窗口与本地服务生命周期。

## 修改规则时的影响范围
1. 修改折扣换算：只修改 `pricing.py`，并运行价格边界测试。
2. 修改 Excel 列：同步检查 `FIELDS`、`HEADER_MAP`、模板说明和 round-trip 测试。
3. 修改数据库字段：在 `database.py` 编写向前兼容迁移，先备份，再迁移；不得直接删除旧字段。
4. 修改复制格式：检查 `COPY_FIELDS`、`COPY_FIELDS_DEFAULT`、`copyQuote()`。
5. 修改桌面运行方式：检查 `desktop.py`、PyInstaller 数据资源路径、关闭窗口停止服务行为。

## 关键参数
- `MAX_UPLOAD_MB`：上传文件大小限制，当前 30MB。
- `COPY_FIELDS_DEFAULT`：主搜索界面首次启动默认复制字段。
- `recommended_discount_factor > 0.90`：前端高亮条件，严格大于，不包含 0.90。
- 推荐折扣上限 `1.00`：在 `pricing.py` 中统一限制。
- `SERVER_PORT`：桌面版动态分配空闲端口，不固定占用端口。

## 验证命令
```bash
python -m compileall -q app desktop.py
python -m uvicorn app.main:app --host 127.0.0.1 --port 8765
```

桌面构建：macOS 执行 `build_mac.sh`；Windows 执行 `build_windows.bat`。每个平台都必须本机打包并在干净系统测试。
