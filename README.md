# Outlier

Endless trivia flight in English and Spanish. The rarer the answer, the further the ship gets from Earth. No ads, no accounts, no build step.

## Put it on GitHub Pages
1. Create a public repository and upload every file in this folder to its root.
2. Go to **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
3. Open the address GitHub gives you. On Android, use the Chrome menu > **Add to Home screen**.

## Run it from VS Code
Open the folder and use the Live Server extension, or run `python -m http.server` and open http://localhost:8000.

## Change things (all in `index.html`)
- `TUNE ME`: seconds per question, basics allowed, launch distances, rarity cut-offs, streaks.
- `T`, `SHAME`, `PRAISE`: every text, in `en` and `es`.
- `SETS`, `SETS_ES`, `DICT`: closed question lists. Keep `SETS` and `SETS_ES` in the same line order.
- `LIVE`: open questions judged by Wikipedia.

## Credits
Article descriptions and page views: Wikipedia and Wikidata. Country data: [world-countries](https://github.com/mledoze/countries), ODbL 1.0.
