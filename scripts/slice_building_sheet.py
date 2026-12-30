#!/usr/bin/env python3
"""
Slice a single orthographic building box-sheet (front facade on left ~58%,
clear vertical WHITE #FFFFFF gap, side endwall on right ~36%) into matched
`facade_<id>_pixel.png` and `endwall_<id>_pixel.png` sharing ONE quantized
64-color palette, identical vertical baseline, and aligned floors/cornices!
Pure Python stdlib + ffmpeg (zero PIL/numpy required).

Usage:
  python3 scripts/slice_building_sheet.py input.jpg stalinka \
      --out-dir public/assets --height 192 --max-colors 64
"""

import argparse
import os
import subprocess
import sys
import tempfile


def parse_args():
    p = argparse.ArgumentParser(
        description="Slice a single front+side building box-sheet into palette-matched facade and endwall PNGs."
    )
    p.add_argument("input", help="Source image (front facade left + vertical gap + side endwall right on #FFFFFF)")
    p.add_argument("building_id", help="Building id used for facade_<id>_pixel.png / endwall_<id>_pixel.png")
    p.add_argument("--out-dir", default="public/assets", help="Output directory (default: public/assets)")
    p.add_argument("--height", type=int, default=192, help="Target output height in pixels (default: 192)")
    p.add_argument("--max-colors", type=int, default=64, help="Shared quantized palette size (default: 64)")
    return p.parse_args()


def probe_size(path: str):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", path
    ], text=True).strip()
    w, h = out.split("x")
    return int(w), int(h)


def find_alpha_gap_and_bounds(png_path: str):
    w, h = probe_size(png_path)
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", png_path, "-pix_fmt", "rgba", "-f", "rawvideo", "-"
    ])
    # Vertical content bounds [y0..y1] shared by BOTH halves!
    y0, y1 = h, -1
    col_counts = [0] * w
    for y in range(h):
        row = y * w * 4
        for x in range(w):
            if raw[row + x * 4 + 3] > 128:
                col_counts[x] += 1
                if y < y0: y0 = y
                if y > y1: y1 = y
    if y1 < y0:
        raise RuntimeError("Box-sheet appears fully transparent!")

    # Auto-detect clear vertical transparent gap separating facade & endwall (search 38%..76%)
    lo, hi = int(w * 0.38), int(w * 0.76)
    empty = [x for x in range(lo, hi) if col_counts[x] <= max(1, int(h * 0.01))]
    if empty:
        split_x = empty[len(empty) // 2]
    else:
        split_x = min(range(lo, hi), key=lambda x: col_counts[x])

    # Horizontal tight bounds for left & right halves
    lx = [x for x in range(0, split_x) if col_counts[x] > 0]
    rx = [x for x in range(split_x, w) if col_counts[x] > 0]
    if not lx or not rx:
        raise RuntimeError(f"Failed to isolate both halves around split_x={split_x} (w={w})")

    return (lx[0], lx[-1] + 1), (rx[0], rx[-1] + 1), (y0, y1 + 1), (w, h)


def main():
    args = parse_args()
    if not os.path.exists(args.input):
        print(f"Error: input not found: {args.input}", file=sys.stderr)
        sys.exit(1)

    os.makedirs(args.out_dir, exist_ok=True)
    converter = os.path.join(os.path.dirname(os.path.abspath(__file__)), "convert_pixel_asset.py")
    src_w, src_h = probe_size(args.input)

    with tempfile.TemporaryDirectory() as td:
        # 1. Convert full sheet into a clean RGBA PNG + shared 64-color master palette!
        sheet_png = os.path.join(td, "sheet_master.png")
        subprocess.check_call([
            sys.executable, converter, args.input, sheet_png,
            str(min(512, src_w)), str(max(128, int(round(src_h * (min(512, src_w) / src_w))))),
            "--max-colors", str(args.max_colors), "--no-crop"
        ])

        (lx0, lx1), (rx0, rx1), (y0, y1), (mw, mh) = find_alpha_gap_and_bounds(sheet_png)
        common_h = max(1, y1 - y0)

        facade_w = max(32, int(round((lx1 - lx0) * (args.height / common_h))))
        endwall_w = max(32, int(round((rx1 - rx0) * (args.height / common_h))))

        facade_crop = os.path.join(td, "facade_crop.png")
        endwall_crop = os.path.join(td, "endwall_crop.png")
        palette_png = os.path.join(td, "palette.png")
        facade_out = os.path.join(args.out_dir, f"facade_{args.building_id}_pixel.png")
        endwall_out = os.path.join(args.out_dir, f"endwall_{args.building_id}_pixel.png")

        subprocess.check_call([
            "ffmpeg", "-y", "-v", "error", "-i", sheet_png,
            "-vf", f"crop={lx1 - lx0}:{common_h}:{lx0}:{y0},scale={facade_w}:{args.height}:flags=neighbor",
            facade_crop
        ])
        subprocess.check_call([
            "ffmpeg", "-y", "-v", "error", "-i", sheet_png,
            "-vf", f"crop={rx1 - rx0}:{common_h}:{rx0}:{y0},scale={endwall_w}:{args.height}:flags=neighbor",
            endwall_crop
        ])
        subprocess.check_call([
            "ffmpeg", "-y", "-v", "error", "-i", sheet_png,
            "-vf", f"palettegen=max_colors={args.max_colors}:reserve_transparent=1:transparency_color=000000",
            palette_png
        ])
        for src_p, dst_p in ((facade_crop, facade_out), (endwall_crop, endwall_out)):
            subprocess.check_call([
                "ffmpeg", "-y", "-v", "error", "-i", src_p, "-i", palette_png,
                "-lavfi", "paletteuse=dither=none:alpha_threshold=128",
                dst_p
            ])

    print(f"OK sliced {args.building_id}: facade={facade_w}x{args.height}, endwall={endwall_w}x{args.height}, y=[{y0}..{y1}]/{mh}")


if __name__ == "__main__":
    main()
