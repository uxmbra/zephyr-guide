# Where the item icons come from

Most icons are the item's picture from the Zephyr in-game inventory, supplied by the guide's maintainer. Some come from two open-source FiveM scripts, used under the GNU General Public License version 3 (full text in `GPL-3.0.txt` beside this file):

- **ox_inventory**, © 2021-2026 Linden, Luke, Dunak and contributors, https://github.com/overextended/ox_inventory (from `web/images`, commit 770e5b1). Used for: metal-scrap, every `ammo-*`, `attachment-*`, `weapon-*` and `melee-*` icon.
- **lation_mining**, © iamlation, https://github.com/IamLation/lation_mining (from `install/images`, commit c9d2c63). Used for: coal-ore, copper-ore, iron-ore, gold-ore, silver-ore, copper, gold-ingot and silver-ingot.

Changes made: each picture was trimmed to the item, scaled to fit a 96 px square and saved as WebP by `scripts/add-icon.py`. Nothing else was altered.

When an in-game picture turns up for one of these, running `scripts/add-icon.py` with it replaces the file; take its name off the list above.
