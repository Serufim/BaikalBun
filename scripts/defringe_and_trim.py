#!/usr/bin/env python3
"""
White-matte defringe & bottom-trim utility for BAIKAL RUN pixel-art PNG assets.
Uses pure Python stdlib + ffmpeg/ffprobe (no PIL/numpy required).
"""
import argparse
import json
import struct
import subprocess
import zlib
from pathlib import Path


def read_rgba(path: Path):
    probe = subprocess.run(
        ["ffprobe", "-v", "quiet", "-print_format", "json", "-show_streams", str(path)],
        capture_output=True, text=True, check=True,
    )
    stream = json.loads(probe.stdout)["streams"][0]
    w, h = int(stream["width"]), int(stream["height"])
    raw = subprocess.run(
        ["ffmpeg", "-v", "quiet", "-i", str(path), "-f", "rawvideo", "-pix_fmt", "rgba", "-"],
        capture_output=True, check=True,
    ).stdout
    return w, h, bytearray(raw)


def write_png_rgba(path: Path, width: int, height: int, rgba: bytes) -> None:
    def chunk(ctype: bytes, data: bytes) -> bytes:
        c = ctype + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c) & 0xFFFFFFFF)

    rows = bytearray()
    stride = width * 4
    for y in range(height):
        rows.append(0)
        rows.extend(rgba[y * stride : (y + 1) * stride])

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    out = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(bytes(rows), 9))
        + chunk(b"IEND", b"")
    )
    path.write_bytes(out)


def count_white_halo(w: int, h: int, rgba: bytearray, lum_thresh: float = 142, sat_thresh: float = 0.30) -> int:
    cnt = 0
    for y in range(h):
        for x in range(w):
            i = (y * w + x) * 4
            r, g, b, a = rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]
            if a <= 20:
                continue
            lum = 0.30 * r + 0.59 * g + 0.11 * b
            mx = max(r, g, b)
            sat = (mx - min(r, g, b)) / max(1, mx)
            if lum > lum_thresh and sat < sat_thresh:
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and rgba[(ny * w + nx) * 4 + 3] <= 20:
                        cnt += 1
                        break
    return cnt


def defringe_white(w: int, h: int, rgba: bytearray, foliage: bool = False, passes: int = 3):
    removed = 0
    recolored = 0
    for _ in range(passes):
        src = bytes(rgba)
        to_clear = []
        to_tint = []
        for y in range(h):
            for x in range(w):
                i = (y * w + x) * 4
                r, g, b, a = src[i], src[i + 1], src[i + 2], src[i + 3]
                if a <= 20:
                    continue
                lum = 0.30 * r + 0.59 * g + 0.11 * b
                mx = max(r, g, b)
                sat = (mx - min(r, g, b)) / max(1, mx)
                if not (lum > 142 and sat < 0.30):
                    continue

                adj_transparent = False
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[(ny * w + nx) * 4 + 3] <= 20:
                        adj_transparent = True
                        break
                if not adj_transparent:
                    continue

                # Gather interior non-fringe opaque 8-neighbors
                good = []
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        if dx == 0 and dy == 0:
                            continue
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h:
                            ni = (ny * w + nx) * 4
                            nr, ng, nb, na = src[ni], src[ni + 1], src[ni + 2], src[ni + 3]
                            if na > 100:
                                nlum = 0.30 * nr + 0.59 * ng + 0.11 * nb
                                nmx = max(nr, ng, nb)
                                nsat = (nmx - min(nr, ng, nb)) / max(1, nmx)
                                if not (nlum > 142 and nsat < 0.30):
                                    good.append((nr, ng, nb))

                if len(good) < (4 if foliage else 3):
                    to_clear.append(i)
                elif foliage:
                    ar = int(sum(p[0] for p in good) / len(good) * 0.62)
                    ag = int(sum(p[1] for p in good) / len(good) * 0.66)
                    ab = int(sum(p[2] for p in good) / len(good) * 0.60)
                    to_tint.append((i, max(16, min(ar, 56)), max(22, min(ag, 68)), max(16, min(ab, 52))))
                else:
                    ar = int(sum(p[0] for p in good) / len(good) * 0.78)
                    ag = int(sum(p[1] for p in good) / len(good) * 0.78)
                    ab = int(sum(p[2] for p in good) / len(good) * 0.78)
                    to_tint.append((i, ar, ag, ab))

        for i in to_clear:
            rgba[i + 3] = 0
            removed += 1
        for i, nr, ng, nb in to_tint:
            rgba[i], rgba[i + 1], rgba[i + 2] = nr, ng, nb
            recolored += 1

    # Final hard scrub on any stubborn isolated white/grey edge specks
    src = bytes(rgba)
    for y in range(h):
        for x in range(w):
            i = (y * w + x) * 4
            r, g, b, a = src[i], src[i + 1], src[i + 2], src[i + 3]
            if a <= 20:
                continue
            lum = 0.30 * r + 0.59 * g + 0.11 * b
            mx = max(r, g, b)
            sat = (mx - min(r, g, b)) / max(1, mx)
            if lum > 142 and sat < 0.30:
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[(ny * w + nx) * 4 + 3] <= 20:
                        if foliage:
                            rgba[i], rgba[i + 1], rgba[i + 2] = 29, 36, 28
                        else:
                            rgba[i], rgba[i + 1], rgba[i + 2] = int(r * 0.45), int(g * 0.45), int(b * 0.45)
                        recolored += 1
                        break

    return removed, recolored


def trim_bottom(w: int, h: int, rgba: bytearray):
    last_row = -1
    for y in range(h - 1, -1, -1):
        row_start = y * w * 4
        if any(rgba[row_start + x * 4 + 3] > 30 for x in range(w)):
            last_row = y
            break
    if last_row == -1 or last_row >= h - 1:
        return h, rgba, 0
    new_h = last_row + 1
    trimmed = h - new_h
    return new_h, bytearray(rgba[: new_h * w * 4]), trimmed


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("path")
    ap.add_argument("--defringe", action="store_true")
    ap.add_argument("--foliage", action="store_true")
    ap.add_argument("--trim-bottom", action="store_true")
    ap.add_argument("--passes", type=int, default=3)
    args = ap.parse_args()

    p = Path(args.path)
    w, h, rgba = read_rgba(p)
    before_halo = count_white_halo(w, h, rgba)
    removed = recolored = trimmed = 0

    if args.defringe:
        removed, recolored = defringe_white(w, h, rgba, foliage=args.foliage, passes=args.passes)
    if args.trim_bottom:
        h, rgba, trimmed = trim_bottom(w, h, rgba)

    after_halo = count_white_halo(w, h, rgba)
    write_png_rgba(p, w, h, rgba)
    print(f"OK {p.name} ({w}x{h}): halo {before_halo}->{after_halo} (cleared={removed}, tinted={recolored}, bottom_trimmed={trimmed}px)")


if __name__ == "__main__":
    main()
