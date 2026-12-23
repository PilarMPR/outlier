# Outlier

Endless trivia flight game, English and Spanish. The rarer the answer, the further the ship flies.
Static site, no build step. Audience: Pilar's friends and family (not pupils). Hosting goal: GitHub Pages.

## Files
- `index.html`: layout, CSS, Content-Security-Policy meta, font faces. No inline script (the CSP forbids it).
- `game.js`: all the game. Sections are marked `/* ==== NAME ==== */`.
- `sw.js`: offline cache. Bump `C="outlier-vN"` whenever any file changes, and add new files to `F`.
- `fonts/`: Atkinson Hyperlegible Next (OFL), self-hosted.
- `icon-*.png` + `manifest.webmanifest`: PWA. Maskable icons keep the art inside the central 80%.

## Rules
- `SETS` and `SETS_ES` must stay in the same line order. `DICT` holds Spanish names; countries fill in from `COUNTRIES`.
- Question dealing must not depend on the language, and live/offline is fixed per flight (`R.lv`). Challenge links rely on this.
- Never reorder `LIVE`/`U`/`LOCAL` entries: ids are positional, so old challenge links would deal different questions.
- Only outside calls: en/es.wikipedia.org (live questions). A new host must go in the CSP and the About screen.
- Saved data lives only in localStorage key `outlier1`. The About screen lists everything stored or sent: update it with any change.
- Licences: code MIT, `COUNTRIES` table ODbL, font OFL.
- Every question has a level 1-4 (`SETS` field `Category:level`; live levels in the block after `LIVE`). `ZONES` in TUNE ME picks the level from the distance; Random mode (`R.rnd`) ignores it. A new question needs a level or the check fails.
- New closed lists and facts: check every answer and fact against a Wikipedia page you fetched, never from memory. New live topics: test the regex on real Wikipedia short descriptions (scratch script pattern: `prop=description`, 40 titles per call).
- `screenshots/og.png` is the link preview (1200x630). Retake it and the README shots when the home screen changes.
- Test: `py -m http.server 8765 --bind 127.0.0.1`; Chrome `--headless=new --remote-debugging-port=9333 --user-data-dir=<scratch>`; then `node tools/check.mjs <folder for screenshots> [address]` (128 checks, about 40 s, makes a few real Wikipedia calls). Address defaults to the local server; pass `https://pilarmpr.github.io/outlier/` to check the live site (adds the offline-cache check, 129).

## Lab notes
- 2026-12-22: `git checkout -- index.html` after the script split restored the inline script. Never checkout a file you have rewritten but not committed.
- `py -I` hides Pillow (user site-packages): run icon scripts with plain `py`.
- 2026-12-23: Wikipedia throttles bursts ("You are making too many requests"), worst for `prop=extracts` and Node `fetch`. Use curl with a pause and a local cache. Python scripts that write files on Windows need `newline="\n"`, or CRLF breaks regex lines.
