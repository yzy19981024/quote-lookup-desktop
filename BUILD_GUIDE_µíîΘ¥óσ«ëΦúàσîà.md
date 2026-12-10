# V3.0 桌面安装包构建与交付说明

## 目标交付物

- macOS：`本地报价查询系统_Mac.dmg`，安装后运行 `QuoteLookup.app`。
- Windows：`本地报价查询系统_Windows_安装包.exe`，安装后通过桌面快捷方式启动。
- 两个平台的 Python、PySide6/Qt WebEngine 和应用依赖由 PyInstaller 一并封装。

## 重要说明

macOS 和 Windows 的正式桌面包必须分别由对应操作系统构建。不能把 Linux 上生成的程序改名为 `.dmg` 或 `.exe` 交付。
本项目增加了 GitHub Actions 自动构建工作流：`.github/workflows/build-desktop.yml`。在 GitHub 仓库中运行工作流后，会分别在 macOS 和 Windows 原生 runner 上构建，并上传构建产物。

## 方式 A：通过 GitHub 自动生成两个平台安装包

1. 在 GitHub 新建一个私有仓库，例如 `quote-lookup-desktop`。
2. 将本项目文件夹中的全部文件上传到仓库根目录（不要只上传 `app` 子目录；必须保留 `.github/workflows` 文件夹）。
3. 打开仓库的 **Actions** 页面，选择 **Build desktop installers**，点击 **Run workflow**。
4. 等待 macOS 和 Windows 两个任务都显示绿色成功。
5. 打开本次运行页面底部的 **Artifacts**，分别下载 `quote-lookup-macos` 和 `quote-lookup-windows`。
6. 若通过 `v3.0.1` 这样的 `v*` 标签触发，工作流还会将两个安装包附加到 GitHub Release。

> 私有仓库可以减少报价业务源码和数据库模板暴露范围。不要将真实客户数据或敏感报价文件放入公开仓库。

## 方式 B：在 Mac 本机生成 Mac 安装包

1. 在 Mac 安装 Python 3.11。
2. 解压项目包，进入项目文件夹。
3. 双击 `build_mac.sh` 可能受系统安全策略限制；可在终端进入该目录执行 `bash build_mac.sh`。
4. 成功后在 `dist` 文件夹中找到 `本地报价查询系统_Mac.dmg`。

首次构建需要联网下载依赖。此脚本只负责构建，不会覆盖用户目录中已有的报价数据库。

## Windows 安装包

Windows 构建需要 Windows 10/11 x64 环境、Python 3.11 和 Inno Setup 6。双击 `build_windows.bat` 后会生成 EXE 目录版；检测到 Inno Setup 时还会生成安装程序。

## 安装与数据目录

- macOS 数据目录：`~/Library/Application Support/QuoteLookup/`
- Windows 数据目录：`%LOCALAPPDATA%\\QuoteLookup\\`
- 数据库、上传文件和备份均保存在用户数据目录，不写入安装目录。
- 更新程序时应保留用户数据目录；卸载安装程序不会主动删除该目录。

## 签名与首次启动提示

当前构建不包含 Apple Developer ID 公证或 Windows 代码签名证书。未签名软件首次运行时，macOS 可能提示无法验证开发者，Windows 可能显示 SmartScreen 提示。这不等于程序已通过安全认证。正式面向外部客户分发前，建议配置组织自己的代码签名与公证证书。

## 验收清单

在干净的 Mac 和 Windows 设备上分别确认：

- 设备没有预装 Python 时仍可启动；
- 双击图标能打开独立窗口；
- 查询、Excel 上传、数据库管理和导入导出正常；
- 关闭窗口后本地服务进程退出；
- 重启软件后原数据库仍存在；
- 更新安装包后原数据库仍存在；
- 卸载软件后用户数据目录仍保留；
- 备份和恢复可以正常完成。

只有以上项目在对应系统实测通过，才能标记为该平台正式验收完成。
