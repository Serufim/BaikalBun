#!/usr/bin/env python3
"""Slice a 2x2 Nano Banana sprite sheet on pure #FFFFFF white background
into 4 individual clean, halo-free 16-bit PNGs.

Usage:
  python3 scripts/slice_2x2_sheet.py <sheet.jpg> tl:WxH[:mode] tr:WxH[:mode] bl:WxH[:mode] br:WxH[:mode]
  mode: 'sprite' (default, transparent cutout + defringe + bottom trim) or 'wall' (no bottom trim, keep edges)
"""

import os
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_traffic_sheet import read_ppm, write_png_rgba, extract_clean_cell


def find_half_cut_x(w, h, rgb):
    center = w // 2
    lo = max(1, int(w * 0.40))
    hi = min(w - 2, int(w * 0.60))
    best_x, best_score = center, -1
    for x in range(lo, hi + 1):
        white_cnt = 0
        for y in range(0, h, 2):
            o = (y * w + x) * 3
            if rgb[o] >= 235 and rgb[o + 1] >= 235 and rgb[o + 2] >= 235:
                white_cnt += 1
        score = white_cnt * 1000 - abs(x - center)
        if score > best_score:
            best_score, best_x = score, x
    return best_x


def find_half_cut_y(w, h, rgb):
    center = h // 2
    lo = max(1, int(h * 0.40))
    hi = min(h - 2, int(h * 0.60))
    best_y, best_score = center, -1
    for y in range(lo, hi + 1):
        white_cnt = 0
        row_off = y * w * 3
        for x in range(0, w, 2):
            o = row_off + x * 3
            if rgb[o] >= 235 and rgb[o + 1] >= 235 and rgb[o + 2] >= 235:
                white_cnt += 1
        score = white_cnt * 1000 - abs(y - center)
        if score > best_score:
            best_score, best_y = score, y
    return best_y


def parse_spec(s):
    parts = s.split(':')
    name = parts[0].strip()
    tw, th = [int(v) for v in parts[1].lower().split('x')]
    mode = parts[2].strip() if len(parts) > 2 else 'sprite'
    return name, tw, th, mode


def main():
    src = sys.argv[1]
    specs = [parse_spec(s) for s in sys.argv[2:6]]
    assert len(specs) == 4, 'Expected 4 specs (TL TR BL BR)'
    out_dir = 'public/assets'
    os.makedirs(out_dir, exist_ok=True)
    script_dir = os.path.dirname(os.path.abspath(__file__))
    conv_script = os.path.join(script_dir, 'convert_pixel_asset.py')
    defringe_script = os.path.join(script_dir, 'defringe_and_trim.py')

    with tempfile.TemporaryDirectory(prefix='baikal_2x2_') as tmp:
        ppm_path = os.path.join(tmp, 'sheet.ppm')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, ppm_path], check=True)
        w, h, rgb = read_ppm(ppm_path)
        cx = find_half_cut_x(w, h, rgb)
        cy = find_half_cut_y(w, h, rgb)
        print(f'Sheet {src} ({w}x{h}) -> cutX={cx}, cutY={cy}')
        boxes = [
            (0, 0, cx, cy),
            (cx, 0, w, cy),
            (0, cy, cx, h),
            (cx, cy, w, h),
        ]
        for (name, tw, th, mode), (x0, y0, x1, y1) in zip(specs, boxes):
            res = extract_clean_cell(rgb, w, h, x0, y0, x1, y1)
            if res is None:
                raise RuntimeError(f'Empty quadrant for {name}')
            ow, oh, out_rgba, raw_bbox = res
            tmp_cell = os.path.join(tmp, f'{name}.png')
            write_png_rgba(tmp_cell, ow, oh, out_rgba)
            dst = os.path.join(out_dir, f'{name}.png')
            subprocess.run([
                'python3', conv_script, tmp_cell, dst, str(tw), str(th),
                '--bg', 'white', '--max-colors', '64',
            ], check=True)
            args = ['python3', defringe_script, dst, '--defringe']
            if mode == 'sprite':
                args.append('--trim-bottom')
            subprocess.run(args, check=True)
            print(f'  -> {dst} ({tw}x{th}, mode={mode}, raw_bbox={raw_bbox[0]}x{raw_bbox[1]})')


if __name__ == '__main__':
    main()
