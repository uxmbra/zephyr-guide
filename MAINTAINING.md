# Maintaining the Zephyr guide

A static guide site. Everything the public sees is in `dist/`: HTML, CSS and JS for the interface, JSON in `dist/data/` for the content and screenshots in `dist/images/`.

## Updating the live site

1. Change the JSON in `dist/data/`, add screenshots to `dist/images/`, or edit the interface files in `dist/`. (To edit data in the browser, open the guide with `?edit` on the end of the address, use **Manage guide data**, and export the file into `dist/data/`.)
2. Open a pull request against `main`. Merging it publishes the change.

The live site at https://uxmbra.github.io/zephyr-guide/ updates about a minute after a merge to `main`. GitHub runs the tests first; if they fail, the live site stays as it was and the failure shows on the repository's Actions tab.

### If something goes wrong

- **Tests failed:** read the first failing test's message, fix the file it names, and push again. Nothing was published.
- **The site didn't change:** open the Actions tab and check the latest "Publish guide" run, then hard-refresh the site with Ctrl+F5.
- **Changed a CSS or JS file:** raise the `?v=` number everywhere that file is named (for example `theme.css?v=2` to `theme.css?v=3`) so visitors' browsers fetch the new file instead of a cached copy. `core.js` and `business.js` are named in `dist/index.html` and in the `import` lines of the scripts that use them; the tests fail if the numbers disagree.
- **Checking new data on the live site:** refresh the page. Data files are re-checked on every visit, so no version number is needed for them. The **Reload data** button only shows in `?edit` mode.

## What's new (the changelog)

The **What's new** button on the site lists changes from `dist/data/changelog.json`, newest first. Visitors see a badge with the number of entries they have not opened yet, so every change to the guide should get an entry:

- From a terminal: `node scripts/add-change.mjs "Add the Cayo 12 Gauge recipe" "Costs 40 casings"` (the title first, then one argument per note).
- Or edit the file by hand. Each entry has a unique `id`, a `date` written `YYYY-MM-DD`, a `title` players will read, and optional `notes`. Keep the list newest first; the tests check all of this.

Write entries for players, not for the code: say what they can now do or find, and where.

## The city map

Locations and guide spots are shown on a live map of the city (`dist/map.js`), not a screenshot. The map is Corey's in-game postal map of the city and Cayo Perico, cut into small tiles in `dist/map/tiles/`; a visitor only downloads the tiles on screen, and nothing about the map loads until one scrolls into view. It uses Leaflet (`dist/map/leaflet-1.9.4.js`, with its licence beside it).

**Placing a pin.** A location gets `"pin": [x, y]` instead of a `mapImage`; a picture in a guide's `images` list gets `"pin": [x, y]` instead of a `src`:

    {"id": "smelter-174", "name": "Smelter", "postcode": "174", "pin": [5872, 7230], "mapAlt": "Map showing the smelter at postcode 174", "notes": "…"}
    {"pin": [6636, 2062], "title": "Seeds map", "detail": "Postal 3031", "alt": "Map showing the seed spot at postal 3031"}

The numbers are pixels on the full-size map (10240 across, 10240 down, x to the right and y down). You never need to work them out: in **Manage guide data**, **Photos** has a **Pick on map** button, or open the City map with `?edit` on the address (`…/zephyr-guide/?edit#map`) and click the spot to read its pin. Keep `mapAlt` (or `alt`): screen readers read it out in place of the map.

A place that is somehow off the map can keep a screenshot in `mapImage` instead of a pin. Every pinned place also appears on the **City map** page, with its own address such as `#map/smelter-174`; a guide's spots are named after the guide and the picture's title, such as `#map/weed-seeds`.

**Rob zones.** Areas shaded red on every map are listed in `mapZones` in guide.json: an `id`, a `title`, a `detail` shown when the area is clicked, and `points`, the corners of the area as pins in order around its edge. To change one, open the City map with `?edit`, click around the new edge, and copy each pin into `points`.

**The postal finder.** `dist/map/postals.json` lists where each postal is on the map, one per line: `"216":[5439,6479]`. It is made from the postal map's own list of postals and their in-game spots, so it covers every postal, Cayo's included. If a postal is ever missing, open the City map with `?edit`, click the spot, and add a line with that number and the pin it shows. The tests check that every postal the guide uses is in the list.

**Rebuilding the map.** Only needed if the map itself changes, such as a newer version of the postal map: unpack `Corey-PostalMap.rar` and run `python3 scripts/map/make-map.py "path/to/Corey-PostalMap"`. It remakes the tiles and `dist/map/postals.json`, and prints a line to paste into `dist/map.js` (see the top of the script). Pins stay where they are. Visitors' devices keep map tiles they have seen for good, so also change the `CACHE` name in `dist/sw.js` to have them fetch the new ones. The map comes from Corey's postal map: Virus City's atlas map edited to use OCRP postals, with Cayo Perico postals from LUX CAD. The coke islands are not on the in-game map, so they are added from `scripts/map/islands/`.

## Images

Save screenshots as WebP, around 1600 px wide and under 1.5 MB. The tests refuse anything larger, and flag an image that no location, bench or guide points at. Reference images from the JSON as `images/<name>.webp`.

Every photo also needs a small copy in `dist/images/thumbs/`, which is what pages show until a photo is enlarged. After adding or removing photos, run:

    python3 scripts/make-thumbs.py

It adds the thumbnails that are missing and removes ones whose photo is gone (it needs Pillow: `python3 -m pip install Pillow`). Add `--all` to remake every thumbnail, which is only needed after replacing a photo under the same filename. The tests fail, and name this command, if a thumbnail is missing. The JSON still points at the full photo; the guide works out the thumbnail's address itself.

## Guide steps

In a guide's `steps` text, each line is one numbered step. A line that ends in a colon, such as `Growing the weed:`, becomes a small heading instead, and the numbering starts again under it. Use this to split a long guide into stages.

Visitors can tick steps off, and their ticks are saved on their own device against the wording of each step. Rewording a step clears its tick for everyone, which is usually what you want when the step has changed.

## Links to pages

Every page has its own address, so links can point straight at a recipe, tier, guide or location:

- `#home`, or no address at all — the home page
- `#smelting/smelting-brass` — a recipe (the section, then the recipe ID)
- `#weapons/tier-2` or `#ammo/cayo` — a weapon tier or ammo method
- `#substances/cocaine`, `#gathering/scrap-yard`, `#heist-guides/<guide-id>` — a written guide
- `#locations/smelter-174` — one entry on the Locations page
- `#map`, `#map/smelter-174` or `#map/postal-216` — the City map, on a place or ringing a postal
- `#materials/steel` — one material on the Materials page (the item ID)
- `#plan` — the visitor's own crafting plan
- `#plan/ammo-9mm.600_weapon-vector.1` — a shared plan: each recipe ID, a dot and the amount, joined by underscores. **Copy plan link** writes these.

An unknown ID falls back to the section it names, and an unknown section falls back to the home page.

An address that is not part of the site at all (say `…/zephyr-guide/smelting`, without the `#`) gets `dist/404.html` from GitHub Pages, which sends the visitor on to the guide with the last word as the section. It holds the guide's full address, so if the site ever moves to another address, change it there and in the `og:url` line of `index.html` together (the tests check they match).

## Home page

The home page is built from the data, so its figures, section cards and latest changes keep themselves current. The one thing it needs from you: when you add a **new category** to `guide.json`, add a line about it to `SECTION_NOTES` in `dist/core.js`, which is the sentence shown on its card. The tests fail, and say so, if a category has no line. To move a card between the Crafting, Guides and Reference groups, edit `HOME_GROUPS` just below it; a category that no group names is shown under Crafting.

## Hiding a section

A section can be taken off the site without deleting it: add `"hidden": true` to its entry in `categories` in `dist/data/guide.json`. It disappears from the menu, the home page, search and the recipe editor, and an address for it (such as `#generic`) opens the home page instead. Its data file stays where it is and still loads, so nothing is lost.

**Generic items** and **Heist guides** are hidden this way for now. To bring one back, delete its `"hidden": true` line (and add a What's new entry). Hiding Heist guides also hides the "Used in heist guides" box on heist item pages and the Heist guides tab in **Manage guide data**; the Heist items recipes are a separate section and stay visible.

## Loading speed

The first lines of `dist/index.html` ask for `guide.json` and each category file while the stylesheets and scripts are still downloading, and `app.js` picks the answers up from `window.guideData`. Nothing needs doing when data changes. If you ever rename the `data/` folder or change how files are fetched in `load()` in `app.js`, change that small script to match.

When rewriting the address in `app.js`, always pass `history.state` to `history.replaceState` rather than `null`: the state names the visitor's stop in the tab's history, which is how Back, Forward and refresh return to the same spot on the page.

## Offline copy

`dist/sw.js` saves the guide on a visitor's device after their first visit, so it opens with no connection. It needs no upkeep: it reads the list of files to save from `index.html` and `guide.json`, always fetches the page and the data fresh when there is a connection, and treats any file named with a `?v=` number as unchanging (one more reason to raise that number when a CSS or JS file changes). If saved copies ever need to be thrown away for everyone, change the `CACHE` name at the top of the file.

## Materials page

The **Materials** page is built from the recipes, so it needs no upkeep: every item in `guide.json` appears with the recipes that use it. A material shows a "how to get it" link when a recipe names it as its `outputItemId` (the smelting recipes do).

The same `outputItemId` is what lets a crafting plan be broken down to raw materials: any material that a recipe produces is replaced by that recipe's ingredients. A new smelting recipe joins in as soon as it has an `outputItemId`.

Links on a material page (and in the crafting plan, and a smelting recipe's "Where it goes" list) open the recipe's page scrolled to the recipe, which glows for a moment. Recipes in a hidden section are left off material pages, since their pages can't be opened. The tests open every one of these links and fail if any lands anywhere other than its recipe.

A raw material can also point to the Gathering guides that say where to find it. Add a `gathering` list to the item in `guide.json`, naming guides by ID (`hobo-camps`, `bin-diving`, `metal-detecting`, `scrap-yard`, `recycling-centre`):

    {"id":"metal-scrap","name":"Metal Scrap","gathering":["scrap-yard"]}

Its page then shows a "Gathering: Scrap Yard" link under "How to get it". Without the list, the page says the item is gathered, bought or found in the city.

## Player prices

The **Prices** page lists what players pay each other. It has a **Clean** and a **Dirty** tab (`#prices/clean`, `#prices/dirty`), and each tab groups its prices under Materials, Guns, Ammo, BP's and Drugs (the list is `PRICE_CATEGORIES` in `dist/core.js`). The prices live in the `playerPrices` list in `dist/data/guide.json`. The Clean tab also lists every material with a `sellPrice`, marked "Not known yet" until it has a player price, so the two can be compared.

Each entry names exactly one thing:

- `"itemId": "steel"` for a material in `items`. It goes under Materials, links to its Materials page, and shows its sell price beside the clean price.
- `"recipeId": "weapon-vector"` for anything the guide crafts. It takes the recipe's name. Weapons go under Guns, ammo under Ammo and substances under Drugs; anything else needs a `"category"`.
- `"id": "vector-bp", "name": "Vector BP", "category": "blueprints"` for anything else.

Then a `"clean"` price, a `"dirty"` price, or both: whole dollars, either one number (`200`), a range (`[40, 60]`), or separate buy and sell prices (`{"buy": 100, "sell": 180}`, either one on its own is fine, and each can be a range). Buy and sell show as "Buy $100 · Sell $180". `"category"` is one of `materials`, `guns`, `ammo`, `blueprints` or `drugs`, and can be given on any entry to move it. Optional: `"unit"` (defaults to "each", for example `"per brick"`), `"notes"`, and `"updated"` written `YYYY-MM-DD`, shown as "Checked …". For example:

    "playerPrices": [
      {"itemId": "steel", "clean": [40, 60], "dirty": 35, "updated": "2026-11-23"},
      {"itemId": "iron", "clean": {"buy": 230, "sell": 350}},
      {"recipeId": "weapon-vector", "dirty": 15000, "notes": "Less with your own attachments"},
      {"id": "vector-bp", "name": "Vector BP", "category": "blueprints", "dirty": [50000, 60000]},
      {"id": "fresh-cocaine-brick", "name": "Fresh Cocaine Brick", "category": "drugs", "dirty": 900, "unit": "per brick"}
    ]

The tests refuse an unknown material or recipe, a missing or unknown category, an entry listed twice, a price that is not whole dollars, and any field not named above. Priced entries also show up in search, and a material's page shows "players pay … clean/dirty" with a link to its row.

The clean prices of materials (entries with an `itemId`, priced "each") also drive the cost estimate on the crafting plan and in the calculator. It is shown as a range from the lowest to the highest price, and a material with no clean price is named as not counted. The date said once above the list is the `updated` date most entries share; an entry with a different date shows its own.

## Link previews, icons and the font

- `dist/social-card.jpg` is the picture Discord and other apps show when the guide's link is posted. The address of the live site is written into the `og:` tags in `dist/index.html`; change it there if the site ever moves.
- `dist/manifest.webmanifest` and `dist/icons/` let phones add the guide to the home screen with its own icon.
- The typeface is served from `dist/fonts/` (with its licence beside it), so the guide does not load anything from another site.

## Themes

The **Theme** button offers the looks listed in `THEMES` in `dist/core.js`. Each one is a block in `dist/theme.css` such as `[data-theme=nord]{...}` that sets about twenty base colours (`--bg`, `--panel`, `--accent`, `--gold` and so on); every tint, border and shadow is derived from those, so the rest of the stylesheet never names a colour.

- To add a theme, copy a block, give it a new id, and add a line to `THEMES` with the same id and its `--sidebar` colour. The tests check that the two lists match.
- When writing new styles, use `var(--…)` rather than a colour code. The tests refuse a hard-coded colour, because it would look wrong in every other theme.

## Running the tests

    node --test tests/*.test.mjs
