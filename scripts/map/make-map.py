#!/usr/bin/env python3
"""Rebuilds the city map's tiles (dist/map/tiles/) and postal list (dist/map/postals.json) from Corey's postal map.

Only needed if the map itself changes, for example a newer version of the postal map. Pins in guide.json do not need it.

    python3 -m pip install Pillow numpy
    python3 scripts/map/make-map.py "path/to/Corey-PostalMap"

Give it the Corey-PostalMap folder, unpacked from Corey-PostalMap.rar. It uses three things in that folder:

  PNG/tile_row<row>_col<col>.png   six 3072 x 3072 pictures of the in-game map, two across and three down, with the postals
                                   and street names drawn on. Together they cover x -4140 to 4860, y 8400 to -5100 in game
                                   coordinates.
  Corey_Postal_Map/stream/*.gfx    the in-game map of Cayo Perico. Its pictures (the sea around the island, then the island
                                   with its postals) are read out of the file.
  corey-postals.json               every postal and where it is in game coordinates.

The pictures are laid on a MAP_SIZE x MAP_SIZE canvas of sea, at the same scale, with Cayo Perico in its real place south
east of the city. The coke islands, which are not on the in-game map, are added from scripts/map/islands/. The canvas is cut
into 256-pixel WebP tiles for zooms 0 to 5, leaving out tiles that are only sea.

At the end it prints the TILES line for dist/map.js, which says which tiles exist. Paste it over the old one, and change
CACHE in dist/sw.js so phones that saved the old tiles fetch the new ones.
Pins in guide.json stay right as long as SIZE, OFFSET and the game-coordinate numbers below stay the same.
"""
import base64, glob, json, math, os, shutil, struct, sys, zlib
from PIL import Image, ImageChops, ImageFilter

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, '..', '..', 'dist')
SIZE, TILE, MAX_ZOOM = 10240, 256, 5
# Where the top-left corner of the city pictures sits on the canvas. The room around them is for the coke islands and Cayo.
OFFSET = (2304, 128)
SEA = (113, 160, 193)
# The city pictures: 6144 pixels for 9000 game units, starting from game x -4140 (left) and y 8400 (top).
SCALE, LEFT, TOP = 6144 / 9000, -4140, 8400
# Cayo's island picture in game units: picture x = CAYO_X[0] * game x + CAYO_X[1], picture y = CAYO_Y[0] * game y + CAYO_Y[1].
# Worked out by lining its postal labels up with corey-postals.json.
CAYO_X, CAYO_Y = (1.00370, -3837.08), (-1.00150, -4265.41)
# Where the sea picture's top-left corner is, counted from the island picture's top-left corner (from the .gfx shapes).
CAYO_SEA_AT = (-112.65, -109.1)
# Where each island cutout sits on the canvas (its top-left corner), worked out from the old screenshots of each island.
ISLANDS = {'coke-island-1': (8329, 6342), 'coke-island-3': (7850, 386), 'coke-island-4': (629, 3733)}


def to_canvas(x, y):
    """A spot in game coordinates as [x, y] on the canvas, the same numbers a pin uses."""
    return [round((x - LEFT) * SCALE + OFFSET[0]), round((TOP - y) * SCALE + OFFSET[1])]


def gfx_pictures(data):
    """Every picture stored in a Scaleform .gfx file (DefineBitsLossless2 tags), in the order they appear."""
    if data[:3] not in (b'GFX', b'FWS'):
        raise ValueError('not a .gfx file')
    bits = data[8] >> 3
    pos = 8 + (5 + 4 * bits + 7) // 8 + 4
    pictures = []
    while pos < len(data):
        head = struct.unpack_from('<H', data, pos)[0]
        pos += 2
        code, length = head >> 6, head & 0x3F
        if length == 0x3F:
            length = struct.unpack_from('<I', data, pos)[0]
            pos += 4
        if code == 36:
            _, fmt, width, height = struct.unpack_from('<HBHH', data, pos)
            if fmt == 5:
                raw = zlib.decompress(data[pos + 7:pos + length])
                picture = Image.frombuffer('RGBa', (width, height), raw, 'raw', 'aRGB', 0, 1)
                pictures.append(picture.convert('RGBA'))
        if code == 0:
            break
        pos += length
    return pictures


def soften(picture, radius):
    """The picture with its hard outer edge faded out over about radius pixels, so it blends into the sea."""
    alpha = picture.getchannel('A').point(lambda a: 255 if a > 127 else 0)
    small = alpha.resize((alpha.width // 4, alpha.height // 4), Image.BILINEAR).filter(ImageFilter.GaussianBlur(radius / 4))
    fade = small.resize(alpha.size, Image.BILINEAR).point(lambda a: max(0, min(255, (a - 128) * 2)))
    picture = picture.copy()
    picture.putalpha(ImageChops.multiply(alpha, fade))
    return picture


def cayo(folder):
    """Cayo Perico's sea and island pictures, scaled to the canvas, with where each goes."""
    gfx = glob.glob(os.path.join(folder, 'Corey_Postal_Map', 'stream', '*.gfx'))
    if len(gfx) != 1:
        raise ValueError('expected one .gfx file in Corey_Postal_Map/stream')
    pictures = gfx_pictures(open(gfx[0], 'rb').read())
    sea, island = pictures[0], pictures[-1]
    sx, sy = SCALE / CAYO_X[0], SCALE / -CAYO_Y[0]
    left = (-CAYO_X[1] / CAYO_X[0] - LEFT) * SCALE + OFFSET[0]
    top = (TOP + CAYO_Y[1] / CAYO_Y[0]) * SCALE + OFFSET[1]
    placed = []
    for picture, (dx, dy) in ((sea, CAYO_SEA_AT), (island, (0, 0))):
        size = (round(picture.width * sx), round(picture.height * sy))
        placed.append((picture.resize(size, Image.LANCZOS), (round(left + dx * sx), round(top + dy * sy))))
    placed[0] = (soften(placed[0][0], 60), placed[0][1])
    return placed


def main(folder):
    canvas = Image.new('RGBA', (SIZE, SIZE), SEA + (255,))
    city = Image.new('RGBA', (6144, 9216))
    for row in range(3):
        for col in range(2):
            city.paste(Image.open(os.path.join(folder, 'PNG', f'tile_row{row + 1}_col{col + 1}.png')).convert('RGBA'),
                       (col * 3072, row * 3072))
    canvas.alpha_composite(soften(city, 120), OFFSET)
    for picture, at in cayo(folder):
        canvas.alpha_composite(picture, at)
    for name, at in ISLANDS.items():
        canvas.alpha_composite(Image.open(os.path.join(HERE, 'islands', name + '.webp')).convert('RGBA'), at)
    canvas = canvas.convert('RGB')
    print('canvas made')

    postals = json.load(open(os.path.join(folder, 'corey-postals.json')))
    lines = [f'"{p["code"]}":{json.dumps(to_canvas(p["x"], p["y"]), separators=(",", ":"))}'
             for p in sorted(postals, key=lambda p: int(p['code']))]
    with open(os.path.join(DIST, 'map', 'postals.json'), 'w') as out:
        out.write('{\n' + ',\n'.join(lines) + '\n}\n')
    print(len(lines), 'postals written')

    out = os.path.join(DIST, 'map', 'tiles')
    shutil.rmtree(out, ignore_errors=True)
    tiles = {}
    for zoom in range(MAX_ZOOM, -1, -1):
        scale = 2 ** (MAX_ZOOM - zoom)
        level = canvas if scale == 1 else canvas.resize((SIZE // scale, SIZE // scale), Image.LANCZOS)
        cols = math.ceil(level.width / TILE)
        bits = bytearray((cols * cols + 7) // 8)
        for y in range(cols):
            for x in range(cols):
                tile = Image.new('RGB', (TILE, TILE), SEA)
                tile.paste(level.crop((x * TILE, y * TILE, min(level.width, (x + 1) * TILE), min(level.height, (y + 1) * TILE))))
                low, high = zip(*tile.getextrema())
                if all(abs(l - s) <= 3 and abs(h - s) <= 3 for l, h, s in zip(low, high, SEA)):
                    continue
                os.makedirs(os.path.join(out, str(zoom), str(x)), exist_ok=True)
                tile.save(os.path.join(out, str(zoom), str(x), f'{y}.webp'), 'WEBP', quality=82, method=6)
                index = y * cols + x
                bits[index >> 3] |= 1 << (index & 7)
        tiles[zoom] = (cols, base64.b64encode(bytes(bits)).decode())
        print('zoom', zoom, 'done')
    Image.new('RGB', (TILE, TILE), SEA).save(os.path.join(DIST, 'map', 'sea.webp'), 'WEBP', quality=90)
    print('\nPaste this over the TILES line in dist/map.js:\n')
    print('const TILES={' + ','.join(f"{z}:{{cols:{c},bits:'{b}'}}" for z, (c, b) in sorted(tiles.items())) + '};')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
