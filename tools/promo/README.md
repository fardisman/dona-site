# Promo video: DONA logo melts → HIGH-END

The same chocolate shader as the site (`js/choco.js`, patched by `patch.py` to follow a timeline instead of scroll),
recorded frame by frame in headless Chromium on a virtual clock.

```
node tools/promo/render.js 540 720 dona-3x4.mp4       # Instagram feed 3:4 → 1080×1440
node tools/promo/render.js 540 960 dona-stories.mp4   # Stories / Reels 9:16 → 1080×1920
```
Timeline (seconds) is at the top of `render.js`: logo rises 0.3, melts 4.4–7.0, HIGH-END falls in at 7.0, ends 12.5.
`tools/` is not deployed (`.vercelignore`).
