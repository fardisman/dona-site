// Teaser 2: four HIGH-END candies lift the chocolate from below, sink after ~3 s, then SOON rises out of it (like the DONA logo).
// usage: node render.js <cssW> <cssH> <out.mp4> [seconds] [fps] [frameLimit]
const { chromium } = require('playwright');
const { spawn, execSync } = require('child_process');
const path = require('path');
const [W, H, OUT, SEC = '12', FPS = '30', LIM] = process.argv.slice(2);
const root = path.resolve(__dirname, '../..');
const DPR = +(process.env.DPR || 2), fps = +FPS, N = LIM ? +LIM : Math.round(+SEC * fps);
const SC = { soon: ['soon-promo.html', 4.3, 999, { up: .4, down: 3.7 }], set: ['ls-set-promo.html', 5.2, 999, { up: .4, down: 4.4 }], moon: ['light-side-promo.html', 999, 5.6, { up: .3, down: 4.0 }], box: ['box-high-end-teaser.html', 999, +(process.env.TITLE_AT || 10.3), { ring: .2, first: 2.0, step: .5, flood: 8.0, title: 12.0 }], magnet: ['magnet-high-end-teaser.html', 999, +(process.env.TITLE_AT || 6.3), { ring: .3, fall: 1.8, land: 4.0, flood: 5.2, title: 8.0 }] }[process.env.SCENE || 'soon'];
const WARM = 1.5, PAGE = SC[0], LOGO_AT = SC[1], TITLE_AT = SC[2], MELT = [999, 1000], TL = SC[3];   // seconds of video; WARM: chocolate runs before the first frame
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
(async () => {
  execSync('python3 ' + path.join(__dirname, 'patch.py'));
  const port = 8765 + Math.floor(Math.random() * 500);
  const srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: DPR });
  page.on('console', m => { if (!/GPU stall/.test(m.text())) console.log('[page]', m.text()); });
  await page.addInitScript(({ TA, LA, DPR, TL, WARM }) => {
    let vt = 1000; const cbs = [];
    performance.now = () => vt;
    window.requestAnimationFrame = cb => { cbs.push(cb); return cbs.length; };
    window.__step = dt => { vt += dt; const l = cbs.splice(0); l.forEach(f => f(vt)); };
    window.PROMO_TITLE_AT = 1000 + TA * 1000; window.PROMO_LOGO_AT = 1000 + LA * 1000; window.PROMO_SCALE = DPR; window.PROMO_DESKTOP = true; window.PROMO_MF = 0; window.PROMO_TL = TL; window.PROMO_START = 1000 + WARM * 1000;
  }, { TA: WARM + TITLE_AT, LA: WARM + LOGO_AT, DPR, TL, WARM });
  await page.goto(`http://localhost:${port}/tools/promo/${PAGE}`);
  await page.waitForFunction(() => (!document.querySelector('.hero h1 img') || document.documentElement.classList.contains('emboss')) && (!document.querySelector('.magnet img') || document.querySelector('.magnet img.mg-gl')) && (!document.querySelector('h1.big') || document.querySelector('h1.tgl')) && (!window.PROMO_SLOTS || window.PROMO_FAON), null, { timeout: 30000, polling: 200 });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', DPR > 2 ? '14' : '16', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < WARM * fps; i++) await page.evaluate(dt => window.__step(dt), 1000 / fps);
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const t = i / fps;
    await page.evaluate(([mf, dt]) => { window.PROMO_MF = mf; window.__step(dt); }, [sm(MELT[0], MELT[1], t), 1000 / fps]);
    const buf = await page.screenshot({ type: 'png' });
    if (process.env.SNAP) require('fs').writeFileSync(process.env.SNAP + '/f' + String(i).padStart(4, '0') + '.png', buf);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 30 === 0) console.log(`frame ${i}/${N}  ${((Date.now() - t0) / 1000 / (i + 1)).toFixed(2)}s/frame`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  await browser.close(); srv.kill();
  console.log('done', OUT);
})();
