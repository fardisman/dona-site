// Renders the magnetic-box promo: magnet candy → one row of candies drops into the box → the 3D box turns round in three colours.
// usage: node render-magnet.js <cssW> <cssH> <out.mp4> [fps] [frameLimit] [startSec]
const { chromium } = require('playwright');
const { spawn, execSync } = require('child_process');
const path = require('path');
const [W, H, OUT, FPS = '30', LIM, FROM = '0'] = process.argv.slice(2);
const root = path.resolve(__dirname, '../..');
const TL = {   // seconds of video
  magAt: .3, aOut: 5.2, bIn: 6.0, bOut: 10.4, cIn: 10.8, col: [13.4, 16.0], end: 19.2,
  drops: [{ k: 'macadamia', t: 7.3 }, { k: 'chamoq', t: 7.85 }, { k: 'pistachio', t: 8.4 }, { k: 'walnuts', t: 8.95 }],
};
const WARM = 1.5, fps = +FPS, N = LIM ? +LIM : Math.round(TL.end * fps);
(async () => {
  execSync('python3 ' + path.join(__dirname, 'patch.py'));
  const port = 8765 + Math.floor(Math.random() * 500);
  const srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: 2 });
  page.on('console', m => { if (!/GPU stall|Lit|three/i.test(m.text())) console.log('[page]', m.text()); });
  await page.addInitScript(({ TL, WARM }) => {
    let vt = 1000; const cbs = [];
    const START = 1000 + WARM * 1000;
    performance.now = () => vt;
    window.requestAnimationFrame = cb => { cbs.push(cb); return cbs.length; };
    window.cancelAnimationFrame = () => {};
    window.__step = dt => { vt += dt; window.PROMO_FRAME && window.PROMO_FRAME((vt - START) / 1000); const l = cbs.splice(0); l.forEach(f => f(vt)); };
    window.PROMO_TL = TL; window.PROMO_SCALE = 2; window.PROMO_MAG_T0 = START + TL.magAt * 1000;
  }, { TL, WARM });
  await page.goto(`http://localhost:${port}/tools/promo/magnet-promo.html`);
  await page.waitForFunction(() => document.documentElement.classList.contains('has-choco') && [...document.querySelectorAll('model-viewer')].every(m => m.loaded),
    null, { timeout: 120000, polling: 250 });
  await page.waitForTimeout(3000);   // headings imprint is built from the final layout
  for (let i = 0; i < WARM * fps; i++) await page.evaluate(dt => window.__step(dt), 1000 / fps);
  const skip = Math.round(+FROM * fps);
  for (let i = 0; i < skip; i++) await page.evaluate(dt => window.__step(dt), 1000 / fps);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    await page.evaluate(dt => window.__step(dt), 1000 / fps);
    const buf = await page.screenshot({ type: 'png' });
    if (process.env.SNAP) require('fs').writeFileSync(process.env.SNAP + '/m' + String(i).padStart(4, '0') + '.png', buf);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 30 === 0) console.log(`frame ${i}/${N}  ${((Date.now() - t0) / 1000 / (i + 1)).toFixed(2)}s/frame`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  await browser.close(); srv.kill();
  console.log('done', OUT);
})().catch(e => { console.error('Error', e); process.exit(1); });
