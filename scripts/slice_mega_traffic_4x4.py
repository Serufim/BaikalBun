#!/usr/bin/env python3
"""Slice a 4x4 Nano Banana mega traffic sprite sheet (8 vehicles: rear + front pairs)
on a solid #FFFFFF background into 16 clean halo-free 16-bit PNGs.

Grid layout (row, col):
  row 0: (istana45 rear,  istana45 front,  kitt rear,         kitt front)
  row 1: (delorean rear,  delorean front,  testarossa rear,   testarossa front)
  row 2: (mustang67 rear, mustang67 front, impala67 rear,     impala67 front)
  row 3: (vapor_merc rear,vapor_merc front,vapor_cabrio rear, vapor_cabrio front)
"""

import os
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slice_traffic_sheet import (
    read_ppm,
    write_png_rgba,
    find_col_cuts,
    extract_clean_cell,
)


def find_row_cuts_4(w, h, rgb):
    cuts = []
    for q in (1, 2, 3):
        center = int(h * q / 4)
        lo = max(1, int(h * (q / 4 - 0.08)))
        hi = min(h - 2, int(h * (q / 4 + 0.08)))
        best_y = center
        best_score = -1
        for y in range(lo, hi + 1):
            white_cnt = 0
            row_off = y * w * 3
            for x in range(0, w, 2):
                o = row_off + x * 3
                if rgb[o] >= 235 and rgb[o + 1] >= 235 and rgb[o + 2] >= 235:
                    white_cnt += 1
            score = white_cnt * 1000 - abs(y - center)
            if score > best_score:
                best_score = score
                best_y = y
        cuts.append(best_y)
    return cuts


CELL_MAP = [
    [('istana45', 'rear', 100, 88), ('istana45', 'front', 100, 88), ('kitt', 'rear', 98, 60), ('kitt', 'front', 98, 60)],
    [('delorean', 'rear', 98, 60), ('delorean', 'front', 98, 60), ('testarossa', 'rear', 102, 58), ('testarossa', 'front', 102, 58)],
    [('mustang67', 'rear', 96, 64), ('mustang67', 'front', 96, 64), ('impala67', 'rear', 102, 64), ('impala67', 'front', 102, 64)],
    [('vapor_merc', 'rear', 98, 64), ('vapor_merc', 'front', 98, 64), ('vapor_cabrio', 'rear', 98, 60), ('vapor_cabrio', 'front', 98, 60)],
]


def main():
    src = sys.argv[1]
    out_dir = sys.argv[2] if len(sys.argv) > 2 else 'public/assets'
    os.makedirs(out_dir, exist_ok=True)
    script_dir = os.path.dirname(os.path.abspath(__file__))
    conv_script = os.path.join(script_dir, 'convert_pixel_asset.py')
    defringe_script = os.path.join(script_dir, 'defringe_and_trim.py')

    with tempfile.TemporaryDirectory(prefix='baikal_mega4x4_') as tmp:
        ppm_path = os.path.join(tmp, 'sheet.ppm')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, ppm_path], check=True)
        w, h, rgb = read_ppm(ppm_path)
        col_cuts = find_col_cuts(w, h, rgb)
        row_cuts = find_row_cuts_4(w, h, rgb)
        print(f'Sheet {src} ({w}x{h}) -> col_cuts={col_cuts}, row_cuts={row_cuts}')
        xs = [0] + col_cuts + [w]
        ys = [0] + row_cuts + [h]

        for r in range(4):
            for c in range(4):
                cid, view, tw, th = CELL_MAP[r][c]
                res = extract_clean_cell(rgb, w, h, xs[c], ys[r], xs[c + 1], ys[r + 1])
                if res is None:
                    raise RuntimeError(f'Empty cell r={r} c={c} ({cid}_{view})')
                ow, oh, out_rgba, raw_bbox = res
                tmp_cell = os.path.join(tmp, f'{cid}_{view}.png')
                write_png_rgba(tmp_cell, ow, oh, out_rgba)
                dst = os.path.join(out_dir, f'traffic_{cid}_{view}.png')
                subprocess.run([
                    'python3', conv_script, tmp_cell, dst, str(tw), str(th),
                    '--bg', 'white', '--max-colors', '64',
                ], check=True)
                subprocess.run([
                    'python3', defringe_script, dst, '--defringe', '--trim-bottom',
                ], check=True)
                print(f'  -> {dst} (target {tw}x{th}, raw_bbox={raw_bbox[0]}x{raw_bbox[1]})')


if __name__ == '__main__':
    main()
