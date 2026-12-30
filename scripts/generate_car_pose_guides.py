#!/usr/bin/env python3
"""
Reusable 3D low-level horizontal chase-camera pose guide generator for BAIKAL RUN.
Produces pose_s1.png (~8.5 deg), pose_s2.png (~17.0 deg), pose_s3.png (~25.4 deg)
matching src/assets/sprites.js makeCarProjector(focal=5.8, camY=1.12, pitch=0).

Usage:
  python3 scripts/generate_car_pose_guides.py --body-type suv --out-dir ./tmp_poses
  python3 scripts/generate_car_pose_guides.py --body-type sedan --out-dir ./tmp_poses
"""
import argparse
import math
import os
import struct
import zlib

W, H = 512, 340
CX, BASE_Y = W // 2, 276

BODY_PROFILES = {
    'sedan': {
        'half_w': 78 * 1.45,
        'height': 112 * 1.25,
        'half_len': 208 * 1.30,
        'rear_glass_top_z': -0.38,
        'rear_glass_bot_z': -0.78,
        'rear_glass_bot_y': 0.67,
        'trunk_top_y': 0.64,
        'trunk_back_z': -0.94,
        'roof_top_y': 0.94,
        'flank_top_y': 0.63,
        'flank_front_y': 0.52,
        'ground_y': 0.12,
        'taillight_style': 'wedge',
        'plate_y': (0.43, 0.53),
    },
    'suv': {
        'half_w': 70 * 1.50,
        'height': 136 * 1.15,
        'half_len': 192 * 1.28,
        'rear_glass_top_z': -0.76,
        'rear_glass_bot_z': -0.91,
        'rear_glass_bot_y': 0.66,
        'trunk_top_y': 0.65,
        'trunk_back_z': -0.95,
        'roof_top_y': 0.96,
        'flank_top_y': 0.65,
        'flank_front_y': 0.54,
        'ground_y': 0.16,
        'taillight_style': 'vertical',
        'plate_y': (0.46, 0.57),
    },
}


def make_projector(profile, steer):
    half_w = profile['half_w']
    height = profile['height']
    half_len = profile['half_len']
    yaw = steer * 0.148
    focal = 5.8
    cam_y = 1.12
    cos_y, sin_y = math.cos(yaw), math.sin(yaw)
    s_rear = focal / (focal - 1.0)
    cam_y_px = cam_y * height
    horizon_y = BASE_Y - cam_y_px * s_rear

    def proj(nx, ny, nz):
        x, y, z = nx * half_w, ny * height, nz * half_len
        wx = x * cos_y + z * sin_y
        wz = -x * sin_y + z * cos_y
        s = focal / ((wz / half_len) + focal)
        return (CX + wx * s, horizon_y - (y - cam_y_px) * s)

    return proj, horizon_y


def save_png_rgb(path, w, h, buf):
    def chunk(ctype, cdata):
        return (
            struct.pack('>I', len(cdata))
            + ctype
            + cdata
            + struct.pack('>I', zlib.crc32(ctype + cdata) & 0xFFFFFFFF)
        )

    raw = bytearray()
    stride = w * 3
    for y in range(h):
        raw.append(0)
        raw.extend(buf[y * stride:(y + 1) * stride])
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n')
        f.write(chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)))
        f.write(chunk(b'IDAT', zlib.compress(bytes(raw), 6)))
        f.write(chunk(b'IEND', b''))


def fill_poly(buf, pts, color):
    r, g, b = color
    ys = [pt[1] for pt in pts]
    y0, y1 = max(0, int(min(ys))), min(H - 1, int(max(ys)))
    n = len(pts)
    for y in range(y0, y1 + 1):
        sy = y + 0.5
        xs = []
        j = n - 1
        for i in range(n):
            xi, yi = pts[i]
            xj, yj = pts[j]
            if (yi <= sy < yj) or (yj <= sy < yi):
                xs.append(xi + (sy - yi) / (yj - yi) * (xj - xi))
            j = i
        xs.sort()
        for k in range(0, len(xs) - 1, 2):
            xa, xb = max(0, int(xs[k])), min(W - 1, int(xs[k + 1]))
            for x in range(xa, xb + 1):
                i = (y * W + x) * 3
                buf[i] = r
                buf[i + 1] = g
                buf[i + 2] = b


def draw_line(buf, p0, p1, color, thick=2):
    r, g, b = color
    steps = max(1, int(max(abs(p1[0] - p0[0]), abs(p1[1] - p0[1]))))
    for s in range(steps + 1):
        t = s / steps
        x = int(round(p0[0] + (p1[0] - p0[0]) * t))
        y = int(round(p0[1] + (p1[1] - p0[1]) * t))
        for dy in range(-thick // 2, thick // 2 + 1):
            for dx in range(-thick // 2, thick // 2 + 1):
                xx, yy = x + dx, y + dy
                if 0 <= xx < W and 0 <= yy < H:
                    i = (yy * W + xx) * 3
                    buf[i] = r
                    buf[i + 1] = g
                    buf[i + 2] = b


def render_guide(body_type, steer, out_path):
    prof = BODY_PROFILES[body_type]
    buf = bytearray([255, 0, 255] * (W * H))
    p, hy = make_projector(prof, steer)

    # Horizon level reference line
    draw_line(buf, (0, hy), (W - 1, hy), (210, 120, 255), 1)
    # Ground plane contact footprint
    fill_poly(buf, [p(-0.92, 0, -0.88), p(0.92, 0, -0.88), p(0.92, 0, 0.88), p(-0.92, 0, 0.88)], (150, 0, 150))

    # Wheels (rear-left, rear-right, front-right)
    for sx, sz in [(-0.82, -0.58), (0.86, -0.58), (0.86, 0.60)]:
        fill_poly(buf, [
            p(sx, 0.28, sz - 0.16),
            p(sx, 0.28, sz + 0.16),
            p(sx, 0.0, sz + 0.16),
            p(sx, 0.0, sz - 0.16),
        ], (25, 25, 32))

    gy = prof['ground_y']
    rg_tz = prof['rear_glass_top_z']
    rg_bz = prof['rear_glass_bot_z']
    rg_by = prof['rear_glass_bot_y']
    tk_y = prof['trunk_top_y']
    tk_z = prof['trunk_back_z']
    rf_y = prof['roof_top_y']

    # Right side flank
    fill_poly(buf, [
        p(0.94, gy, -0.92),
        p(0.94, gy, 0.88),
        p(0.94, prof['flank_front_y'], 0.88),
        p(0.94, prof['flank_top_y'], -0.68),
        p(0.94, tk_y, -0.92),
    ], (68, 56, 52) if body_type == 'suv' else (60, 66, 76))

    # Right side greenhouse
    fill_poly(buf, [
        p(0.92, tk_y, -0.74 if body_type == 'suv' else -0.64),
        p(0.73, rf_y - 0.02, rg_tz),
        p(0.73, rf_y - 0.02, 0.02),
        p(0.92, prof['flank_top_y'] - 0.03, 0.28),
    ], (28, 36, 52))

    # Thin roof sliver (level horizontal camera shows almost zero roof top)
    fill_poly(buf, [
        p(-0.64, rf_y, rg_tz),
        p(0.64, rf_y, rg_tz),
        p(0.64, rf_y, 0.02),
        p(-0.64, rf_y, 0.02),
    ], (115, 92, 82) if body_type == 'suv' else (105, 114, 128))

    # Rear glass
    fill_poly(buf, [
        p(-0.62, rf_y - 0.01, rg_tz),
        p(0.62, rf_y - 0.01, rg_tz),
        p(0.78 if body_type == 'suv' else 0.82, rg_by, rg_bz),
        p(-0.78 if body_type == 'suv' else -0.82, rg_by, rg_bz),
    ], (35, 45, 62))

    # Rear deck / tailgate shoulder
    fill_poly(buf, [
        p(-0.84, rg_by, rg_bz),
        p(0.84, rg_by, rg_bz),
        p(0.88, tk_y, tk_z),
        p(-0.88, tk_y, tk_z),
    ], (98, 76, 66) if body_type == 'suv' else (90, 98, 112))

    # Rear face & bumper
    fill_poly(buf, [
        p(-0.90, tk_y, tk_z),
        p(0.90, tk_y, tk_z),
        p(0.94, 0.38, -0.98),
        p(0.88, gy, -0.98),
        p(-0.88, gy, -0.98),
        p(-0.94, 0.38, -0.98),
    ], (82, 62, 54) if body_type == 'suv' else (72, 78, 88))

    # Blank white plate guide
    py0, py1 = prof['plate_y']
    fill_poly(buf, [p(-0.31, py1, -0.99), p(0.31, py1, -0.99), p(0.31, py0, -0.99), p(-0.31, py0, -0.99)], (245, 245, 245))

    # Taillight shape guide
    if prof['taillight_style'] == 'vertical':
        # Tall vertical D-pillar CR-V / SUV boomerang lights
        fill_poly(buf, [p(-0.70, 0.90, -0.80), p(-0.62, 0.90, -0.80), p(-0.78, 0.50, -0.96), p(-0.92, 0.50, -0.95)], (205, 30, 48))
        fill_poly(buf, [p(0.62, 0.90, -0.80), p(0.70, 0.90, -0.80), p(0.92, 0.50, -0.95), p(0.78, 0.50, -0.96)], (205, 30, 48))
    else:
        fill_poly(buf, [p(-0.92, 0.60, -0.95), p(-0.44, 0.58, -0.97), p(-0.54, 0.44, -0.98), p(-0.92, 0.47, -0.96)], (205, 30, 48))
        fill_poly(buf, [p(0.44, 0.58, -0.97), p(0.92, 0.60, -0.95), p(0.92, 0.47, -0.96), p(0.54, 0.44, -0.98)], (205, 30, 48))

    draw_line(buf, p(-0.94, gy, -0.98), p(0.94, gy, -0.98), (20, 20, 26), 2)
    save_png_rgb(out_path, W, H, buf)
    print(f'wrote {out_path} ({body_type}, steer={steer}, deg={math.degrees(steer * 0.148):.1f}, horizonY={hy:.1f})')


def main():
    parser = argparse.ArgumentParser(description='Generate 3D low-level chase-cam car pose guides.')
    parser.add_argument('--body-type', choices=sorted(BODY_PROFILES.keys()), default='sedan')
    parser.add_argument('--out-dir', required=True)
    args = parser.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    for steer in (1, 2, 3):
        render_guide(args.body_type, steer, os.path.join(args.out_dir, f'pose_s{steer}.png'))


if __name__ == '__main__':
    main()
