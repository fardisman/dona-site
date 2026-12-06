# Promo video: DONA logo melts → HIGH-END

The same chocolate shader as the site (`js/choco.js`, patched by `patch.py` to follow a timeline instead of scroll),
recorded frame by frame in headless Chromium on a virtual clock.

```
DPR=4 node tools/promo/render.js 540 675 dona-4x5-4k.mp4   # Instagram feed 4:5 → 2160×2700 (4K)
DPR=4 node tools/promo/render.js 540 960 dona-9x16-4k.mp4  # Stories / Reels 9:16 → 2160×3840 (4K; DPR=2 gives 1080p)
```
Timeline (seconds) is at the top of `render.js`: logo rises 0.3, melts 4.4–7.0, HIGH-END falls in at 7.0, ends 12.5.
`tools/` is not deployed (`.vercelignore`).

## Magnetic box promo
```
node tools/promo/render-magnet.js 540 720 dona-magnet-3x4.mp4
node tools/promo/render-magnet.js 540 960 dona-magnet-stories.mp4
```
Magnet candy (0–5 s) → one row of candies drops into the box (6–10 s) → 3D box turns 360° black → white → red (10.8–19.2 s).
Timeline at the top of `render-magnet.js`; captions in `magnet-promo.html`. Music + magnet clicks are added with ffmpeg afterwards.

## Teaser 2: candies under the chocolate → SOON
```
DPR=4 node tools/promo/render-soon.js 540 675 dona-soon-4x5-4k.mp4
DPR=4 node tools/promo/render-soon.js 540 960 dona-soon-9x16-4k.mp4

# LIGHT SIDE teasers (same renderer, SCENE picks the page)
SCENE=moon DPR=4 node tools/promo/render-soon.js 540 675 dona-ls-title-4x5-4k.mp4   # moon sphere -> glass title
SCENE=set  DPR=4 node tools/promo/render-soon.js 540 675 dona-ls-set-4x5-4k.mp4     # 17 silhouettes -> "17"
```
Four round candies lift the chocolate (no foil shown) 0.4–3.7 s, sink, then SOON rises like the DONA logo (from 4.3 s).
The SOON height map is built in the page from the text (Unbounded Light). Music: Epidemic Sound "Twisting" (Civet Cat),
from 27.0 s so the beat drops as SOON comes up.

## Teaser: magnet → SWEET PHYSICS
```
SCENE=magnet DPR=4 node tools/promo/render-soon.js 540 675 dona-magnet-teaser-4x5-4k.mp4 11
SCENE=magnet DPR=4 node tools/promo/render-soon.js 540 960 dona-magnet-teaser-9x16-4k.mp4 11
```
The chocolate opens a magnetic field (0.6–2.4 s), a copper ring warms up in it, the gold candy (Chamoq Mayiz) falls and
lands at 4.0 s with a copper flash; SWEET PHYSICS rises from 5.0 s (on the beat at ~6 s). Timeline in `render-soon.js`
(scene `magnet`) and `magnet-teaser.html`. Music: Epidemic Sound "Not from Here" (Dye O) from 68.05 s, so the drop hits
the landing; `assets/snd-magnet.mp3` click delayed to 3.96 s.
