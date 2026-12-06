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

## Teaser: magnet ring → SWEET PHYSICS
```
SCENE=magnet DPR=4 node tools/promo/render-soon.js 540 675 dona-magnet-teaser-4x5-4k.mp4 12
SCENE=magnet DPR=4 node tools/promo/render-soon.js 540 960 dona-magnet-teaser-9x16-4k.mp4 12
```
No dark field: a copper magnet ring glows in the chocolate at the centre (0.3 s on), the gold candy (Chamoq Mayiz)
settles into it and lands at 4.0 s with a copper flash, the chocolate closes over it (5.2–6.7 s), and SWEET PHYSICS in
copper (the HIGH-END title material, hence "high-end" in the page name) lands at 8.0 s. Timeline in `render-soon.js`
(scene `magnet`) and `magnet-high-end-teaser.html`. Music: Epidemic Sound "Not from Here" (Dye O) from 68.05 s, so the
drop hits the landing and the next bar the title; `assets/snd-magnet.mp3` clicks at 3.96 s and 7.96 s.
The title glows copper on the beat (`PROMO_TGL` → TB.w): a flash with the click as it lands, then a pulse every beat.

## Teaser: a box of 12 into the magnet rings → copper DONA
```
SCENE=box DPR=4 node tools/promo/render-soon.js 540 675 dona-box12-teaser-4x5-4k.mp4 16
SCENE=box DPR=4 node tools/promo/render-soon.js 540 960 dona-box12-teaser-9x16-4k.mp4 16
```
12 copper magnet rings (lying as the box: 4 columns × 3 rows, one flavour per column: macadamia, chamoq, pistachio, walnuts) light up in the
chocolate; each candy falls into its ring on a beat (2.0–7.5 s, every 0.5 s); chocolate pours over the box from the top
(8–10 s); the owner's DONA logo (`assets/logo-word.webp`, as the copper title texture) lands on the drop at 12.0 s and
glows on the beat. Page `box-high-end-teaser.html` (`PROMO_SLOTS`: 12 slots + `RG` rings). Music: "Not from Here"
(Dye O) from 60.05 s; a magnet click on every landing and on the logo.
