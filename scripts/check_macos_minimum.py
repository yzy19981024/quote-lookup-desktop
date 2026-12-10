#!/usr/bin/env python3
"""检查 macOS App 内所有 Mach-O 架构切片的最低 macOS 版本。"""

import re
import subprocess
import sys
from pathlib import Path

TARGET = (12, 0, 0)
MACOS_PLATFORM = "1"


def run_command(args):
    return subprocess.run(args, capture_output=True, text=True)


def parse_version(value):
    parts = tuple(int(part) for part in value.split("."))
    return (parts + (0, 0, 0))[:3]


def get_architectures(path):
    result = run_command(["lipo", "-archs", str(path)])
    if result.returncode != 0:
        raise RuntimeError(
            f"无法读取 Mach-O 架构：{path}\n{result.stderr}"
        )
    return result.stdout.strip().split()


def get_minimum_versions(path, architecture):
    result = run_command(
        ["otool", "-arch", architecture, "-l", str(path)]
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"otool 检查失败：{path} ({architecture})\n"
            f"{result.stderr}"
        )

    lines = result.stdout.splitlines()
    versions = []

    for index, line in enumerate(lines):
        if "cmd LC_BUILD_VERSION" in line:
            block = lines[index + 1:index + 12]

            platform = None
            minimum = None

            for candidate in block:
                platform_match = re.match(
                    r"\s*platform\s+(\d+)", candidate
                )
                version_match = re.match(
                    r"\s*minos\s+([\d.]+)", candidate
                )

                if platform_match:
                    platform = platform_match.group(1)
                if version_match:
                    minimum = version_match.group(1)

            if platform == MACOS_PLATFORM:
                if minimum is None:
                    raise RuntimeError(
                        f"{path} ({architecture})："
                        "macOS 构建信息中缺少 minos"
                    )
                versions.append(minimum)

        elif "cmd LC_VERSION_MIN_MACOSX" in line:
            for candidate in lines[index + 1:index + 12]:
                match = re.match(
                    r"\s*version\s+([\d.]+)", candidate
                )
                if match:
                    versions.append(match.group(1))
                    break

    return versions


def main():
    if len(sys.argv) != 2:
        raise SystemExit(
            "用法：python check_macos_minimum.py 软件.app"
        )

    app = Path(sys.argv[1]).resolve()

    if not app.exists():
        raise SystemExit(f"错误：找不到软件目录：{app}")

    checked = 0
    failures = []

    for path in app.rglob("*"):
        if not path.is_file():
            continue

        file_result = run_command(["file", "-b", str(path)])

        if file_result.returncode != 0:
            failures.append(f"无法识别文件：{path}")
            continue

        if "Mach-O" not in file_result.stdout:
            continue

        checked += 1

        try:
            architectures = get_architectures(path)

            if not architectures:
                raise RuntimeError("没有识别到架构")

            for architecture in architectures:
                versions = get_minimum_versions(path, architecture)

                if not versions:
                    failures.append(
                        f"{path} ({architecture})："
                        "无法识别最低 macOS 版本"
                    )
                    continue

                for version in versions:
                    print(
                        f"{path.relative_to(app)} "
                        f"[{architecture}]：最低 macOS {version}"
                    )

                    if parse_version(version) > TARGET:
                        failures.append(
                            f"{path} ({architecture})："
                            f"要求 macOS {version}，"
                            "高于目标 macOS 12.0"
                        )

        except RuntimeError as error:
            failures.append(str(error))

    print()
    print(f"共检查 Mach-O 文件：{checked}")

    if checked == 0:
        failures.append("没有找到 Mach-O 文件")

    if failures:
        print("\n检查失败：")
        for failure in failures:
            print(f"  {failure}")
        raise SystemExit(1)

    print("检查通过：所有 Mach-O 架构切片均不高于 macOS 12.0")


if __name__ == "__main__":
    main()
