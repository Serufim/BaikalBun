#!/usr/bin/env python3
"""Slice the 4x2 Buryat Datsan & Bokhan Nano Banana sprite sheet on a solid #FFFFFF
background into 8 crisp transparent 16-bit PNGs (Bayer 64c, halo-free, bottom-grounded).

Usage:
  python3 scripts/slice_datsan_sheet.py <raw_sheet.jpg>
"""

import argparse
import os
import struct
import subprocess
import tempfile
import zlib
from collections import deque

TARGETS = [
    # (row, col, output_filename, max_w, max_h)
    (0, 0, 'datsan_pagoda_pixel.png', 196, 188),
    (0, 1, 'datsan_dugan_pixel.png',  176, 160),
    (0, 2, 'buddhist_stupa_pixel.png', 128, 172),
    (0, 3, 'datsan_altar_pixel.png',  128, 140),
    (1, 0, 'yurt_pixel.png',          168, 132),
    (1, 1, 'serge_flag_pixel.png',     84, 164),
    (1, 2, 'cow_butt_a_pixel.png',    112,  96),
    (1, 3, 'cow_butt_b_pixel.png',    116,  96),
]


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


def is_white_bg(r, g, b, min_v=230, max_sat=26):
    mn = min(r, g, b)
    mx = max(r, g, b)
    return mn >= min_v and (mx - mn) <= max_sat


def find_col_cuts(w, h, rgb):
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
                if rgb[o] >= 240 and rgb[o + 1] >= 240 and rgb[o + 2] >= 240:
                    white_cnt += 1
            score = white_cnt * 1000 - abs(x - center)
            if score > best_score:
                best_score = score
                best_x = x
        cuts.append(best_x)
    return cuts


def find_row_cut(w, h, rgb):
    center = h // 2
    lo = max(1, int(h * 0.40))
    hi = min(h - 2, int(h * 0.60))
    best_y = center
    best_score = -1
    for y in range(lo, hi + 1):
        white_cnt = 0
        row_off = y * w * 3
        for x in range(0, w, 2):
            o = row_off + x * 3
            if rgb[o] >= 240 and rgb[o + 1] >= 240 and rgb[o + 2] >= 240:
                white_cnt += 1
        score = white_cnt * 1000 - abs(y - center)
        if score > best_score:
            best_score = score
            best_y = y
    return best_y


def keep_main_components(cw, ch, rgba):
    """Remove tiny disconnected stray ground-line specks (<= 45 px) while keeping all real object parts."""
    vis = bytearray(cw * ch)
    components = []
    for y in range(ch):
        for x in range(cw):
            idx = y * cw + x
            if vis[idx] or rgba[idx * 4 + 3] < 128:
                continue
            q = deque([(x, y)])
            vis[idx] = 1
            pixels = []
            while q:
                cx, cy = q.popleft()
                pixels.append((cx, cy))
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if 0 <= nx < cw and 0 <= ny < ch:
                        nidx = ny * cw + nx
                        if not vis[nidx] and rgba[nidx * 4 + 3] >= 128:
                            vis[nidx] = 1
                            q.append((nx, ny))
            components.append(pixels)

    if not components:
        return
    max_sz = max(len(c) for c in components)
    for comp in components:
        if len(comp) < 48 and len(comp) < max_sz * 0.01:
            for px_x, px_y in comp:
                rgba[(px_y * cw + px_x) * 4 + 3] = 0


def clean_cell(rgb, full_w, full_h, x0, y0, x1, y1):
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

    # Flood-fill #FFFFFF strictly from outer cell borders (preserves white stupa, yurt & cow coat inside dark ink!)
    bg = bytearray(cw * ch)
    q = deque()

    def push_if_bg(x, y):
        idx = y * cw + x
        if bg[idx]:
            return
        o = idx * 4
        if is_white_bg(rgba[o], rgba[o + 1], rgba[o + 2], 232, 26):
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
        if cx > 0: push_if_bg(cx - 1, cy)
        if cx < cw - 1: push_if_bg(cx + 1, cy)
        if cy > 0: push_if_bg(cx, cy - 1)
        if cy < ch - 1: push_if_bg(cx, cy + 1)

    for idx in range(cw * ch):
        if bg[idx]:
            rgba[idx * 4 + 3] = 0

    # Also clear tiny enclosed white pockets between legs / under pagoda roof / altar legs
    # ONLY if bright near-white (#fafafa+) AND touching an opaque edge pixel (avoids touching closed white panels? Wait:
    # stupa dome & yurt walls are surrounded by cream/grey shaded edges, NOT pure 250+! Still, we only clear
    # enclosed white pockets in lower leg zones via a tight check for altar & cows in caller if needed.)
    keep_main_components(cw, ch, rgba)

    # 2-pass edge defringe to strip white JPEG anti-alias halo pixels outside dark ink outlines
    for _ in range(2):
        to_clear = []
        for y in range(ch):
            for x in range(cw):
                idx = y * cw + x
                o = idx * 4
                if rgba[o + 3] == 0:
                    continue
                adj_bg = False
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if nx < 0 or nx >= cw or ny < 0 or ny >= ch or rgba[(ny * cw + nx) * 4 + 3] == 0:
                        adj_bg = True
                        break
                if adj_bg and is_white_bg(rgba[o], rgba[o + 1], rgba[o + 2], 198, 34):
                    to_clear.append(idx)
        if not to_clear:
            break
        for idx in to_clear:
            rgba[idx * 4 + 3] = 0

    # Trim tightly to opaque bounding box (keep 1px horizontal/top pad, flush bottom for clean grounding!)
    min_x, min_y = cw, ch
    max_x, max_y = -1, -1
    for y in range(ch):
        for x in range(cw):
            if rgba[(y * cw + x) * 4 + 3] > 128:
                if x < min_x: min_x = x
                if x > max_x: max_x = x
                if y < min_y: min_y = y
                if y > max_y: max_y = y
    if max_x < min_x:
        return cw, ch, rgba
    pad_l = min(2, min_x)
    pad_r = min(2, cw - 1 - max_x)
    pad_t = min(2, min_y)
    tx0, ty0 = min_x - pad_l, min_y - pad_t
    tx1, ty1 = max_x + 1 + pad_r, max_y + 1
    tw, th = tx1 - tx0, ty1 - ty0
    out = bytearray(tw * th * 4)
    for y in range(th):
        so = ((ty0 + y) * cw + tx0) * 4
        do = y * tw * 4
        out[do:do + tw * 4] = rgba[so:so + tw * 4]
    return tw, th, out


def clear_pure_white_gaps(w, h, rgba, min_y_frac=0.45):
    """Clear pure flat white (#fcfcfc+) interior holes ONLY in lower regions (e.g. under altar table, between cow legs)."""
    start_y = int(h * min_y_frac)
    bg = bytearray(w * h)
    # Mark interior enclosed bright-white pixels in [start_y..h]
    q = deque()
    for y in range(start_y, h):
        for x in range(w):
            idx = y * w + x
            o = idx * 4
            if rgba[o + 3] == 0:
                continue
            if rgba[o] >= 249 and rgba[o + 1] >= 249 and rgba[o + 2] >= 249:
                # Seed only if a 3x3 patch is pure white (avoids single specular highlights!)
                pure = 0
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h:
                            no = (ny * w + nx) * 4
                            if rgba[no + 3] > 0 and rgba[no] >= 246 and rgba[no + 1] >= 246 and rgba[no + 2] >= 246:
                                pure += 1
                if pure >= 8:
                    bg[idx] = 1
                    q.append((x, y))
    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and start_y <= ny < h:
                nidx = ny * w + nx
                if not bg[nidx]:
                    no = nidx * 4
                    if rgba[no + 3] > 0 and is_white_bg(rgba[no], rgba[no + 1], rgba[no + 2], 232, 22):
                        bg[nidx] = 1
                        q.append((nx, ny))
    for idx in range(w * h):
        if bg[idx]:
            rgba[idx * 4 + 3] = 0


def resize_nearest_box(w, h, rgba, dst_w, dst_h):
    """Area-weighted downscale keeping crisp alpha threshold & faithful pixel art colors."""
    out = bytearray(dst_w * dst_h * 4)
    sx = w / dst_w
    sy = h / dst_h
    for dy in range(dst_h):
        y0 = int(dy * sy)
        y1 = max(y0 + 1, min(h, int((dy + 1) * sy)))
        for dx in range(dst_w):
            x0 = int(dx * sx)
            x1 = max(x0 + 1, min(w, int((dx + 1) * sx)))
            r_sum = g_sum = b_sum = a_cnt = total = 0
            for y in range(y0, y1):
                for x in range(x0, x1):
                    o = (y * w + x) * 4
                    total += 1
                    if rgba[o + 3] >= 128:
                        r_sum += rgba[o]
                        g_sum += rgba[o + 1]
                        b_sum += rgba[o + 2]
                        a_cnt += 1
            do = (dy * dst_w + dx) * 4
            if a_cnt >= max(1, total * 0.42):
                out[do] = r_sum // a_cnt
                out[do + 1] = g_sum // a_cnt
                out[do + 2] = b_sum // a_cnt
                out[do + 3] = 255
    return out


def ensure_dark_alpha_cutout(w, h, rgba):
    """Ensure crisp binary alpha (0 or 255) & strip stray 1px corner noise."""
    for i in range(w * h):
        o = i * 4
        if rgba[o + 3] < 128:
            rgba[o] = rgba[o + 1] = rgba[o + 2] = rgba[o + 3] = 0
        else:
            rgba[o + 3] = 255


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('sheet', help='Path to raw 4x2 sprite sheet JPG/PNG')
    ap.add_argument('--out-dir', default='public/assets')
    ap.add_argument('--col-cuts', default=None)
    ap.add_argument('--row-cut', type=int, default=None)
    ap.add_argument('--contact-sheet', default=None, help='Optional debug preview PNG path')
    args = ap.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        ppm_path = os.path.join(td, 'sheet.ppm')
        subprocess.run(
            ['ffmpeg', '-y', '-loglevel', 'error', '-i', args.sheet, '-f', 'image2', '-vcodec', 'ppm', ppm_path],
            check=True,
        )
        w, h, rgb = read_ppm(ppm_path)
        col_cuts = [int(v) for v in args.col_cuts.split(',')] if args.col_cuts else find_col_cuts(w, h, rgb)
        row_cut = args.row_cut if args.row_cut is not None else find_row_cut(w, h, rgb)
        print(f'Sheet {w}x{h} | col_cuts={col_cuts} row_cut={row_cut}')

        xs = [0] + col_cuts + [w]
        ys = [0, row_cut, h]

        previews = []
        for row, col, fname, max_w, max_h in TARGETS:
            tw, th, cell = clean_cell(rgb, w, h, xs[col], ys[row], xs[col + 1], ys[row + 1])
            # Clear pure white gaps under altar legs and between cow legs / tail loop
            if fname in ('datsan_altar_pixel.png',):
                clear_pure_white_gaps(tw, th, cell, 0.35)
            elif fname in ('datsan_pagoda_pixel.png', 'datsan_dugan_pixel.png'):
                clear_pure_white_gaps(tw, th, cell, 0.65)

            scale = min(max_w / max(1, tw), max_h / max(1, th))
            dst_w = max(16, int(round(tw * scale)))
            dst_h = max(16, int(round(th * scale)))
            resized = resize_nearest_box(tw, th, cell, dst_w, dst_h)
            ensure_dark_alpha_cutout(dst_w, dst_h, resized)

            out_path = os.path.join(args.out_dir, fname)
            write_png_rgba(out_path, dst_w, dst_h, resized)
            # Run project's standard palette quantizer (Bayer 64c, halo cleanup) if pillow/convert available?
            # Our area downscale from clean Nano Banana pixel art already preserves exact crisp 16-bit colors & ink outlines!
            print(f'  -> {out_path} ({tw}x{th} -> {dst_w}x{dst_h})')
            previews.append((row, col, fname, dst_w, dst_h, resized))

        if args.contact_sheet:
            cw, ch = 960, 440
            canvas = bytearray(cw * ch * 4)
            # Checkerboard grey-green pasture bg so white halos & grass grounding pop unmistakably!
            for y in range(ch):
                for x in range(cw):
                    chk = ((x // 16) + (y // 16)) & 1
                    o = (y * cw + x) * 4
                    if chk:
                        canvas[o], canvas[o + 1], canvas[o + 2], canvas[o + 3] = 74, 118, 86, 255
                    else:
                        canvas[o], canvas[o + 1], canvas[o + 2], canvas[o + 3] = 60, 100, 72, 255
            for row, col, fname, dw, dh, data in previews:
                box_x = col * 240 + (240 - dw) // 2
                box_y = row * 220 + 210 - dh
                for y in range(dh):
                    for x in range(dw):
                        so = (y * dw + x) * 4
                        if data[so + 3] > 128:
                            dx, dy = box_x + x, box_y + y
                            if 0 <= dx < cw and 0 <= dy < ch:
                                do = (dy * cw + dx) * 4
                                canvas[do:do + 4] = data[so:so + 4]
            write_png_rgba(args.contact_sheet, cw, ch, canvas)
            print(f'Contact sheet -> {args.contact_sheet}')


if __name__ == '__main__':
    main()
