# Luceat New Player's Guide

A static, illustrated player reference. Start at [the guide](https://cethalose.github.io/luceat-new-player-guide/).

## Contents

- `index.html` covers character creation. `classes.html` links to all 13 classes and the illustrated Wizard and School of Quiet Graves pages.
- `spells.html` filters the development spell catalogue by name, class, school and rank.
- `equipment.html` compares 198 items across arms, armor, ammunition, packs, tools and field supplies. Refresh its static cards with `python3 build-equipment.py /path/to/Luceat/data/systems/dnd-5e-srd-5.1/items.json`. Filters and sorting run in the browser.
- `progression.html` shows levels 1–20. Wizard previews include final ability scores, an optional Fighter dip and a focus spell. Share links contain the choices in the URL.
- Regenerate `levels.js` with `python3 build-levels.py` from this directory after editing class tables, ancestry, backgrounds or Wizard spell rows. The generator needs lxml. The finished site has no server dependencies.
- Keep `classes/quiet-graves.html` in sync with the matching Wizard section. Publish the same commit to both main and gh-pages. Verify the Spellbook and Quiet Graves URLs after publishing.
- `styles.css` contains the site styling.
- `.nojekyll` keeps GitHub Pages from applying Jekyll processing.
- `NOTICE.md` records attribution and independence notices.

## Source Boundary

This repository is intentionally content-only. It does not include Luceat application source, internal planning docs, infrastructure configuration, credentials, private validation artifacts, or unpublished Board/governance material.

The guide was drafted from Luceat's active `dnd-5e-srd-5.1` data files and ordinary character creation/progression behavior.
