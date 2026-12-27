"""Traces the Utah skyline from real elevation data.

The shape is Castle Valley near Moab, Utah, from the USGS 3D Elevation Program (public domain). It is seen from one spot on
the valley floor: every rock keeps its real direction and outline from there, but is pulled closer and made taller.

  python tools/mountains/bake.py <folder for the downloads>

Needs numpy, scipy and Pillow. Writes game/public/assets/mountains/utah.bin (the shape) and utah.webp (its fine relief).
"""
import struct
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

OUT = Path(__file__).resolve().parents[2] / 'game/public/assets/mountains'
WEST, NORTH, CELL = 632000, 4290000, 10  # UTM zone 12N, meters
TILES = {(0, 0): '632000,4277000,647000,4290000', (0, 1): '647000,4277000,662000,4290000',
         (1, 0): '632000,4264000,647000,4277000', (1, 1): '647000,4264000,662000,4277000'}
URL = ('https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox={}&bboxSR=26912'
       '&imageSR=26912&size=1500,1300&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image')
STAND = (640500, 4276500)      # where the viewer stands in Utah
FACING = 72                    # the real compass bearing that lands on the game's north
HALF = np.radians(82)          # the skyline reaches this far to either side of north
NEAR, FAR = 1150.0, 5900.0     # game meters from the middle of the map
TALLER = 1.75
FLOOR = 34.0                   # game height of the valley floor
N = 1024                       # the shape's grid is N + 1 on a side
ERROR = 0.0021                 # how far off (radians, as seen from the map) a triangle may be


def load(folder: Path) -> np.ndarray:
    rows = []
    for j in (0, 1):
        row = []
        for i in (0, 1):
            f = folder / f"cv_{'ns'[j]}{'we'[i]}.tif"
            if not f.exists():
                urllib.request.urlretrieve(URL.format(TILES[j, i]), f)
            row.append(np.array(Image.open(f), dtype=np.float32))
        rows.append(np.hstack(row))
    return np.vstack(rows)


smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def shape(dem: np.ndarray, na: int, nr: int):
    """Game heights and real elevations on a grid of directions (columns) by distances (rows)."""
    az = np.linspace(-HALF, HALF, na)[None, :]
    r = (NEAR * (FAR / NEAR) ** np.linspace(0, 1, nr))[:, None]
    real = 1500 * (r / 1100) ** 1.5
    bearing = az + np.radians(FACING)
    e, n = STAND[0] + np.sin(bearing) * real, STAND[1] + np.cos(bearing) * real
    col, row = (e - WEST) / CELL - 0.5, (NORTH - n) / CELL - 0.5
    h = map_coordinates(dem, [row, col], order=1, mode='nearest')
    ground = dem[int((NORTH - STAND[1]) / CELL), int((STAND[0] - WEST) / CELL)]
    inside = np.minimum.reduce([col, row, dem.shape[1] - col, dem.shape[0] - row])
    y = FLOOR + np.maximum(h - ground, -25) * TALLER * r / real
    keep = smooth(0, 150, inside) * smooth(1.0, 0.86, np.abs(az) / HALF)  # sink past the data and at both ends
    y = -60 + (y + 60) * keep * smooth(NEAR, NEAR * 1.16, r)
    return y, h, az, r


def triangles(y: np.ndarray, weight: np.ndarray, limit: float):
    """Right-triangle mesh with no gaps, split only where a flat triangle would be off by more than `limit` / `weight`."""
    err = np.zeros_like(y)
    h = 1
    while h <= N // 2:
        k = h // 2
        for rows, cols in ((slice(0, None, 2 * h), slice(h, None, 2 * h)), (slice(h, None, 2 * h), slice(0, None, 2 * h))):
            J, I = np.meshgrid(np.arange(N + 1)[rows], np.arange(N + 1)[cols], indexing='ij')
            mid = (y[J, I - h] + y[J, I + h]) / 2 if rows.start == 0 else (y[J - h, I] + y[J + h, I]) / 2
            m = np.abs(y[J, I] - mid) * weight[J, I]
            if k:
                for dj, di in ((-k, -k), (-k, k), (k, -k), (k, k)):
                    jj, ii = J + dj, I + di
                    ok = (jj >= 0) & (ii >= 0) & (jj <= N) & (ii <= N)
                    m = np.maximum(m, np.where(ok, err[jj.clip(0, N), ii.clip(0, N)], 0))
            err[J, I] = m
        J, I = np.meshgrid(np.arange(h, N, 2 * h), np.arange(h, N, 2 * h), indexing='ij')
        down = ((J // (2 * h)) + (I // (2 * h))) % 2 == 0  # which way this square's long side runs
        mid = np.where(down, y[J - h, I - h] + y[J + h, I + h], y[J - h, I + h] + y[J + h, I - h]) / 2
        m = np.abs(y[J, I] - mid) * weight[J, I]
        for dj, di in ((-h, 0), (h, 0), (0, -h), (0, h)):
            m = np.maximum(m, err[J + dj, I + di])
        err[J, I] = m
        h *= 2
    out, stack = [], [((0, 0), (N, N), (0, N)), ((N, N), (0, 0), (N, 0))]
    while stack:
        a, b, c = stack.pop()
        m = ((a[0] + b[0]) // 2, (a[1] + b[1]) // 2)
        if abs(a[0] - c[0]) + abs(a[1] - c[1]) > 1 and err[m] > limit:
            stack += [(c, a, m), (b, c, m)]
        else:
            out.append((a, b, c))
    return np.array(out)


def main():
    dem = load(Path(sys.argv[1]))
    y, h, az, r = shape(dem, N + 1, N + 1)
    # what nobody on the map can see (the backs of the mesas) needs next to no triangles
    angle = np.degrees(np.arctan2(y - 40, r))
    front = np.maximum.accumulate(np.vstack([np.full((1, N + 1), -90), angle[:-1]]), axis=0)
    seen = smooth(-3.0, -0.6, angle - front)
    tri = triangles(y, (0.04 + 0.96 * gaussian_filter(seen, 2)) / r, ERROR)
    tri = tri[(y[tri[:, :, 0], tri[:, :, 1]] > -55).any(axis=1)]
    flat = tri[:, :, 0] * (N + 1) + tri[:, :, 1]
    used, index = np.unique(flat, return_inverse=True)
    index = index.reshape(-1, 3)
    j, i = used // (N + 1), used % (N + 1)
    lo, hi = float(y.min()), float(y.max())
    assert len(used) < 65536
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / 'utah.bin', 'wb') as f:
        f.write(struct.pack('<4I8f', len(used), len(index), N, 0, HALF, NEAR, FAR, lo, hi, float(dem.min()), float(dem.max()), 0))
        q = lambda v, a, b: np.round((v - a) / (b - a) * 65535).astype('<u2')
        f.write(np.stack([i, j, q(y[j, i], lo, hi), q(h[j, i], float(dem.min()), float(dem.max()))], 1).astype('<u2').tobytes())
        f.write(index[:, ::-1].astype('<u2').tobytes())

    # the fine relief: which way each patch of rock faces (red, green), and how tucked away it is (blue)
    y, h, az, r = shape(dem, 2048, 1024)
    x, z = np.sin(az) * r, -np.cos(az) * r
    d = lambda v, ax: np.gradient(v, axis=ax)
    A = np.stack([d(x, 1), d(y, 1), d(z, 1)]), np.stack([d(x, 0), d(y, 0), d(z, 0)])
    n = np.cross(A[1], A[0], axis=0) * -1
    n *= np.sign(n[1])
    n /= np.linalg.norm(n, axis=0)
    hollow = sum((gaussian_filter(y, s) - y) / (s * 3.5) for s in (3, 8, 20)) / 3
    rgb = np.stack([n[0] * 0.5 + 0.5, n[2] * 0.5 + 0.5, np.clip(0.5 - hollow * 0.95, 0, 1)], -1)
    Image.fromarray(np.round(rgb * 255).astype('uint8')).save(OUT / 'utah.webp', quality=88, method=6)
    print(len(used), 'points', len(index), 'triangles, heights', round(lo), 'to', round(hi))


main()
