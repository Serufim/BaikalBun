#!/usr/bin/env python3
"""
Harmonizes wooden endwall palettes (endwall_izba_pixel.png & endwall_terem_pixel.png)
to match their corresponding front facade PNGs (facade_izba_pixel.png & facade_terem_pixel.png)
using pure Python stdlib + ffmpeg (no PIL/numpy required).
"""
import json
import subprocess
import sys
import zlib
import struct
from pathlib import Path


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
    out = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(rows), 9)) + chunk(b"IEND", b"")
    path.write_bytes(out)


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


def clamp_byte(v: float) -> int:
    return 0 if v < 0 else (255 if v > 255 else int(round(v)))


def zone_stats(rgba: bytes):
    green, brown, light, teal = [], [], [], []
    for i in range(0, len(rgba), 4):
        r, g, b, a = rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]
        if a < 128:
            continue
        lum = 0.30 * r + 0.59 * g + 0.11 * b
        spread = max(r, g, b) - min(r, g, b)
        if g > r + 6 and g >= b + 2:
            green.append((r, g, b))
        elif r > g + 4 and g > b + 2 and lum < 155:
            brown.append((r, g, b))
        elif lum > 155 and spread < 35:
            light.append((r, g, b))
        elif g >= r - 2 and b >= r - 2 and b > 70 and g > 70 and abs(g - b) < 30 and spread >= 18:
            teal.append((r, g, b))

    def avg(arr):
        if not arr:
            return None
        n = len(arr)
        return (sum(p[0] for p in arr) / n, sum(p[1] for p in arr) / n, sum(p[2] for p in arr) / n)

    return {"green": avg(green), "brown": avg(brown), "light": avg(light), "teal": avg(teal)}


def harmonize_pair(facade_path: Path, endwall_path: Path, label: str, extra_roof_richness: bool = False):
    _, _, f_rgba = read_rgba(facade_path)
    ew, eh, e_rgba = read_rgba(endwall_path)

    fs = zone_stats(f_rgba)
    es = zone_stats(e_rgba)
    print(f"[{label}] facade={fs}")
    print(f"[{label}] before={es}")

    # Compute gentle per-zone RGB ratios anchored to front facade clusters
    def ratios(target, src, min_r=0.72, max_r=1.28):
        if not target or not src:
            return (1.0, 1.0, 1.0)
        return tuple(max(min_r, min(max_r, target[k] / max(1.0, src[k]))) for k in range(3))

    r_green = ratios(fs["green"], es["green"], 0.70, 1.25)
    r_brown = ratios(fs["brown"], es["brown"], 0.76, 1.22)
    r_light = ratios(fs["light"], es["light"], 0.90, 1.15)
    r_teal = ratios(fs["teal"], es["teal"], 0.85, 1.18)

    changed = 0
    for i in range(0, len(e_rgba), 4):
        r, g, b, a = e_rgba[i], e_rgba[i + 1], e_rgba[i + 2], e_rgba[i + 3]
        if a < 10:
            continue
        lum = 0.30 * r + 0.59 * g + 0.11 * b
        spread = max(r, g, b) - min(r, g, b)
        nr, ng, nb = r, g, b

        if g > r + 6 and g >= b + 2:
            nr = r * r_green[0]
            ng = g * r_green[1]
            nb = b * r_green[2]
            if extra_roof_richness:
                # Match facade_izba emerald roof saturation closely without muddying shadows
                nr *= 0.90
                ng *= 1.03
                nb *= 0.90
        elif r > g + 4 and g > b + 2 and lum < 155:
            nr = r * r_brown[0]
            ng = g * r_brown[1]
            nb = b * r_brown[2]
            if extra_roof_richness:
                # Slightly richer golden-chestnut log warmth matching facade_izba
                nr += 2
                nb -= 2
        elif lum > 155 and spread < 35:
            nr = r * r_light[0]
            ng = g * r_light[1]
            nb = b * r_light[2]
        elif g >= r - 2 and b >= r - 2 and b > 70 and g > 70 and abs(g - b) < 30 and spread >= 18:
            nr = r * r_teal[0]
            ng = g * r_teal[1]
            nb = b * r_teal[2]
        else:
            continue

        cr, cg, cb = clamp_byte(nr), clamp_byte(ng), clamp_byte(nb)
        if cr != r or cg != g or cb != b:
            e_rgba[i], e_rgba[i + 1], e_rgba[i + 2] = cr, cg, cb
            changed += 1

    write_png_rgba(endwall_path, ew, eh, e_rgba)
    after = zone_stats(e_rgba)
    print(f"[{label}] after ={after} (changed {changed} px)")


def main():
    assets = Path("public/assets")
    harmonize_pair(assets / "facade_izba_pixel.png", assets / "endwall_izba_pixel.png", "izba", extra_roof_richness=True)
    harmonize_pair(assets / "facade_terem_pixel.png", assets / "endwall_terem_pixel.png", "terem", extra_roof_richness=False)


if __name__ == "__main__":
    main()
