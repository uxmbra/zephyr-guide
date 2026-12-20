#!/usr/bin/env python3
"""Give a material, recipe or substance guide its in-game inventory icon.

    python3 scripts/add-icon.py "Gold Ingot.png" gold-ingot
    python3 scripts/add-icon.py 5.56.png ammo-556x45 ammo-cayo-556x45     # one picture for several recipes
    python3 scripts/add-icon.py "Coke Bag.png" cocaine                    # a substance guide

The picture is trimmed to the item, centred on a clear square, saved as dist/icons/items/<first ID>.webp,
and every ID named gets  "icon": "icons/items/<first ID>.webp"  in its data file. Running it again for the
same ID replaces the picture. IDs are the ones the guide's addresses use: a material (#materials/steel),
a recipe (#weapons/weapon-ap-pistol) or a substance guide (cocaine, weed, meth, lsd).

You rarely need an icon on a recipe: a recipe already shows the icon of the material it makes (smelting)
or of the blueprint it uses (weapons, attachments, melee, blackmarket). Ammo has neither, so give it one.
Needs Pillow:  python3 -m pip install Pillow
"""
import json
import re
import sys
from pathlib import Path
from PIL import Image

SIZE, MARGIN = 96, 4
dist = Path(__file__).resolve().parent.parent / "dist"
data = dist / "data"


def save_picture(source, name):
    with Image.open(source) as picture:
        picture = picture.convert("RGBA")
        box = picture.getchannel("A").getbbox()
        if box:
            picture = picture.crop(box)
        inner = SIZE - 2 * MARGIN
        scale = min(inner / picture.width, inner / picture.height)
        picture = picture.resize((max(1, round(picture.width * scale)), max(1, round(picture.height * scale))), Image.LANCZOS)
        square = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        square.paste(picture, ((SIZE - picture.width) // 2, (SIZE - picture.height) // 2), picture)
        target = dist / "icons" / "items" / (name + ".webp")
        target.parent.mkdir(parents=True, exist_ok=True)
        square.save(target, "WEBP", quality=88, method=6)


def set_icon(text, pattern, icon):
    """Add or replace "icon" in the object whose opening lines match pattern. The rest of the file is left as written."""
    match = re.search(pattern, text)
    if not match:
        return None
    depth, end = 0, match.start() + match.group(0).rindex("{")
    for end in range(end, len(text)):
        if text[end] == "{":
            depth += 1
        elif text[end] == "}":
            depth -= 1
            if depth == 0:
                break
    body = text[match.end():end]
    existing = re.search(r'"icon":\s*"[^"]*"', body)
    if existing:
        body = body[:existing.start()] + '"icon": ' + json.dumps(icon) + body[existing.end():]
        return text[:match.end()] + body + text[end:]
    indent, eol = match.group("indent"), "\r\n" if "\r\n" in text else "\n"
    return text[:match.end()] + eol + indent + '"icon": ' + json.dumps(icon) + "," + body + text[end:]


def main(args):
    if len(args) < 2:
        sys.exit(__doc__)
    source, ids = Path(args[0]), args[1:]
    if not source.is_file():
        sys.exit(f"No picture at {source}")
    bad = [i for i in ids if not re.fullmatch(r"[a-z0-9-]+", i)]
    if bad:
        sys.exit("IDs are lowercase letters, numbers and dashes: " + ", ".join(bad))
    icon = "icons/items/" + ids[0] + ".webp"
    files = [data / "guide.json"] + [data / c["file"] for c in json.loads((data / "guide.json").read_text(encoding="utf-8"))["categories"]]
    # newline="" keeps each file's own line endings (some are CRLF).
    read = lambda f: f.open(encoding="utf-8", newline="").read()
    texts = {f: read(f) for f in files}
    for item_id in ids:
        done = False
        for f, text in texts.items():
            # A material or recipe: {"id": "steel", ...}. A substance guide: "cocaine": { inside substanceGuides.
            patterns = [r'\{\s*?\r?\n(?P<indent>[ \t]*)"id":\s*"' + item_id + r'",']
            if f.name == "guide.json":
                patterns.append(r'"substanceGuides":\s*\{[^\0]*?\n(?P<indent0>[ \t]*)"' + item_id + r'":\s*\{(?=\s*\n(?P<indent>[ \t]*)")')
            for pattern in patterns:
                changed = set_icon(text, pattern, icon)
                if changed is not None:
                    json.loads(changed)  # still valid JSON
                    texts[f], done = changed, True
                    break
            if done:
                break
        if not done:
            sys.exit(f"No material, recipe or substance guide has the ID {item_id}. Nothing was changed.")
    save_picture(source, ids[0])
    for f, text in texts.items():
        if text != read(f):
            with f.open("w", encoding="utf-8", newline="") as out:
                out.write(text)
    print(f"Saved dist/{icon} for " + ", ".join(ids))


if __name__ == "__main__":
    main(sys.argv[1:])
