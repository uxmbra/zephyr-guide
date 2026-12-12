#!/usr/bin/env python3
"""Makes dist/city-outline.webp, the outline of the city that the home page shows, from the map's own tiles.

Run it after rebuilding the map (make-map.py), so the home page picture matches:

    python3 -m pip install Pillow numpy
    python3 scripts/map/make-island.py

The picture only holds shape: how solid each spot is. The coastline is drawn solid, roads and buildings half solid and the
rest of the land faint, with the sea left out. The home page paints it in the theme's colours, so it suits every theme.
It covers BOX below, in map pixels; ISLAND in dist/app/home.js must name the same box so the dots land on their places.
"""
import os
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, '..', '..', 'dist')
ZOOM, TILE, MAP_SIZE = 3, 256, 10240
BOX = (2400, 400, 9100, 10100)  # left, top, right, bottom
WIDTH = 560

def main():
    count = 10  # tiles across at zoom 3: 10240 / 4 / 256
    scale = count * TILE / MAP_SIZE
    sea = (100, 150, 190)
    canvas = Image.new('RGB', (count * TILE, count * TILE), sea)
    for x in range(count):
        for y in range(count):
            path = os.path.join(DIST, 'map', 'tiles', str(ZOOM), str(x), f'{y}.webp')
            if os.path.exists(path):
                canvas.paste(Image.open(path).convert('RGB'), (x * TILE, y * TILE))
    crop = canvas.crop(tuple(round(v * scale) for v in BOX))
    pixels = np.asarray(crop).astype(float)
    r, g, b = pixels[..., 0], pixels[..., 1], pixels[..., 2]
    land = ~((b > r + 25) & (b >= g - 5))
    land_image = Image.fromarray((land * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5))
    land_alpha = np.asarray(land_image).astype(float) / 255
    brightest, dullest = pixels.max(-1), pixels.min(-1)
    saturation = (brightest - dullest) / np.maximum(brightest, 1)
    roads = np.clip((pixels.mean(-1) - 170) / 60, 0, 1) * np.clip((0.25 - saturation) / 0.15, 0, 1) * land
    coast = np.asarray(land_image.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(5))).astype(float) / 255 * land_alpha
    alpha = np.clip(0.22 * land_alpha + 0.55 * roads + 0.9 * coast, 0, 1)
    height = round(WIDTH * (BOX[3] - BOX[1]) / (BOX[2] - BOX[0]))
    shape = Image.fromarray((alpha * 255).astype('uint8')).resize((WIDTH, height), Image.LANCZOS)
    out = Image.new('RGBA', (WIDTH, height), (255, 255, 255, 255))
    out.putalpha(shape)
    target = os.path.join(DIST, 'city-outline.webp')
    out.save(target, quality=70, alpha_quality=70, method=6)
    print(f'Wrote {os.path.relpath(target)} ({WIDTH} x {height}, {os.path.getsize(target) // 1024} KB)')

if __name__ == '__main__':
    main()
