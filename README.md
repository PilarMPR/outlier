# Outlier

Endless trivia flight in English and Spanish. The rarer the answer, the further the ship gets from Earth. No ads, no accounts, no build step.

## Put it on GitHub Pages
1. Go to **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
2. Open the address GitHub gives you. On Android, use the Chrome menu > **Add to Home screen**.

## Run it locally
Run `py -m http.server` in this folder and open http://localhost:8000. The offline cache needs http, not a double-clicked file.

## Files
- `index.html`: page layout, styles, security policy.
- `game.js`: the whole game.
- `sw.js`: offline cache. **Bump `C` (outlier-v2, v3…) every time any file changes.**
- `fonts/`: Atkinson Hyperlegible Next, self-hosted.
- `icon-*.png`, `manifest.webmanifest`: the installable app.

## Change things (all in `game.js`)
- `TUNE ME`: seconds per question, basics allowed, launch distances, rarity cut-offs, streaks.
- `T`, `SHAME`, `PRAISE`: every text, in `en` and `es`.
- `SETS`, `SETS_ES`, `DICT`: closed question lists. Keep `SETS` and `SETS_ES` in the same line order. Country names in Spanish come from `COUNTRIES` automatically.
- `LIVE`: open questions judged by Wikipedia. In the `U` list, words after `!!` rule a description out (no penalty for the player).

## Licences
- Code: MIT (`LICENSE`).
- Font: SIL Open Font License 1.1 (`fonts/OFL.txt`).
- Country data: [world-countries](https://github.com/mledoze/countries), ODbL 1.0. The `COUNTRIES` table stays under ODbL.
- Article descriptions and page views: Wikipedia and Wikidata, fetched live.
