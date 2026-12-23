# Outlier

Endless trivia flight in English and Spanish. The rarer the answer, the further the ship gets from Earth. No ads, no accounts, no build step.

**Play:** https://pilarmpr.github.io/outlier/

<p>
<img src="screenshots/home.png" width="260" alt="Home screen: the probe next to Earth, with Launch, Random, Party and Scoreboard buttons.">
<img src="screenshots/question.png" width="260" alt="A question near Earth: Name a planet in the Solar System.">
<img src="screenshots/result.png" width="260" alt="A Ghost signal answer past Voyager 1, with five lives banked and a fact about Bifröst.">
</p>

## How it plays
- Every question has many right answers. Obscure ones fly further.
- Each basic answer costs a life. Three rare answers in a row win one back. You can bank up to five.
- Questions get harder the further you fly: past Jupiter, past Neptune, past Voyager 1.
- **Random** mode mixes every level from the start.
- **Challenge a friend** shares a link with the same seed. You get the same questions while you keep pace.

## Hosting
GitHub Pages serves `main`, root folder. On Android, use the Chrome menu > **Add to Home screen**.

## Run it locally
Run `py -m http.server` in this folder and open http://localhost:8000. The offline cache only runs on https, so test it on the live site.

## Files
- `index.html`: page layout, styles, security policy, link preview.
- `game.js`: the whole game.
- `sw.js`: offline cache. **Bump `C` (outlier-v3, v4…) every time any file changes.**
- `fonts/`: Atkinson Hyperlegible Next, self-hosted.
- `icon-*.png`, `manifest.webmanifest`: the installable app.
- `screenshots/`: README pictures and `og.png`, the link preview for WhatsApp and Telegram.
- `tools/check.mjs`: headless browser check (see `CLAUDE.md`).

## Change things (all in `game.js`)
- `TUNE ME`: seconds per question, lives, launch distances, rarity cut-offs, streaks, difficulty zones.
- `T`, `SHAME`, `PRAISE`: every text, in `en` and `es`.
- `SETS`, `SETS_ES`, `DICT`: closed question lists. The second field is `Category:level` (level 1 to 4). Keep `SETS` and `SETS_ES` in the same line order. Country names in Spanish come from `COUNTRIES` automatically.
- `LIVE`: open questions judged by Wikipedia. In the `U` list, words after `!!` rule a description out (no penalty for the player). Levels for live questions sit in the block after `LIVE` (`UL` holds one digit per `U` entry).
- Add new questions at the end of a list. Never reorder: ids are positions, and old challenge links depend on them.

## Licences
- Code: MIT (`LICENSE`).
- Font: SIL Open Font License 1.1 (`fonts/OFL.txt`).
- Country data: [world-countries](https://github.com/mledoze/countries), ODbL 1.0. The `COUNTRIES` table stays under ODbL.
- Article descriptions and page views: Wikipedia and Wikidata, fetched live. Facts in the closed lists were checked against English Wikipedia in December 2026.
