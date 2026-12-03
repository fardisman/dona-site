# DONA — website (dona-chocolate.vercel.app → donachoco.uz)

Handmade chocolate brand from Samarkand. Two collections: **HIGH-END** (4 flavours in foil, boxes of 12)
and **LIGHT SIDE OF THE MOON** (a set of 17). Static site, no build step, deployed by Vercel on every push to `main`.

## Working with the owner
- Reply in **Russian**, short. The owner checks on a Mac (Safari) and an iPhone.
- Use only the owner's own DONA logo and 3D models — never recreate or substitute them.
- Prompts for other AI tools (ChatGPT, Gemini, Nano Banana): always **one combined prompt**.
- Never ask for tokens/passwords in chat. Telegram bot token goes only into Vercel env vars
  `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` (still not set — orders can't be sent until then).
- Kling / Higgsfield jobs cost credits: no trial jobs.
- Music must be licensed: Epidemic Sound (owner's account) or public domain. No copyrighted songs.

## Brand facts (use in copy)
- Only Belgian chocolate from a select harvest. Every candy is poured by hand and wrapped in foil by hand.
- Nuts are sorted by hand one by one. Made in Samarkand.
- Prices (сум): HIGH-END candy 25 000; magnetic box (12) 550 000; transport box (12) 400 000; LIGHT SIDE set 250 000.
- HIGH-END flavours / foil: Macadamia Caramel — silver, Chamoq Mayiz — gold, Pistachio Pate — green, Salted Walnuts — red.
- LIGHT SIDE set: 17 pieces (6 gold, 6 violet, 5 silver). Box text comes from the owner's PDF dieline.

## Files
- `index.html`, `high-end.html`, `light-side.html`, `cart.html` — pages (RU text, `data-en` / `data-uz` for translations).
- `js/site.js` — nav/footer, language switch, cart (localStorage), prices (`window.DONA.PRICE`), music per page (`MUSIC`).
- `js/choco.js` — the living-chocolate WebGL2 background. Everything that "touches" the chocolate is drawn here:
  - home logo relief (`assets/logo-height.png`) rising and melting on scroll;
  - candies rising out of the chocolate (`DONA_CHOCO.emerge`, `candy()` height bumps);
  - `drop()` slots (max 3): magnet candy on the magnetic field (HIGH-END), foil spheres in the "В фольге" tab
    (texture array of `media/topx-*.webp`), rise like the logo / sink on scroll;
  - page titles HIGH-END (porcelain, falls in, flooded on scroll) and LIGHT SIDE (liquid glass) — `TX` texture from the real `h1`;
  - every other heading pressed into the chocolate (`HM` low-res mask, `hds()`).
  Safari rule: never `pow()` a value that can be negative — use `sq()`; it renders black in Safari.
  Bump `?v=` on `choco.js`, `site.js`, `site.css` in all 4 HTML files after each change (caching).
- `css/site.css` — styles; later blocks override earlier ones.
- `api/order.js` — Vercel function: validates the cart (HIGH-END box must have exactly 12), sends the order to Telegram.
- `models/*.glb` — 3D boxes (model-viewer): `box-white|black|red.glb`, `box-lightside.glb`.
- `assets/music-he.mp3` (Rolla Coasta — Constant Movement), `assets/music-ls.mp3` (Pip Mondy — Every Father's Dream),
  home plays Debussy, Clair de lune (Wikimedia, CC BY 3.0 — credited in the footer).

## Checking work
Serve locally (`python3 -m http.server`) and look at the page in a browser, desktop and ~390px wide.
The shader falls back to the plain page if WebGL2 is missing — keep that path working.
