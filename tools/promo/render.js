// Renders the promo (DONA logo rises from the chocolate, melts, HIGH-END falls in) frame by frame on a virtual clock.
// usage: node render.js <cssW> <cssH> <out.mp4> [seconds] [fps] [frameLimit]
const { chromium } = require('playwright');
const { spawn, execSync } = require('child_process');
const path = require('path');
const [W, H, OUT, SEC = '12.5', FPS = '30', LIM] = process.argv.slice(2);
const root = path.resolve(__dirname, '../..');
const DPR = +(process.env.DPR || 2), fps = +FPS, N = LIM ? +LIM : Math.round(+SEC * fps);
const WARM = 1.5, LOGO_AT = 0.3, TITLE_AT = 6.3, MELT = [4.2, 6.9];   // seconds of video; WARM: chocolate runs before the first frame
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
(async () => {
  execSync('python3 ' + path.join(__dirname, 'patch.py'));
  const port = 8765 + Math.floor(Math.random() * 500);
  const srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: DPR });
  page.on('console', m => { if (!/GPU stall/.test(m.text())) console.log('[page]', m.text()); });
  await page.addInitScript(({ TA, LA, DPR }) => {
    let vt = 1000; const cbs = [];
    performance.now = () => vt;
    window.requestAnimationFrame = cb => { cbs.push(cb); return cbs.length; };
    window.__step = dt => { vt += dt; const l = cbs.splice(0); l.forEach(f => f(vt)); };
    window.PROMO_TITLE_AT = 1000 + TA * 1000; window.PROMO_LOGO_AT = 1000 + LA * 1000; window.PROMO_SCALE = DPR; window.PROMO_DESKTOP = true; window.PROMO_MF = 0;
  }, { TA: WARM + TITLE_AT, LA: WARM + LOGO_AT, DPR });
  await page.goto(`http://localhost:${port}/tools/promo/high-end-promo.html`);
  await page.waitForFunction(() => document.documentElement.classList.contains('emboss') && document.querySelector('h1.tgl'), null, { timeout: 30000, polling: 200 });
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
