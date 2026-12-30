#!/usr/bin/env python3
"""
Unified zero-purple 16-bit pixel-art asset converter for BAIKAL RUN.
Standardizes on flat pure WHITE (#FFFFFF) chroma-key backgrounds (zero JPEG 4:2:0
purple/magenta bleed!) while still safely cleaning legacy #FF00FF magenta inputs.
Pure Python stdlib + ffmpeg (zero PIL/numpy required).

Usage:
  python3 scripts/convert_pixel_asset.py <src> <dst> <target_w> <target_h> \
    [--bg auto|white|magenta] [--inner-holes] \
    [--ref-palette <ref_png>] [--max-colors 64]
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
        data = f.read()
    pos = 0
    tokens = []
    while len(tokens) < 4:
        while pos < len(data) and data[pos:pos + 1] in (b' ', b'\t', b'\r', b'\n'):
            pos += 1
        if data[pos:pos + 1] == b'#':
            while pos < len(data) and data[pos:pos + 1] != b'\n':
                pos += 1
            continue
        start = pos
        while pos < len(data) and data[pos:pos + 1] not in (b' ', b'\t', b'\r', b'\n'):
            pos += 1
        tokens.append(data[start:pos].decode('ascii'))
    if tokens[0] != 'P6':
        raise ValueError(f'Expected P6 PPM, got {tokens[0]}')
    w, h, maxv = int(tokens[1]), int(tokens[2]), int(tokens[3])
    if maxv != 255:
        raise ValueError(f'Unsupported maxval {maxv}')
    pos += 1
    raw = data[pos:pos + w * h * 3]
    if len(raw) != w * h * 3:
        raise ValueError(f'Truncated PPM: expected {w * h * 3}, got {len(raw)}')
    return w, h, bytearray(raw)


def write_png_rgba(path, w, h, rgba):
    def chunk(ctype, cdata):
        return (
            struct.pack('>I', len(cdata))
            + ctype
            + cdata
            + struct.pack('>I', zlib.crc32(ctype + cdata) & 0xffffffff)
        )

    raw_rows = bytearray()
    stride = w * 4
    for y in range(h):
        raw_rows.append(0)
        raw_rows.extend(rgba[y * stride:(y + 1) * stride])
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), 9)
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n')
        f.write(chunk(b'IHDR', ihdr))
        f.write(chunk(b'IDAT', idat))
        f.write(chunk(b'IEND', b''))


def color_dist(r, g, b, br, bg, bb):
    return abs(r - br) + abs(g - bg) + abs(b - bb)


def is_bg_pixel(r, g, b, br, bg, bb, bg_mode):
    if bg_mode == 'white':
        return r > 218 and g > 218 and b > 218 and (max(r, g, b) - min(r, g, b)) < 28
    if bg_mode == 'magenta':
        if r > 140 and b > 130 and g < 115 and (r - g) > 48 and (b - g) > 40:
            return True
    return color_dist(r, g, b, br, bg, bb) <= 82


def clear_large_inner_holes(rgb, alpha, w, h, bg_mode, min_pixels=48):
    """Key enclosed archway / steel-lattice openings without eating small white windows/shields."""
    visited = bytearray(w * h)
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            start = y * w + x
            if visited[start] or alpha[start] == 0:
                continue
            i = start * 3
            r, g, b = rgb[i], rgb[i + 1], rgb[i + 2]
            if bg_mode == 'white':
                if not (r > 230 and g > 230 and b > 230 and (max(r, g, b) - min(r, g, b)) < 18):
                    continue
            elif bg_mode == 'magenta':
                if not (r > 145 and b > 135 and g < 105 and min(r, b) - g > 55):
                    continue
            else:
                continue

            comp = []
            q = deque([start])
            visited[start] = 1
            while q:
                cur = q.popleft()
                comp.append(cur)
                cx = cur % w
                cy = cur // w
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        nidx = ny * w + nx
                        if visited[nidx] or alpha[nidx] == 0:
                            continue
                        ni = nidx * 3
                        nr, ng, nb = rgb[ni], rgb[ni + 1], rgb[ni + 2]
                        ok = (
                            (nr > 224 and ng > 224 and nb > 224 and (max(nr, ng, nb) - min(nr, ng, nb)) < 24)
                            if bg_mode == 'white'
                            else (nr > 135 and nb > 125 and ng < 115 and min(nr, nb) - ng > 45)
                        )
                        if ok:
                            visited[nidx] = 1
                            q.append(nidx)
            if len(comp) >= min_pixels:
                for idx in comp:
                    alpha[idx] = 0


def compute_wall_metrics(png_path, w, h):
    raw = subprocess.check_output([
        'ffmpeg', '-loglevel', 'error', '-i', png_path,
        '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'
    ])
    thresh = int(w * 0.85)
    wall_top_y = 0
    for y in range(int(h * 0.65)):
        opaque = sum(1 for x in range(w) if raw[(y * w + x) * 4 + 3] >= 200)
        if opaque >= thresh:
            wall_top_y = y
            break
    y0, y1 = int(h * 0.50), max(int(h * 0.50) + 1, int(h * 0.88))
    lefts, rights = [], []
    for y in range(y0, y1):
        row = y * w * 4
        lx = next((x for x in range(w) if raw[row + x * 4 + 3] >= 200), -1)
        rx = next((x for x in range(w - 1, -1, -1) if raw[row + x * 4 + 3] >= 200), -1)
        if lx >= 0 and rx >= lx:
            lefts.append(lx)
            rights.append(rx)
    lefts.sort()
    rights.sort()
    mid = len(lefts) // 2
    wl = (lefts[mid] / w) if lefts else 0.0
    wr = ((rights[mid] + 1) / w) if rights else 1.0
    return wall_top_y / h, wl, wr


def convert_asset(src_path, dst_path, target_w, target_h, ref_palette=None, max_colors=64, bg='auto', inner_holes=False, no_crop=False):
    os.makedirs(os.path.dirname(os.path.abspath(dst_path)), exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='baikal_px_') as tmp:
        ppm_in = os.path.join(tmp, 'in.ppm')
        rgba_crop = os.path.join(tmp, 'crop.png')
        resized = os.path.join(tmp, 'resized.png')
        prepal = os.path.join(tmp, 'prepal.png')
        palette_png = os.path.join(tmp, 'palette.png')

        subprocess.run([
            'ffmpeg', '-y', '-loglevel', 'error', '-i', src_path,
            '-vf', 'scale=512:-1:flags=lanczos', ppm_in
        ], check=True)
        w, h, rgb = read_ppm(ppm_in)

        samples = []
        for sx, sy in [(2, 2), (w - 3, 2), (w // 2, 2), (2, h // 4), (w - 3, h // 4)]:
            i = (sy * w + sx) * 3
            samples.append((rgb[i], rgb[i + 1], rgb[i + 2]))
        br = sorted(s[0] for s in samples)[len(samples) // 2]
        bg_g = sorted(s[1] for s in samples)[len(samples) // 2]
        bb = sorted(s[2] for s in samples)[len(samples) // 2]

        if bg == 'auto':
            if br > 228 and bg_g > 228 and bb > 228:
                bg_mode = 'white'
            elif br > 160 and bb > 150 and bg_g < 110:
                bg_mode = 'magenta'
            else:
                bg_mode = 'solid'
        else:
            bg_mode = bg

        alpha = bytearray([255] * (w * h))
        visited = bytearray(w * h)
        q = deque()

        def try_seed(x, y):
            idx = y * w + x
            if visited[idx]:
                return
            i = idx * 3
            if is_bg_pixel(rgb[i], rgb[i + 1], rgb[i + 2], br, bg_g, bb, bg_mode):
                visited[idx] = 1
                alpha[idx] = 0
                q.append((x, y))

        for x in range(w):
            try_seed(x, 0)
            try_seed(x, h - 1)
        for y in range(h):
            try_seed(0, y)
            try_seed(w - 1, y)

        while q:
            x, y = q.popleft()
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h:
                    nidx = ny * w + nx
                    if visited[nidx]:
                        continue
                    i = nidx * 3
                    if is_bg_pixel(rgb[i], rgb[i + 1], rgb[i + 2], br, bg_g, bb, bg_mode):
                        visited[nidx] = 1
                        alpha[nidx] = 0
                        q.append((nx, ny))

        if inner_holes:
            clear_large_inner_holes(rgb, alpha, w, h, bg_mode, min_pixels=48)

        # Clean border fringe (white light-grey halo OR legacy magenta purple fringe)
        if bg_mode == 'white':
            to_clear = []
            for y in range(h):
                for x in range(w):
                    idx = y * w + x
                    if alpha[idx] == 0:
                        continue
                    touches_clear = any(
                        nx < 0 or nx >= w or ny < 0 or ny >= h or alpha[ny * w + nx] == 0
                        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))
                    )
                    if not touches_clear:
                        continue
                    i = idx * 3
                    r, g, b = rgb[i], rgb[i + 1], rgb[i + 2]
                    if r > 205 and g > 205 and b > 205 and (max(r, g, b) - min(r, g, b)) < 24:
                        to_clear.append(idx)
            for idx in to_clear:
                alpha[idx] = 0
        elif bg_mode == 'magenta':
            for pass_i in range(2):
                to_clear = []
                for y in range(h):
                    for x in range(w):
                        idx = y * w + x
                        if alpha[idx] == 0:
                            continue
                        touches_clear = any(
                            nx < 0 or nx >= w or ny < 0 or ny >= h or alpha[ny * w + nx] == 0
                            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))
                        )
                        if not touches_clear:
                            continue
                        i = idx * 3
                        r, g, b = rgb[i], rgb[i + 1], rgb[i + 2]
                        if r > 90 and b > 85 and (min(r, b) - g) > 28:
                            if pass_i == 0 and r > 125 and b > 115 and g < 110:
                                to_clear.append(idx)
                            else:
                                rgb[i] = max(0, min(255, int(g + (r - g) * 0.15)))
                                rgb[i + 2] = max(0, min(255, int(g + (b - g) * 0.15)))
                for idx in to_clear:
                    alpha[idx] = 0

        if no_crop:
            min_x, max_x, min_y, max_y = 0, w - 1, 0, h - 1
        else:
            min_x, max_x, min_y, max_y = w, -1, h, -1
            for y in range(h):
                for x in range(w):
                    if alpha[y * w + x] > 0:
                        if x < min_x: min_x = x
                        if x > max_x: max_x = x
                        if y < min_y: min_y = y
                        if y > max_y: max_y = y
            if max_x < min_x or max_y < min_y:
                raise RuntimeError('All pixels became transparent')

        cw, ch = max_x - min_x + 1, max_y - min_y + 1
        cropped = bytearray(cw * ch * 4)
        for y in range(ch):
            for x in range(cw):
                sidx = (min_y + y) * w + (min_x + x)
                si = sidx * 3
                di = (y * cw + x) * 4
                cropped[di] = rgb[si]
                cropped[di + 1] = rgb[si + 1]
                cropped[di + 2] = rgb[si + 2]
                cropped[di + 3] = alpha[sidx]

        write_png_rgba(rgba_crop, cw, ch, cropped)

        subprocess.run([
            'ffmpeg', '-y', '-loglevel', 'error', '-i', rgba_crop,
            '-vf', f'scale={target_w}:{target_h}:flags=lanczos', resized
        ], check=True)

        raw_bytes = subprocess.check_output([
            'ffmpeg', '-loglevel', 'error', '-i', resized,
            '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'
        ])
        rgba = bytearray(raw_bytes)
        for y in range(target_h):
            for x in range(target_w):
                i = (y * target_w + x) * 4
                if rgba[i + 3] < 128:
                    rgba[i] = rgba[i + 1] = rgba[i + 2] = rgba[i + 3] = 0
                else:
                    rgba[i + 3] = 255
                    r, g, b = rgba[i], rgba[i + 1], rgba[i + 2]
                    if bg_mode == 'magenta' and r > 110 and b > 105 and (min(r, b) - g) > 32:
                        rgba[i] = rgba[i + 2] = g

        # Automatically strip white-matte JPEG edge halos when keying from #FFFFFF background
        if bg_mode == 'white':
            try:
                from defringe_and_trim import defringe_white
                defringe_white(target_w, target_h, rgba, foliage=False, passes=2)
            except Exception:
                pass

        write_png_rgba(prepal, target_w, target_h, rgba)

        pal_source = ref_palette if ref_palette else prepal
        subprocess.run([
            'ffmpeg', '-y', '-loglevel', 'error', '-i', pal_source,
            '-vf', f'palettegen=max_colors={max_colors}:reserve_transparent=1:transparency_color=000000',
            palette_png
        ], check=True)
        subprocess.run([
            'ffmpeg', '-y', '-loglevel', 'error', '-i', prepal, '-i', palette_png,
            '-lavfi', 'paletteuse=dither=bayer:bayer_scale=2:alpha_threshold=128',
            dst_path
        ], check=True)

    wall_top, wall_left, wall_right = compute_wall_metrics(dst_path, target_w, target_h)
    mode = f'locked to {os.path.basename(ref_palette)}' if ref_palette else f'self {max_colors}c'
    print(
        f'OK {dst_path} ({target_w}x{target_h}, bg={bg_mode}, {mode}) '
        f'wallStartFrac={wall_top:.3f} wallLeftFrac={wall_left:.3f} wallRightFrac={wall_right:.3f}'
    )


def main():
    ap = argparse.ArgumentParser(description='Convert Nano Banana sprite to unified zero-purple 16-bit PNG')
    ap.add_argument('src')
    ap.add_argument('dst')
    ap.add_argument('target_w', type=int)
    ap.add_argument('target_h', type=int)
    ap.add_argument('--bg', choices=['auto', 'white', 'magenta', 'solid'], default='auto')
    ap.add_argument('--inner-holes', action='store_true', help='Also key large enclosed background openings (arches, lattices)')
    ap.add_argument('--no-crop', action='store_true', help='Preserve original crop box (used by box-sheet slicer)')
    ap.add_argument('--ref-palette', default=None, help='Reference PNG whose palette this asset must lock to')
    ap.add_argument('--max-colors', type=int, default=64)
    args = ap.parse_args()
    convert_asset(
        args.src, args.dst, args.target_w, args.target_h,
        args.ref_palette, args.max_colors, args.bg, args.inner_holes, args.no_crop
    )


if __name__ == '__main__':
    main()
