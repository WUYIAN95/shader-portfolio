#!/usr/bin/env python3
"""Convert a PPM/PGM image to PNG and open it with the default viewer.

Usage:
    ppm2png.py <path-to-image.ppm>
"""
import os
import sys
from pathlib import Path

from PIL import Image


def main() -> None:
    if len(sys.argv) < 2:
        print("用法: ppm2png.py <图片.ppm>")
        sys.exit(1)

    src = Path(sys.argv[1])
    if src.suffix.lower() not in {".ppm", ".pgm"}:
        print(f"不是 PPM/PGM 文件: {src}")
        sys.exit(1)

    dst = src.with_suffix(".png")
    with Image.open(src) as img:
        img.save(dst)

    print(f"已生成: {dst}")

    try:
        os.startfile(dst)  # Windows: 用默认看图软件打开
    except OSError:
        pass


if __name__ == "__main__":
    main()
