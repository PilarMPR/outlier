# Outlier

Endless trivia flight game, English and Spanish. The rarer the answer, the further the ship flies.
A static site with no build step: everything is in `index.html`. Hosting goal: GitHub Pages.

## Files
- `index.html`: the whole game (CSS, text, data, logic, canvas art). Sections are marked `/* ==== NAME ==== */`.
- `sw.js`: offline cache. Bump `C="outlier-vN"` when files change, or phones keep the old copy.
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png`: installable app (PWA).

## Rules
- `SETS` and `SETS_ES` must stay in the same line order. `DICT` holds the Spanish names.
- Live questions send typed answers to en/es.wikipedia.org. That is the only outside call.
- Saved data lives only in localStorage key `outlier1`.
- Test locally with `py -m http.server` (the service worker needs http, not file://).

## Open questions
- Audience: personal game or for pupils? Pupil use triggers global CLAUDE.md section 6 (no outside calls without approval, 18 px text, legal pages).
