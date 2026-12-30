#!/usr/bin/env python3
"""Remove enclosed bright white sky-gap ("snow") pockets from forest wall canopies
while preserving lower white birch trunks. Pure Python stdlib (zero dependencies).
"""

import struct
import sys
import zlib
from collections import deque


def read_png_rgba(path):
    with open(path, 'rb') as f:
        sig = f.read(8)
        assert sig == b'\x89PNG\r\n\x1a\n', f'Not a PNG: {path}'
        idat = bytearray()
        plte = None
        trns = b''
        w = h = bd = ct = 0
        while True:
            hdr = f.read(8)
            if len(hdr) < 8:
                break
            ln, ty = struct.unpack('>I4s', hdr)
            data = f.read(ln)
            f.read(4)
            if ty == b'IHDR':
                w, h, bd, ct = struct.unpack('>IIBB', data[:10])
            elif ty == b'PLTE':
                plte = [(data[i], data[i + 1], data[i + 2]) for i in range(0, len(data), 3)]
            elif ty == b'tRNS':
                trns = data
            elif ty == b'IDAT':
                idat.extend(data)
            elif ty == b'IEND':
                break

    raw = zlib.decompress(bytes(idat))
    bpp = 1 if ct == 3 else (4 if ct == 6 else 3)
    stride = w * bpp
    out = bytearray(h * stride)
    pos = 0
    for y in range(h):
        flt = raw[pos]
        pos += 1
        row = raw[pos:pos + stride]
        pos += stride
        row_off = y * stride
        prev_off = (y - 1) * stride
        for x in range(stride):
            a = out[row_off + x - bpp] if x >= bpp else 0
            b = out[prev_off + x] if y > 0 else 0
            c = out[prev_off + x - bpp] if (y > 0 and x >= bpp) else 0
            v = row[x]
            if flt == 0:
                out[row_off + x] = v
            elif flt == 1:
                out[row_off + x] = (v + a) & 0xFF
            elif flt == 2:
                out[row_off + x] = (v + b) & 0xFF
            elif flt == 3:
                out[row_off + x] = (v + ((a + b) >> 1)) & 0xFF
            elif flt == 4:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                out[row_off + x] = (v + pr) & 0xFF

    rgba = bytearray(w * h * 4)
    if ct == 3:
        for i in range(w * h):
            idx = out[i]
            r, g, b = plte[idx]
            a = trns[idx] if idx < len(trns) else 255
            o = i * 4
            rgba[o] = r
            rgba[o + 1] = g
            rgba[o + 2] = b
            rgba[o + 3] = a
    elif ct == 6:
        rgba[:] = out
    elif ct == 2:
        for i in range(w * h):
            s = i * 3
            o = i * 4
            rgba[o] = out[s]
            rgba[o + 1] = out[s + 1]
            rgba[o + 2] = out[s + 2]
            rgba[o + 3] = 255
    else:
        raise ValueError(f'Unsupported PNG color type {ct}')
    return w, h, rgba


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
    idat = zlib.compress(bytes(raw), 9)
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n')
        f.write(chunk(b'IHDR', ihdr))
        f.write(chunk(b'IDAT', idat))
        f.write(chunk(b'IEND', b''))


def is_bright_neutral(r, g, b, a, min_val=175, max_sat=38):
    if a < 100:
        return False
    mn = min(r, g, b)
    mx = max(r, g, b)
    return mn >= min_val and (mx - mn) <= max_sat


def clean_forest(path):
    w, h, rgba = read_png_rgba(path)
    visited = bytearray(w * h)
    cleared_mask = bytearray(w * h)
    cleared_px = 0
    kept_trunks = 0
    removed_comps = 0

    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if visited[idx]:
                continue
            o = idx * 4
            if not is_bright_neutral(rgba[o], rgba[o + 1], rgba[o + 2], rgba[o + 3], 175, 38):
                continue

            q = deque([(x, y)])
            visited[idx] = 1
            comp = []
            while q:
                cx, cy = q.popleft()
                comp.append((cx, cy))
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        ni = ny * w + nx
                        if not visited[ni]:
                            no = ni * 4
                            if is_bright_neutral(rgba[no], rgba[no + 1], rgba[no + 2], rgba[no + 3], 175, 38):
                                visited[ni] = 1
                                q.append((nx, ny))

            ys = [p[1] for p in comp]
            xs = [p[0] for p in comp]
            min_y, max_y = min(ys), max(ys)
            min_x, max_x = min(xs), max(xs)
            ch = max_y - min_y + 1
            cw = max_x - min_x + 1
            cy_mean = sum(ys) / len(ys)

            # Preserve vertical white birch trunks in the lower trunk band
            is_birch_trunk = (cy_mean >= 74 and ch > cw * 1.5 and max_y >= 96)
            if is_birch_trunk:
                kept_trunks += 1
                continue

            # Clear upper-canopy white sky-gap pockets
            should_clear = False
            if max_y < 98:
                should_clear = True
            elif min_y < 70:
                should_clear = True
            elif max_y < 104 and ch <= cw * 1.6:
                # Compact horizontal/blob white gap tucked between foliage
                should_clear = True

            if should_clear:
                # Verify brightness inside component (clear sky-white pixels; skip slightly darker olive twigs if mixed)
                comp_cleared = 0
                for cx, cy in comp:
                    ci = cy * w + cx
                    co = ci * 4
                    r, g, b = rgba[co], rgba[co + 1], rgba[co + 2]
                    if min(r, g, b) >= 180 and (max(r, g, b) - min(r, g, b)) <= 36:
                        rgba[co + 3] = 0
                        cleared_mask[ci] = 1
                        cleared_px += 1
                        comp_cleared += 1
                if comp_cleared > 0:
                    removed_comps += 1

    # 1-pixel defringe pass on opaque pixels adjacent to newly cleared holes
    defringed_px = 0
    for y in range(h):
        for x in range(w):
            ci = y * w + x
            co = ci * 4
            if rgba[co + 3] < 40:
                continue
            r, g, b = rgba[co], rgba[co + 1], rgba[co + 2]
            mn = min(r, g, b)
            sat = max(r, g, b) - mn
            if mn < 145 or sat > 32:
                continue
            adj_hole = False
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h and cleared_mask[ny * w + nx]:
                    adj_hole = True
                    break
            if adj_hole:
                if mn >= 175:
                    rgba[co + 3] = 0
                else:
                    # Darken pale fringe pixel toward deep foliage shadow #253827
                    rgba[co] = int(r * 0.28 + 0x25 * 0.72)
                    rgba[co + 1] = int(g * 0.28 + 0x38 * 0.72)
                    rgba[co + 2] = int(b * 0.28 + 0x27 * 0.72)
                defringed_px += 1

    # 2nd pass: clear tiny isolated bright white single/pair specks anywhere above birch trunk zone (y < 78)
    extra_specks = 0
    for y in range(0, min(78, h)):
        for x in range(w):
            co = (y * w + x) * 4
            if rgba[co + 3] < 40:
                continue
            r, g, b = rgba[co], rgba[co + 1], rgba[co + 2]
            if min(r, g, b) >= 182 and (max(r, g, b) - min(r, g, b)) <= 32:
                rgba[co + 3] = 0
                extra_specks += 1

    write_png_rgba(path, w, h, rgba)
    print(
        f'OK {path}: cleared={cleared_px}px ({removed_comps} comps), '
        f'defringed={defringed_px}px, specks={extra_specks}px, kept_birch_trunks={kept_trunks}'
    )


if __name__ == '__main__':
    for arg in sys.argv[1:]:
        clean_forest(arg)
