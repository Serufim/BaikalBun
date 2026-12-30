#!/usr/bin/env python3
"""Widen public/assets/ges_crane_pixel.png from 148x169 to 284x169 so both
truss legs stand firmly OFF the asphalt on the side concrete crane rails.
Preserves exact pixel-art colors & crisp nearest-neighbor scaling. Pure stdlib.
"""

import struct
import zlib


def read_png_rgba(path):
    with open(path, 'rb') as f:
        assert f.read(8) == b'\x89PNG\r\n\x1a\n'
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
            rgba[o], rgba[o + 1], rgba[o + 2], rgba[o + 3] = r, g, b, a
    elif ct == 6:
        rgba[:] = out
    elif ct == 2:
        for i in range(w * h):
            s, o = i * 3, i * 4
            rgba[o], rgba[o + 1], rgba[o + 2], rgba[o + 3] = out[s], out[s + 1], out[s + 2], 255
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


def blit(src, sw, sh, dst, dw, dh, sx0, sy0, sx1, sy1, dx0, dy0, over=True):
    for y in range(sy0, sy1):
        dy = dy0 + (y - sy0)
        if dy < 0 or dy >= dh:
            continue
        for x in range(sx0, sx1):
            dx = dx0 + (x - sx0)
            if dx < 0 or dx >= dw:
                continue
            so = (y * sw + x) * 4
            sa = src[so + 3]
            if sa == 0 and over:
                continue
            do = (dy * dw + dx) * 4
            dst[do] = src[so]
            dst[do + 1] = src[so + 1]
            dst[do + 2] = src[so + 2]
            dst[do + 3] = sa


def blit_scaled_x(src, sw, sh, dst, dw, dh, sx0, sy0, sx1, sy1, dx0, dy0, target_w, over=True):
    src_w = sx1 - sx0
    for y in range(sy0, sy1):
        dy = dy0 + (y - sy0)
        if dy < 0 or dy >= dh:
            continue
        for ix in range(target_w):
            dx = dx0 + ix
            if dx < 0 or dx >= dw:
                continue
            sx = sx0 + int((ix + 0.5) * src_w / target_w)
            if sx >= sx1:
                sx = sx1 - 1
            so = (y * sw + sx) * 4
            sa = src[so + 3]
            if sa == 0 and over:
                continue
            do = (dy * dw + dx) * 4
            dst[do] = src[so]
            dst[do + 1] = src[so + 1]
            dst[do + 2] = src[so + 2]
            dst[do + 3] = sa


def main():
    path = 'public/assets/ges_crane_pixel.png'
    sw, sh, src = read_png_rgba(path)
    assert sw == 148 and sh == 169, f'Expected 148x169, got {sw}x{sh}'

    dw, dh = 284, sh
    dst = bytearray(dw * dh * 4)

    # 1. Span horizontal main box girder (y=48..67) across full 284px width:
    #    left overhang (0..55 -> 0..55), tiled clean mid-span strip (56..92) across 55..229,
    #    right overhang (93..148 -> 229..284).
    # First tile girder band (y=49..67) cleanly with mirrored seam to eliminate jumps
    mid_sx0, mid_sx1 = 56, 92  # 36px clean horizontal box girder section
    mid_w = mid_sx1 - mid_sx0
    for y in range(49, 68):
        for dx in range(55, 229):
            rel = dx - 55
            block = rel // mid_w
            pos = rel % mid_w
            sx = (mid_sx0 + pos) if (block % 2 == 0) else (mid_sx1 - 1 - pos)
            so = (y * sw + sx) * 4
            sa = src[so + 3]
            if sa == 0:
                continue
            do = (y * dw + dx) * 4
            dst[do:do + 4] = src[so:so + 4]

    # Left & right box girder overhangs (including handrails at y=46..48)
    blit(src, sw, sh, dst, dw, dh, 0, 44, 55, 68, 0, 44, over=True)
    blit(src, sw, sh, dst, dw, dh, 93, 44, 148, 68, 229, 44, over=True)

    # 2. Left leg (orig x=0..67, y=67..169) slimmed to 54px at x=2..56
    blit_scaled_x(src, sw, sh, dst, dw, dh, 4, 67, 67, sh, 2, 67, 54, over=True)
    # 3. Right leg (orig x=80..147, y=67..169) slimmed to 54px at x=228..282
    blit_scaled_x(src, sw, sh, dst, dw, dh, 81, 67, 145, sh, 228, 67, 54, over=True)

    # Clean girder-to-leg diagonal bracket / gusset top transition (y=62..68)
    for y in range(60, 68):
        # ensure solid dark girder underside directly above both slimmed legs
        for lx in range(6, 52):
            so = (y * sw + 30) * 4
            if dst[(y * dw + lx) * 4 + 3] == 0 and src[so + 3] > 0:
                dst[(y * dw + lx) * 4:(y * dw + lx) * 4 + 4] = src[so:so + 4]
        for rx in range(232, 278):
            so = (y * sw + 118) * 4
            if dst[(y * dw + rx) * 4 + 3] == 0 and src[so + 3] > 0:
                dst[(y * dw + rx) * 4:(y * dw + rx) * 4 + 4] = src[so:so + 4]

    # 4. Top operator cabin & machinery house centered at x_center = 142
    #    Orig cabin center is x=74 (x=42..112), so dx offset = 142 - 74 = +68
    blit(src, sw, sh, dst, dw, dh, 36, 0, 118, 50, 36 + 68, 0, over=True)

    # 5. Central hanging hook & dual hoist cables (orig x=67..81, y=67..125), centered at 142
    blit(src, sw, sh, dst, dw, dh, 67, 67, 81, 125, 67 + 68, 67, over=True)

    # Re-ensure crisp dark bottom cable attachment to girder underside at x=139..145, y=65..67
    for y in range(66, 68):
        for sx in (71, 75):
            dx = sx + 68
            so = (70 * sw + sx) * 4
            do = (y * dw + dx) * 4
            if src[so + 3] > 0:
                dst[do:do + 4] = src[so:so + 4]

    write_png_rgba(path, dw, dh, dst)

    # Report leg X extents at bottom
    bottom_runs = []
    in_r = False
    st = 0
    for x in range(dw):
        op = dst[((dh - 5) * dw + x) * 4 + 3] > 128
        if op and not in_r:
            st = x
            in_r = True
        elif not op and in_r:
            bottom_runs.append((st, x - 1))
            in_r = False
    if in_r:
        bottom_runs.append((st, dw - 1))
    print(f'OK {path}: {dw}x{dh}, bottom runs={bottom_runs}')


if __name__ == '__main__':
    main()
