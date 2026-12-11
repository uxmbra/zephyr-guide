#!/usr/bin/env python3
"""Rebuilds the city map's tiles (dist/map/tiles/) from the postal map mod.

Only needed if the map itself changes, for example a newer version of the postal map mod. Pins and postals do not need it.

    python3 -m pip install Pillow numpy
    python3 scripts/map/make-map.py "path/to/OCRP Postal Code MAP.oiv"

The .oiv is a zip. Inside, content/rpf/update/update.rpf/minimap_<row>_<col>.ytd are six 3072 x 3072 textures (DXT5) that
make up the in-game map, two across and three down. They are decoded, laid on a 9216 x 9216 canvas of sea (with 2048 pixels
of sea to the west, so the islands off the coast fit), the coke islands off the edge of the textures are added from
scripts/map/islands/, and the canvas is cut into 256-pixel WebP tiles for zooms 0 to 5. Tiles that are only sea are skipped.

At the end it prints the TILES line for dist/map.js, which says which tiles exist. Paste it over the old one.
Pins in guide.json and dist/map/postals.json stay right as long as OFFSET and the canvas size stay the same.
"""
import base64, io, math, os, shutil, struct, sys, zipfile, zlib
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, '..', '..', 'dist')
SIZE, OFFSET, TILE, MAX_ZOOM = 9216, (2048, 0), 256, 5
SEA = (9, 24, 48)
# Where each island cutout sits on the canvas (its top-left corner), worked out from the old screenshots of each island.
ISLANDS = {'coke-island-1': (8073, 6214), 'coke-island-3': (7594, 258), 'coke-island-4': (373, 3605)}


def segment_size(flags):
    parts = [((flags >> 27) & 1) << 0, ((flags >> 26) & 1) << 1, ((flags >> 25) & 1) << 2, ((flags >> 24) & 1) << 3,
             ((flags >> 17) & 0x7F) << 4, ((flags >> 11) & 0x3F) << 5, ((flags >> 7) & 0xF) << 6, ((flags >> 5) & 3) << 7,
             ((flags >> 4) & 1) << 8]
    return (0x200 << (flags & 0xF)) * sum(parts)


def read_ytd(data):
    """The first texture in a GTA V texture dictionary (.ytd, RSC7), as an RGBA image."""
    magic, _, system_flags, graphics_flags = struct.unpack_from('<4sIII', data, 0)
    if magic != b'RSC7':
        raise ValueError('not a texture dictionary')
    body = zlib.decompress(data[16:], -15)
    system, graphics = body[:segment_size(system_flags)], body[segment_size(system_flags):]
    pointer = lambda p: (system if p >> 28 == 5 else graphics, p & 0x0FFFFFFF)
    _, texture_list = pointer(struct.unpack_from('<Q', system, 0x30)[0])
    _, texture = pointer(struct.unpack_from('<Q', system, texture_list)[0])
    width, height, _, _, fmt = struct.unpack_from('<HHHHI', system, texture + 0x50)
    buffer, start = pointer(struct.unpack_from('<Q', system, texture + 0x70)[0])
    if struct.pack('<I', fmt) != b'DXT5':
        raise ValueError('expected a DXT5 texture')
    return Image.frombytes('RGBA', (width, height), buffer[start:start + width * height], 'bcn', 3)


def main(oiv):
    canvas = Image.new('RGBA', (SIZE, SIZE), SEA + (255,))
    with zipfile.ZipFile(oiv) as package:
        for row in range(3):
            for col in range(2):
                name = f'content/rpf/update/update.rpf/minimap_{row}_{col}.ytd'
                texture = read_ytd(package.read(name))
                canvas.alpha_composite(texture, (OFFSET[0] + col * texture.width, OFFSET[1] + row * texture.height))
                print('read', name)
    for name, at in ISLANDS.items():
        canvas.alpha_composite(Image.open(os.path.join(HERE, 'islands', name + '.webp')).convert('RGBA'), at)
    canvas = canvas.convert('RGB')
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
