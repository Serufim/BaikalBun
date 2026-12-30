#!/usr/bin/env python3
"""Slice a 4x2 Nano Banana NPC traffic sprite sheet (Row 0 = Rear, Row 1 = Front)
on a solid #FFFFFF background into 8 individual transparent 16-bit PNGs.

Usage:
  python3 scripts/slice_traffic_sheet.py <raw_sheet.jpg> id0:w0xh0 id1:w1xh1 id2:w2xh2 id3:w3xh3
  Optional: --out-dir public/assets --col-cuts x1,x2,x3 --row-cut y1 --skip-convert
"""

import argparse
import os
import struct
import subprocess
import tempfile
import zlib
from collections import deque


def read_ppm(path):
    with open(path, 'rb') as f:
        assert f.read(2) == b'P6', 'Expected binary PPM (P6)'
        tokens = []
        while len(tokens) < 3:
            line = f.readline()
            while line.startswith(b'#'):
                line = f.readline()
            for tok in line.split():
                if tok.startswith(b'#'):
                    break
                tokens.append(int(tok))
        w, h, maxv = tokens
        assert maxv == 255
        data = f.read(w * h * 3)
    return w, h, data


def write_png_rgba(path, w, h, rgba):
    def chunk(ty, data):
        return struct.pack('>I', len(data)) + ty + data + struct.pack('>I', zlib.crc32(ty + data) & 0xFFFFFFFF)

    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    raw = bytearray()
    stride = w * 4
    for y in range(h):
        raw.append(0)
        off = y * stride
        raw.extend(rgba[off:off + stride])
    idat = zlib.compress(bytes(raw), 6)
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n')
        f.write(chunk(b'IHDR', ihdr))
        f.write(chunk(b'IDAT', idat))
        f.write(chunk(b'IEND', b''))


def is_white_bg(r, g, b, min_v=228, max_sat=30):
    mn = min(r, g, b)
    mx = max(r, g, b)
    return mn >= min_v and (mx - mn) <= max_sat


def find_col_cuts(w, h, rgb):
    # Find 3 white valley columns near 25%, 50%, 75% of width (±8%)
    cuts = []
    for q in (1, 2, 3):
        center = int(w * q / 4)
        lo = max(1, int(w * (q / 4 - 0.08)))
        hi = min(w - 2, int(w * (q / 4 + 0.08)))
        best_x = center
        best_score = -1
        for x in range(lo, hi + 1):
            white_cnt = 0
            for y in range(0, h, 2):
                o = (y * w + x) * 3
                if rgb[o] >= 235 and rgb[o + 1] >= 235 and rgb[o + 2] >= 235:
                    white_cnt += 1
            # Tiny tie-breaker favoring proximity to exact quarter
            score = white_cnt * 1000 - abs(x - center)
            if score > best_score:
                best_score = score
                best_x = x
        cuts.append(best_x)
    return cuts


def find_row_cut(w, h, rgb):
    center = h // 2
    lo = max(1, int(h * 0.38))
    hi = min(h - 2, int(h * 0.62))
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
    return best_y


def extract_clean_cell(rgb, full_w, full_h, x0, y0, x1, y1):
    cw = max(1, x1 - x0)
    ch = max(1, y1 - y0)
    rgba = bytearray(cw * ch * 4)
    for y in range(ch):
        sy = y0 + y
        for x in range(cw):
            sx = x0 + x
            so = (sy * full_w + sx) * 3
            do = (y * cw + x) * 4
            rgba[do] = rgb[so]
            rgba[do + 1] = rgb[so + 1]
            rgba[do + 2] = rgb[so + 2]
            rgba[do + 3] = 255

    # Flood-fill #FFFFFF from all 4 cell borders
    bg = bytearray(cw * ch)
    q = deque()

    def push_if_bg(x, y):
        idx = y * cw + x
        if bg[idx]:
            return
        o = idx * 4
        if is_white_bg(rgba[o], rgba[o + 1], rgba[o + 2], 226, 32):
            bg[idx] = 1
            q.append((x, y))

    for x in range(cw):
        push_if_bg(x, 0)
        push_if_bg(x, ch - 1)
    for y in range(ch):
        push_if_bg(0, y)
        push_if_bg(cw - 1, y)

    while q:
        cx, cy = q.popleft()
        if cx > 0:
            push_if_bg(cx - 1, cy)
        if cx < cw - 1:
            push_if_bg(cx + 1, cy)
        if cy > 0:
            push_if_bg(cx, cy - 1)
        if cy < ch - 1:
            push_if_bg(cx, cy + 1)

    for idx in range(cw * ch):
        if bg[idx]:
            rgba[idx * 4 + 3] = 0

    # Find opaque bounding box (ignore isolated single-pixel dust)
    min_x, min_y = cw, ch
    max_x, max_y = -1, -1
    for y in range(ch):
        for x in range(cw):
            if rgba[(y * cw + x) * 4 + 3] > 0:
                if x < min_x:
                    min_x = x
                if x > max_x:
                    max_x = x
                if y < min_y:
                    min_y = y
                if y > max_y:
                    max_y = y

    if max_x < min_x or max_y < min_y:
        return None

    # Clear enclosed white pockets strictly in the bottom 22% undercarriage gap (between wheels)
    veh_h = max_y - min_y + 1
    under_y0 = max(min_y, max_y - int(veh_h * 0.22))
    under_bg = bytearray(cw * ch)
    for y in range(under_y0, max_y + 1):
        for x in range(min_x, max_x + 1):
            idx = y * cw + x
            o = idx * 4
            if rgba[o + 3] > 0 and is_white_bg(rgba[o], rgba[o + 1], rgba[o + 2], 232, 22):
                # Check nearby dark underside/tire pixel within 2px
                near_dark = False
                for dy in range(-2, 3):
                    for dx in range(-2, 3):
                        nx, ny = x + dx, y + dy
                        if min_x <= nx <= max_x and min_y <= ny <= max_y:
                            no = (ny * cw + nx) * 4
                            if rgba[no + 3] > 0 and max(rgba[no], rgba[no + 1], rgba[no + 2]) < 95:
                                near_dark = True
                                break
                    if near_dark:
                        break
                if near_dark:
                    under_bg[idx] = 1
    for idx in range(cw * ch):
        if under_bg[idx]:
            rgba[idx * 4 + 3] = 0

    # Save cropped cell with generous solid white pad so convert_pixel_asset.py flood-fills cleanly
    pad = 8
    tx0, ty0 = max(0, min_x - 2), max(0, min_y - 2)
    tx1, ty1 = min(cw - 1, max_x + 2), min(ch - 1, max_y + 2)
    ow = (tx1 - tx0 + 1) + pad * 2
    oh = (ty1 - ty0 + 1) + pad * 2
    out = bytearray(ow * oh * 4)
    # Fill white background for convert_pixel_asset.py --bg white compatibility
    for i in range(ow * oh):
        o = i * 4
        out[o], out[o + 1], out[o + 2], out[o + 3] = 255, 255, 255, 255
    for y in range(ty0, ty1 + 1):
        for x in range(tx0, tx1 + 1):
            so = (y * cw + x) * 4
            if rgba[so + 3] == 0:
                continue
            dx = (x - tx0) + pad
            dy = (y - ty0) + pad
            do = (dy * ow + dx) * 4
            out[do:do + 4] = rgba[so:so + 4]

    return ow, oh, out, (max_x - min_x + 1, max_y - min_y + 1)


def parse_spec(s):
    name, size = s.split(':')
    tw, th = size.lower().split('x')
    return name.strip(), int(tw), int(th)


def main():
    ap = argparse.ArgumentParser(description='Slice 4x2 Nano Banana traffic sheet into rear+front 16-bit PNGs')
    ap.add_argument('src', help='Raw 4x2 traffic sheet image (JPG/PNG)')
    ap.add_argument('specs', nargs=4, help='4 specs formatted id:WxH (left-to-right column order)')
    ap.add_argument('--out-dir', default='public/assets')
    ap.add_argument('--col-cuts', default=None, help='Optional explicit col cut X coords: x1,x2,x3')
    ap.add_argument('--row-cut', type=int, default=None, help='Optional explicit row cut Y coord')
    ap.add_argument('--max-colors', type=int, default=64)
    args = ap.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    specs = [parse_spec(s) for s in args.specs]

    script_dir = os.path.dirname(os.path.abspath(__file__))
    conv_script = os.path.join(script_dir, 'convert_pixel_asset.py')
    defringe_script = os.path.join(script_dir, 'defringe_and_trim.py')

    with tempfile.TemporaryDirectory(prefix='baikal_tr_') as tmp:
        ppm_path = os.path.join(tmp, 'sheet.ppm')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', args.src, ppm_path], check=True)
        w, h, rgb = read_ppm(ppm_path)

        if args.col_cuts:
            col_cuts = [int(x.strip()) for x in args.col_cuts.split(',')]
            assert len(col_cuts) == 3
        else:
            col_cuts = find_col_cuts(w, h, rgb)
        row_cut = args.row_cut if args.row_cut is not None else find_row_cut(w, h, rgb)

        print(f'Sheet {args.src} ({w}x{h}) -> col_cuts={col_cuts}, row_cut={row_cut}')

        xs = [0] + col_cuts + [w]
        ys = [0, row_cut, h]
        row_names = ['rear', 'front']

        for r_idx, r_name in enumerate(row_names):
            for c_idx, (cid, tw, th) in enumerate(specs):
                x0, x1 = xs[c_idx], xs[c_idx + 1]
                y0, y1 = ys[r_idx], ys[r_idx + 1]
                res = extract_clean_cell(rgb, w, h, x0, y0, x1, y1)
                if res is None:
                    print(f'WARN empty cell row={r_name} col={c_idx} ({cid})')
                    continue
                ow, oh, out_rgba, raw_bbox = res
                tmp_cell = os.path.join(tmp, f'{cid}_{r_name}.png')
                write_png_rgba(tmp_cell, ow, oh, out_rgba)
                dst = os.path.join(args.out_dir, f'traffic_{cid}_{r_name}.png')
                subprocess.run([
                    'python3', conv_script, tmp_cell, dst, str(tw), str(th),
                    '--bg', 'white', '--max-colors', str(args.max_colors),
                ], check=True)
                subprocess.run([
                    'python3', defringe_script, dst, '--defringe', '--trim-bottom',
                ], check=True)
                print(f'  -> {dst} (target {tw}x{th}, raw_bbox={raw_bbox[0]}x{raw_bbox[1]})')


if __name__ == '__main__':
    main()
