# Maintaining the Zephyr guide

A static guide site. Everything the public sees is in `dist/`: HTML, CSS and JS for the interface, JSON in `dist/data/` for the content and screenshots in `dist/images/`.

## Updating the live site

1. Change the JSON in `dist/data/`, add screenshots to `dist/images/`, or edit the interface files in `dist/`. (To edit data in the browser, open the guide with `?edit` on the end of the address, use **Manage guide data**, and export the file into `dist/data/`.)
2. Open a pull request against `main`. Merging it publishes the change.

The live site at https://uxmbra.github.io/zephyr-guide/ updates about a minute after a merge to `main`. GitHub runs the tests first; if they fail, the live site stays as it was and the failure shows on the repository's Actions tab.

### If something goes wrong

- **Tests failed:** read the first failing test's message, fix the file it names, and push again. Nothing was published.
- **The site didn't change:** open the Actions tab and check the latest "Publish guide" run, then hard-refresh the site with Ctrl+F5.
- **Changed a CSS or JS file:** nothing extra to do. There are no version numbers to raise: publishing stamps every script and stylesheet for you (see [Versions](#versions-of-scripts-and-styles) below), so visitors get the new files on their next visit.
- **Checking new data on the live site:** refresh the page. Data files are re-checked on every visit, so no version number is needed for them. The **Reload data** button only shows in `?edit` mode.

## How the code is laid out

The interface is plain HTML, CSS and JavaScript with no build step: what is in `dist/` is what runs. Open `dist/index.html` through any local web server to try a change (for example `python3 -m http.server --directory dist`, then http://localhost:8000). The offline copy runs there too and shows a saved script first, so press Ctrl+F5 after an edit to be sure you are looking at your change.

| File | What it holds |
| --- | --- |
| `dist/index.html` | The page frame: top bar, menu, dialogs, and the list of scripts to load. |
| `dist/theme.css`, `dist/business.css` | All styles. |
| `dist/core.js` | The rules with no screen attached: the calculator, plan maths, search, addresses, data checks. The tests run this directly. |
| `dist/business.js` | The business calculator. |
| `dist/map.js` | The live city map. Loaded only when a map is on screen. |
| `dist/sw.js` | The offline copy. |
| `dist/app.js` | Where the app starts: loads the data, names the page each section opens, and wires the few controls that belong to no page. |
| `dist/app/` | One file per area of the interface, listed below. |
| `dist/easter-egg*.js`, `easter-egg.html`, `easter-egg.css` | The hidden extras. See [Hidden extras](#hidden-extras). |

Inside `dist/app/`:

| File | Area |
| --- | --- |
| `state.js` | What is loaded (`guide`, `recipes`) and what the visitor has chosen (`S`), plus small lookups. Draws nothing. |
| `ui.js` | Small shared pieces: toast, copying, postcode tags, how names, times and money are written. |
| `media.js` | Photos, the enlarged photo, and the small live maps inside pages. |
| `menu.js` | Section labels, icons and counts, as the menu and home page show them. |
| `router.js` | Reads the address, picks the page, draws the menu, and remembers scroll places for Back, Forward and refresh. |
| `home.js`, `crafting.js`, `guides.js`, `locations.js`, `materials.js`, `prices.js`, `citymap.js`, `callouts.js`, `plan.js` | One page each. `crafting.js` is every recipe section, with the tier and method choosers, the calculator and the smelter's "What I have". `guides.js` is the substance, gathering and heist guides. |
| `search.js`, `pins.js`, `themes.js`, `changelog.js`, `offline.js` | The search box, pins, the theme picker, What's new, and the "saved on this device" note. |
| `editor.js` | **Manage guide data**. Loaded only when that button is pressed, so visitors never download it. |

A few rules keep this easy to work in. The tests check each of them.

- **Shared choices live in `S`.** A value more than one file needs (the open section, the plan, the chosen recipe) is a field of `S` in `state.js`, read and written as `S.plan`, `S.category` and so on. `guide` and `recipes` are replaced only by `setData()`.
- **Files depend on each other in one direction.** `state.js` is at the bottom, then `ui.js`, `media.js`, `menu.js` and `router.js`, then the pages. A page may import from anything below it and from another page, but never in a loop. The router does not import the pages; `app.js` hands them to it.
- **Adding a page:** write `dist/app/yourpage.js` with a function that draws it, import it in `app.js` and add it to the `pages` list there, then add one `<link rel="modulepreload" href="app/yourpage.js">` to `dist/index.html` beside the others. That line is what makes the file download alongside the rest and be saved for offline use on the first visit; the tests fail if it is missing.
- **Something only a few visitors open** (like the editor) can be loaded on demand with `import('./app/thing.js')` instead, and is then left out of `index.html`.

### Versions of scripts and styles

Browsers and the offline copy hold on to scripts and stylesheets, so each published file is named with a version stamp, such as `app.js?v=3f9a1c2b7e`. Nobody types these. The files in the repository name each other plainly (`./state.js`, `theme.css`), and the publish step runs `node scripts/stamp.mjs dist` on its own copy after the tests pass. The stamp is worked out from the contents of every script and stylesheet together, so it changes whenever any of them changes, every file always carries the same one, and a visitor can never run an old copy of one file with a new copy of another.

If the publish run ever fails at the stamping step, it will say which file names a script that does not exist; fix that name and push again. Nothing is published until it passes.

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

**Location warnings.** A location can carry a `warnings` list, such as `"warnings": [{"title": "Leadership only", "text": "Only the leadership of …"}, {"title": "Rob zone", "text": "Anything you carry …"}]`. Each one is a red banner on the location and on its recipe page, in the order listed; the plan's stops and the map pin show the titles. The old single `warning` and `warningTitle` fields are refused.

**Rob zones.** Areas shaded red on every map are listed in `mapZones` in guide.json: an `id`, a `title`, a `detail` shown when the area is clicked, and `points`, the corners of the area as pins in order around its edge. To change one, open the City map with `?edit`, click around the new edge, and copy each pin into `points`.

**Gang turf.** Gangs are listed in `gangs` in guide.json, each with an `id`, a `name`, a `color` written like `#3498db` and an optional `note` (such as `Admins`) an optional `outline` colour for the edge when the fill colour is hard to see on the map (Convicts and 616 use a darker shade of their own colour), and `"kind": "racing"` for a racing crew. Racing crews are not hostile, so they get a dashed edge, their own RACING CREWS list and their own Racing crews button, and their bubble says they are not hostile. Their areas are in `gangTurf`: an `id`, the `gang` it belongs to, and `points` around its edge. Each area is shaded in its gang's colour with the gang's name on it, the City map lists every gang that has an area, and each gang has an address such as `#map/gang-madrazo`. A gang with no area yet stays off the map.

The easiest way to add an area is a screenshot of it from the gang tablet, which uses the same map: `python3 scripts/map/trace-turf.py screenshot.png --postal 911 --outline "#e07f1b"`. Give it a postal in or near the area, and the colour of the area's outline in the screenshot. It prints the `points`, and writes a copy of the screenshot with the traced edge drawn on it so you can check it.

**The postal finder.** `dist/map/postals.json` lists where each postal is on the map, one per line: `"216":[5439,6479]`. It is made from the postal map's own list of postals and their in-game spots, so it covers every postal, Cayo's included. If a postal is ever missing, open the City map with `?edit`, click the spot, and add a line with that number and the pin it shows. The tests check that every postal the guide uses is in the list.

**Rebuilding the map.** Only needed if the map itself changes, such as a newer version of the postal map: unpack `Corey-PostalMap.rar` and run `python3 scripts/map/make-map.py "path/to/Corey-PostalMap"`. It remakes the tiles and `dist/map/postals.json`, and prints a line to paste into `dist/map.js` (see the top of the script). Pins stay where they are. Then run `python3 scripts/map/make-island.py` to remake `dist/city-outline.webp`, the outline of the city on the home page (its dots are worked out from the pins, so they need nothing). Visitors' devices keep map tiles they have seen for good, so also change the `CACHE` name in `dist/sw.js` to have them fetch the new ones. The map comes from Corey's postal map: Virus City's atlas map edited to use OCRP postals, with Cayo Perico postals from LUX CAD. The coke islands are not on the in-game map, so they are added from `scripts/map/islands/`.

## Callouts

**Hidden for now:** Callouts is in `hiddenPages` while better outlines are made. Remove it from that list (and add a What's new entry) to show the page.

The **Callouts** page lists the names players use on comms for parts of the map, such as Big Docks or Coke Fields on Cayo. They have a map of their own: callouts are never drawn on the City map or the small maps in other pages, and the Callouts map shows no pins, gang turf or rob zones. Typing a postal there says which callout it is in (or the nearest one, if it is just outside every area).

Callouts are listed in `callouts` in guide.json:

    {"id": "big-docks", "name": "Big Docks", "region": "Cayo Perico", "points": [[8460, 9105], [8521, 9089], …]}

- `id`: lowercase letters, numbers and dashes, used in the address (`#callouts/big-docks`).
- `name`: the callout as players say it. Two callouts can share a name (Cayo has two helipads), but then each needs a `note` saying which one it is.
- `region` (optional): the heading it is listed under, such as `Cayo Perico`. Regions appear in the order guide.json first names them.
- `aliases` (optional): other names for it, as a list. Search finds a callout by any of them.
- `note` (optional): one line shown under its name.
- `points`: the corners of the area in order around its edge, as pins (see [The city map](#the-city-map)). Areas should not overlap; the tests check.

To redraw one, open the guide with `?edit#callouts` and click around the new edge: each click shows the pin to copy into `points`.

The Cayo callouts came from a screenshot with the names written over the island but no outlines. The screenshot was lined up with the map by the island's coastline, and each area is the land closer to its name than to any other name (a name written along something long, like Runway, counts from several spots along it). So the edges between neighbours are rough straight lines; adjust any that players draw differently.

## Images

Save screenshots as WebP, around 1600 px wide and under 1.5 MB. The tests refuse anything larger, and flag an image that no location, bench or guide points at. Reference images from the JSON as `images/<name>.webp`.

Every photo also needs a small copy in `dist/images/thumbs/`, which is what pages show until a photo is enlarged. After adding or removing photos, run:

    python3 scripts/make-thumbs.py

It adds the thumbnails that are missing and removes ones whose photo is gone (it needs Pillow: `python3 -m pip install Pillow`). Add `--all` to remake every thumbnail, which is only needed after replacing a photo under the same filename. The tests fail, and name this command, if a thumbnail is missing. The JSON still points at the full photo; the guide works out the thumbnail's address itself.

## Item icons

Materials, recipes and substance guides can show their picture from the in-game inventory: on the Materials page, beside every ingredient, in the recipe picker and calculator, in the plan and in search. Anything without an icon yet simply shows none, so they can be added a few at a time.

To add one, save the inventory picture (a PNG with a clear background, any size) and run:

    python3 scripts/add-icon.py "Gold Ingot.png" gold-ingot
    python3 scripts/add-icon.py 5.56.png ammo-556x45 ammo-cayo-556x45
    python3 scripts/add-icon.py "Coke Bag.png" cocaine

The ID is the one in the guide's address (`#materials/gold-ingot`, `#ammo/ammo-556x45`) or a substance (`meth`, `cocaine`, `weed`, `lsd`). The script trims the picture to the item, saves a 96 px square WebP in `dist/icons/items/`, and adds `"icon": "icons/items/<id>.webp"` to that entry in the data. Name several IDs to share one picture. Running it again replaces the picture.

Some icons come from the open-source ox_inventory and lation_mining scripts rather than from in-game screenshots. `dist/icons/items/CREDITS.md` says which, and their licence (`GPL-3.0.txt`) sits beside it; both must stay with the icons. When a real in-game picture replaces one of them, take its name off the list in CREDITS.md.

A recipe rarely needs an icon of its own: it borrows the icon of the material it makes (smelting) or, failing that, of the blueprint it uses, which pictures the gun. Ammo, and melee, heist and business items made without a blueprint, need their own. The tests check that every icon named exists and that no file in `dist/icons/items/` is left unused. The offline copy saves every icon on the first visit.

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
- `#callouts`, `#callouts/big-docks` or `#callouts/postal-1355` — the Callouts map, on a callout or ringing a postal
- `#materials/steel` — one material on the Materials page (the item ID)
- `#plan` — the visitor's own crafting plan
- `#plan/ammo-9mm.600_weapon-vector.1` — a shared plan: each recipe ID, a dot and the amount, joined by underscores. **Copy plan link** writes these.

An unknown ID falls back to the section it names, and an unknown section falls back to the home page.

An address that is not part of the site at all (say `…/zephyr-guide/smelting`, without the `#`) gets `dist/404.html` from GitHub Pages, which sends the visitor on to the guide with the last word as the section. It holds the guide's full address, so if the site ever moves to another address, change it there and in the `og:url` line of `index.html` together (the tests check they match).

## Home page

The home page is built from the data, so its figures, section cards and latest changes keep themselves current. The one thing it needs from you: when you add a **new category** to `guide.json`, add a line about it to `SECTION_NOTES` in `dist/core.js`, which is the sentence shown on its card. The tests fail, and say so, if a category has no line. To move a card between the Crafting, Guides and Reference groups, edit `HOME_GROUPS` just below it; a category that no group names is shown under Crafting.

## Hiding a section

A section can be taken off the site without deleting it: add `"hidden": true` to its entry in `categories` in `dist/data/guide.json`. It disappears from the menu, the home page, search and the recipe editor, and an address for it (such as `#generic`) opens the home page instead. Its data file stays where it is and still loads, so nothing is lost.

The pages that are not categories (Locations, City map, Callouts, Materials, Prices and the Plan) are hidden by naming them in the `hiddenPages` list at the top of guide.json instead, for example `"hiddenPages": ["callouts"]`. The page leaves the menu, the home page and search, its address opens the home page, and its data stays in guide.json. Remove its name from the list to bring it back.

**Generic items** and **Heist guides** are hidden this way for now. To bring one back, delete its `"hidden": true` line (and add a What's new entry). Hiding Heist guides also hides the "Used in heist guides" box on heist item pages and the Heist guides tab in **Manage guide data**; the Heist items recipes are a separate section and stay visible.

## Loading speed

The first lines of `dist/index.html` ask for `guide.json` and each category file while the stylesheets and scripts are still downloading, and `load()` in `app.js` picks the answers up from `window.guideData`. Nothing needs doing when data changes. If you ever rename the `data/` folder or change how files are fetched in `load()`, change that small script to match.

The same lines of `index.html` name every script the guide needs straight away (`<link rel="modulepreload">`), so the browser downloads them side by side instead of discovering them one after another. See [How the code is laid out](#how-the-code-is-laid-out) for when to add one.

When rewriting the address (`app/router.js`, `app/citymap.js`), always pass `history.state` to `history.replaceState` rather than `null`: the state names the visitor's stop in the tab's history, which is how Back, Forward and refresh return to the same spot on the page.

## Offline copy

`dist/sw.js` saves the guide on a visitor's device after their first visit, so it opens with no connection. It needs no upkeep: it reads the list of files to save from `index.html` and `guide.json`, always fetches the page and the data fresh when there is a connection, and treats any file named with a `?v=` stamp as unchanging, which is safe because publishing gives a changed file a new stamp. If saved copies ever need to be thrown away for everyone, change the `CACHE` name at the top of the file.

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

- To add a theme, copy a block, give it a new id, and add a line to `THEMES` with the same id, its `--sidebar` colour and a `group` (one of `THEME_GROUPS`: Guide looks, Popular palettes or Just for fun, which are the headings in the picker). The tests check that the two lists match.
- **Readability is tested.** Every theme must keep body text at a contrast of at least 7:1 on every surface, and secondary text, links, highlights and the text on accent buttons at 4.5:1 (the faintest labels at 3:1). The map's pins are the `--accent`, `--gold` and `--danger` colours, so those three must also look clearly different. If a new theme fails, the test names the colour pair and its ratio: lighten or darken that colour until it passes.
- A theme block may also set `font-family`, as Mainframe (a terminal font) and Crayon (Comic Sans, with the free Comic Neue in `dist/fonts/` for devices without it) do. A font named only there is downloaded only by visitors who pick that theme.
- When writing new styles, use `var(--…)` rather than a colour code. The tests refuse a hard-coded colour, because it would look wrong in every other theme.

**Make your own.** At the bottom of the picker, visitors can pick five colours (background, cards, text, accent and highlight) to make their own theme. `buildCustomTheme()` in `dist/core.js` works out the other colours from those five and nudges any that would be hard to read, so the same readability rules hold whatever is picked (the tests try thousands of random picks). The result is saved on the visitor's device only, under `zephyr-custom-theme`, and the small script at the top of `index.html` and `easter-egg.html` paints it before the page shows. **Reset to Zephyr** deletes it.

## Hidden extras

A few harmless secrets sit around the guide. Nothing in them changes data or what a visitor was doing, and the effects follow the theme and turn calmer when the device asks for reduced motion.

| Secret | How to find it |
| --- | --- |
| The secret page (`easter-egg.html`) | Click or tap the Z logo seven times within five seconds. |
| Most Wanted: five wanted stars and police lights | Type ↑ ↑ ↓ ↓ ← → ← → B A anywhere outside a text box, or search for `turn up the heat`. |
| Unexplained Income: $250,000, then seized | Type `hesoyam` anywhere outside a text box, or search for it. |
| Wasted: the screen goes grey | Type `wasted` anywhere outside a text box, or search for it. |
| Snitched On Yourself | Search for a dupe or money glitch (`dupe`, `money glitch`, `free money` and so on). |
| Nice. | Type 69 or 420 into any amount. |
| Night Shift | Open the guide between 1 and 5 in the morning: the footer tells you to go to bed. |

- `easter-egg.js` loads with every page and only listens. It has no imports on purpose, so nothing waits on it.
- `easter-egg-fx.js` holds the effects and their styles, and is fetched only the first time a secret is found.
- `easter-egg-list.js` lists the secrets with their names and hints. The secret page shows which ones the visitor has found on this device (saved under `zephyr-eggs`), with a hint for the rest.
- The secret page loads `theme.css` first, so it wears the visitor's theme; `easter-egg.css` only uses theme colours, apart from the paper certificate. `easter-egg-party.js` and `easter-egg-overkill.js` run its confetti and "unreasonable mode".

To add one: give it an entry in `EGGS` in `easter-egg-list.js`, spot it in `easter-egg.js` with `play('its-id')`, and give it an effect of the same name in `EFFECTS` in `easter-egg-fx.js`. The tests check that the three agree.

## Running the tests

    node --test tests/*.test.mjs
