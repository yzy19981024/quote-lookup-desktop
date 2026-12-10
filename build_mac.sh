#!/bin/bash
# 在 macOS 原生机器上执行；Python、Qt 和 WebEngine 会一并封装。
set -euo pipefail
cd "$(dirname "$0")"

PYTHON_BIN="${PYTHON_BIN:-python3}"
"$PYTHON_BIN" -m pip install --upgrade pip
"$PYTHON_BIN" -m pip install -r requirements-desktop.txt
"$PYTHON_BIN" -m PyInstaller --noconfirm --clean --windowed \
  --name "QuoteLookup" \
  --osx-bundle-identifier "com.quotelookup.desktop" \
  --add-data "templates:templates" \
  --add-data "static:static" \
  --add-data "data:data" \
  --collect-all PySide6 \
  --collect-all shiboken6 \
  --collect-all uvicorn \
  --hidden-import PySide6.QtWebEngineWidgets \
  --hidden-import PySide6.QtWebEngineCore \
  --hidden-import jinja2 \
  --hidden-import multipart \
  desktop.py

mkdir -p dist
hdiutil create -volname "本地报价查询系统" \
  -srcfolder "dist/QuoteLookup.app" \
  -ov -format UDZO "dist/本地报价查询系统_Mac.dmg"
printf '\n构建完成：dist/QuoteLookup.app 和 dist/本地报价查询系统_Mac.dmg\n'
