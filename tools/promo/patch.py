# Makes tools/promo/choco-promo.js from js/choco.js: the same shader, driven by a script timeline instead of scroll
import sys, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
s = (root / 'js/choco.js').read_text()
def rep(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: sys.exit(f'patch: expected {n}x, found {c}x: {a[:60]}')
    s = s.replace(a, b)
rep("gl.uniform1f(uMF, logoEl ? Math.min(1, Math.max(0, sy / (VH * .65))) : 0);", "gl.uniform1f(uMF, logoEl ? (window.PROMO_MF || 0) : 0);")
rep("flood = Math.min(1, Math.max(0, sy / (VH * .55)));", "flood = window.PROMO_FLOOD || 0;", 2)
rep("tT0 = performance.now();", "tT0 = window.PROMO_TITLE_AT ?? performance.now();")
rep("  if (tOn) {\n", "  if (tOn && t >= tT0) {\n")
rep("const PHONE = innerWidth < 760;", "const PHONE = window.PROMO_DESKTOP ? false : innerWidth < 760;")
rep("lp0 = performance.now();", "lp0 = window.PROMO_LOGO_AT ?? performance.now();")
rep("let scale = PHONE", "let scale = window.PROMO_SCALE || PHONE")
rep("if (t - t0 > 2500) {", "if (false) {")
rep("fast = PHONE ? (navigator.hardwareConcurrency || 4) > 2 : !small;", "fast = false;")
# promo: headings imprint redrawn clean every frame (they fade by opacity; an 8-bit trail never fully clears); magnet candy runs one cycle from PROMO_MAG_T0
rep("else if (hmDirty || since < 760 || (t | 0) % 6 === 0) headDraw();", "else headDraw();")
rep("((t - t0) / per) % 1,", "Math.min(.9999, Math.max(0, (t - (window.PROMO_MAG_T0 ?? t0)) / per)),")
# promo: another word in place of the DONA wordmark (height map + padding from the page), and candy bumps from a timeline
rep("im.src = '/assets/logo-height.png?v=34';", "im.src = window.PROMO_LOGO_SRC || '/assets/logo-height.png?v=34';")
rep("logoEl._px = 220 / 1800; logoEl._py = 220 / 296;", "logoEl._px = window.PROMO_PAD ? window.PROMO_PAD[0] : 220 / 1800; logoEl._py = window.PROMO_PAD ? window.PROMO_PAD[1] : 220 / 296;")
rep("  gl.uniform4fv(uCB, cbA);", "  if (window.PROMO_CB) cn = window.PROMO_CB(cbA, cpA, scale, VH, t);\n  gl.uniform4fv(uCB, cbA);")
# promo: a true sphere seen from above (CP.x = 2, CP.z = its height in relief units): shading over the whole dome, not only at the rim
rep("  if (c.x < .5) { float d = length(q); hh = d < 1. ? sqrt(1. - d*d) : .32*exp(-(d - 1.)*7.); }",
    "  if (c.x > 1.5) { float d = length(q); hh = d < 1. ? c.z*(sqrt(max(1. - .8*d*d, 0.)) - .4472) + .22 : .22*exp(-(d - 1.)*6.); }\n  else if (c.x < .5) { float d = length(q); hh = d < 1. ? sqrt(1. - d*d) : .32*exp(-(d - 1.)*7.); }")
# promo: on top of a sphere the flow and the waves calm down, so the dome reads as one glossy ball
rep("float calm = (1. - smoothstep(.3, .85, m) * .72) * (1. - .55*trl);", "float calm = (1. - smoothstep(.3, .85, m) * .72) * (1. - .55*trl); float sp = smoothstep(.9, 1.6, m);")
rep("(h - hx)*calm + (m - mx)*A - wxx*AW, (h - hy)*calm + (m - my)*A - wyy*AW", "(h - hx)*calm*(1. - .9*sp) + (m - mx)*A - wxx*AW*(1. - sp), (h - hy)*calm*(1. - .9*sp) + (m - my)*A - wyy*AW*(1. - sp)")
# promo (4K): the wave texture is coarse; read it with a smooth cubic B-spline so its slopes have no steps at high resolution
rep("float wav(vec2 fc){ return texture(WV, fc/R).r; }",
    "vec4 wvs(vec2 fc){ vec2 p = fc/R*WZ - .5, i = floor(p), f = p - i, f2 = f*f, f3 = f2*f;\n vec2 w0 = (1. - 3.*f + 3.*f2 - f3)/6., w1 = (4. - 6.*f2 + 3.*f3)/6., w2 = (1. + 3.*f + 3.*f2 - 3.*f3)/6., w3 = f3/6.;\n vec2 g0 = w0 + w1, g1 = w2 + w3, h0 = (i - 1. + w1/g0 + .5)/WZ, h1 = (i + 1. + w3/g1 + .5)/WZ;\n return g0.y*(g0.x*texture(WV, h0) + g1.x*texture(WV, vec2(h1.x, h0.y))) + g1.y*(g0.x*texture(WV, vec2(h0.x, h1.y)) + g1.x*texture(WV, h1)); }\nfloat wav(vec2 fc){ return wvs(fc).r; }")
rep("vec4 w0 = texture(WV, fw/R); wh = w0.r; trl = w0.a;", "vec4 w0 = wvs(fw); wh = w0.r; trl = w0.a;")
# promo (4K): at a sphere's steep rim the flow was bent so hard that the pattern tore into streaks; cap the bend
rep("   float k0 = 1.;\n", "   float k0 = 1.; { vec2 gg = vec2(gx, gy); gg *= min(1., .35/max(length(gg), 1e-4)); gx = gg.x; gy = gg.y; }\n")
# promo: rounded-box candies with real height (CP.x = 3 + corner roundness, CP.z = height): square pralines, round discs, bars
rep("  if (c.x > 1.5) { float d = length(q);", "  if (c.x > 2.5) { float r = c.x - 3.; vec2 q2 = abs(q) - (1. - r); float sd = length(max(q2, 0.)) + min(max(q2.x, q2.y), 0.) - r; float tt = clamp(-sd/.6, 0., 1.);\n         hh = sd < 0. ? c.z*(sqrt(max(1. - .8*(1. - tt)*(1. - tt), 0.)) - .4472) + .22 : .22*exp(-sd*8.); }\n  else if (c.x > 1.5) { float d = length(q);")
# promo: the title fades in out of the air and falls slower and from closer, so it does not pop in cut by the frame
rep("fade = Math.min(1, k / .35);", "fade = (q => q * q * (3 - 2 * q))(Math.min(1, k / 1.1));")
rep("Math.min(1, k / 1.05); lift = 1 - fl * fl;", "Math.min(1, k / 1.7); lift = 1 - fl * fl;")
rep("sc = 1 + .45 * lift;", "sc = 1 + .22 * lift;")
# promo (magnet teaser): the magnet cycle and its landing clock come from the page's timeline; a copper magnet ring glows in the field
rep("Math.min(.9999, Math.max(0, (t - (window.PROMO_MAG_T0 ?? t0)) / per)),", "(window.PROMO_MAGP ? window.PROMO_MAGP(t) : Math.min(.9999, Math.max(0, (t - (window.PROMO_MAG_T0 ?? t0)) / per))),")
rep("gl.uniform4f(uMX, FR, alpha, p >= .32 ? (p - .32) * per / 1000 : -1, lift);", "gl.uniform4f(uMX, FR, alpha, window.PROMO_MAGTAU ? window.PROMO_MAGTAU(t) : p >= .32 ? (p - .32) * per / 1000 : -1, lift); gl.uniform1f(gl.getUniformLocation(pr, 'MGL'), window.PROMO_MGL ? window.PROMO_MGL(t) : 0);")
rep("if (X.y < 0. && MX.x > 1.) sp *= MX.y;", "if (X.y < 0.) sp *= MX.y;")
rep("uniform vec4 MX;", "uniform float MGL; uniform vec4 MX;")
rep("  fs += gold*.12*exp(-rr*rr*9.);", "  { vec3 cu = vec3(.96, .5, .27); float RG = .5; fs += cu*MGL*(.5*exp(-sq((rr - RG)/.028)) + .14*exp(-sq((rr - RG)/.11)));\n    if (MX.z >= 0.) fs += cu*1.4*MGL*exp(-sq((rr - RG)/(.035 + .05*MX.z)))*exp(-MX.z*2.2); }\n  fs += gold*.12*exp(-rr*rr*9.);")
# promo (magnet teaser v2): no dark field, only a glowing copper ring in the chocolate (NOF); the page drives the ring size,
# presence, and how far the chocolate has closed over the candy (visible radius)
rep("uniform float MGL;", "uniform float MGL; uniform float NOF;")
rep("  cc = mix(cc, fs, inside);\n", """  if (NOF > .5) {
   vec3 cu = vec3(.96, .5, .27); float rp = length(dv)/MX.x;
   float g = MGL*(.85*exp(-sq((rp - 1.)/.04)) + .22*exp(-sq((rp - 1.)/.22)));
   if (MX.z >= 0.) g += 1.5*MGL*exp(-sq((rp - 1.)/(.05 + .1*MX.z)))*exp(-MX.z*2.)*step(0., MX.z);
   cc = cc*(1. - .3*MGL*exp(-sq((rp - 1.)/.1))) + cu*g;
   float sh2 = length((dv - vec2(1., -1.)*hs.x*(.06 + .5*MX.w))/(hs.x*(1. + .45*MX.w)));
   cc *= 1. - (.55 - .3*MX.w)*MX.y*min(1., W.x)*smoothstep(1.05, .55, sh2);
  } else {
  cc = mix(cc, fs, inside);
""")
rep("/* its shadow on the field */\n", "/* its shadow on the field */\n  }\n")
rep("const cr = p < .14 ? eo(p / .14) : p < .86 ? 1 : 1 - sm(.86, 1, p);", "const cr = window.PROMO_MAGCR ? window.PROMO_MAGCR(t) : p < .14 ? eo(p / .14) : p < .86 ? 1 : 1 - sm(.86, 1, p);")
rep("const s = scale, cx = (r.left + w / 2) * s, cy = (VH - r.top - r.height / 2) * s, FR = w * .5 * 1.75 * s * cr, i4 = sn * 4;", "const s = scale, cx = (r.left + w / 2) * s, cy = (VH - r.top - r.height / 2) * s, FR = w * .5 * 1.75 * s * (window.PROMO_FRK ? window.PROMO_FRK * Math.max(cr, .001) : cr), i4 = sn * 4;")
rep("sW.set([2, 1, 0, FR], i4);", "sW.set([window.PROMO_MAGVR ? window.PROMO_MAGVR(t) : 2, 1, 0, FR], i4); gl.uniform1f(gl.getUniformLocation(pr, 'NOF'), window.PROMO_FRK ? 1 : 0);")
# promo (magnet teaser): the copper title glows on the beat (TB.w = glow from the page): lit strokes and a warm halo
rep("   if (TA.x < 1.5) o.rgb = mix(o.rgb, tc, vis*TB.y);\n", "   if (TA.x < 1.5) o.rgb = mix(o.rgb, tc, vis*TB.y);\n   if (TA.x < 1.5 && TB.w > 0.) o.rgb += vec3(1., .5, .24)*TB.w*TB.y*(.55*vis*(.6 + .4*v.g) + .8*v.g*(1. - v.r));\n")
rep("gl.uniform4f(uTB, tLand > 0 ? (t - tLand) / 1000 : -1, fade, tMat, 0);", "gl.uniform4f(uTB, tLand > 0 ? (t - tLand) / 1000 : -1, fade, tMat, window.PROMO_TGL ? window.PROMO_TGL(t) : 0);")
# promo (box teaser): 12 candy slots instead of 3, each with its own copper magnet ring (RG: radius px, glow, seconds since
# landing), filled by the page (PROMO_SLOTS); foil candies fade in by presence; the foil texture array is loaded on request
rep("uniform vec4 SR[3]; uniform vec4 SW[3]; uniform vec4 SX[3]; uniform vec4 SU[3];", "uniform vec4 SR[12]; uniform vec4 SW[12]; uniform vec4 SX[12]; uniform vec4 SU[12]; uniform vec4 RG[12];")
rep(" for (int i = 0; i < 3; i++) {\n", " for (int i = 0; i < 12; i++) {\n")
rep(" for (int i = 0; i < 3; i++) { if (i >= SN) break; o.rgb = drop(", " for (int i = 0; i < 12; i++) { if (i >= SN) break; o.rgb = drop(")
rep("const sR = new Float32Array(12), sW = new Float32Array(12), sX = new Float32Array(12), sU = new Float32Array(12);", "const sR = new Float32Array(48), sW = new Float32Array(48), sX = new Float32Array(48), sU = new Float32Array(48), rG = new Float32Array(48);")
rep(" vec2 nd = dv/max(length(dv), 1e-3);\n", """ vec2 nd = dv/max(length(dv), 1e-3);
 if (RG[i].x > 0. && RG[i].y > 0.) {                 /* promo: a copper magnet ring glowing in the chocolate under this candy */
  vec3 cu = vec3(.96, .5, .27); float rp = length(dv)/RG[i].x, tz = RG[i].z;
  float g = RG[i].y*(.85*exp(-sq((rp - 1.)/.05)) + .22*exp(-sq((rp - 1.)/.25)));
  if (tz >= 0.) g += 1.5*RG[i].y*exp(-sq((rp - 1.)/(.06 + .12*tz)))*exp(-tz*2.2);
  cc = cc*(1. - .3*RG[i].y*exp(-sq((rp - 1.)/.12))) + cu*g;
 }
""")
rep("if (X.y < 0.) sp *= MX.y;", "if (X.y < 0.) sp *= MX.y; else sp *= clamp(X.w, 0., 1.);")
rep("  gl.uniform4fv(uSR, sR);", "  if (window.PROMO_SLOTS) { if (!faAsk) faLoad([...document.querySelectorAll('.promo-foil img')]); rG.fill(0); sn = faOn ? window.PROMO_SLOTS(sR, sW, sX, sU, rG, scale, VH, t, FU, faMap) : 0; gl.uniform4fv(gl.getUniformLocation(pr, 'RG'), rG); }\n  gl.uniform4fv(uSR, sR);")
# promo: the copper title can be an image (the owner's logo) instead of the h1's text
rep("  const node = [...tEl.childNodes].find(nd => nd.nodeType === 3); if (!node) return;", "  if (window.PROMO_TIMG) x.drawImage(window.PROMO_TIMG, tPad * k, tPad * k, r.width * k, r.height * k); else {\n  const node = [...tEl.childNodes].find(nd => nd.nodeType === 3); if (!node) return;")
rep("   for (const [wd, wx, wy] of words) x.strokeText(wd, wx, wy); x.globalCompositeOperation = 'source-over'; }\n", "   for (const [wd, wx, wy] of words) x.strokeText(wd, wx, wy); x.globalCompositeOperation = 'source-over'; }\n  }\n")
rep("   srcs.forEach((src, k) => faMap.set(src, k)); faOn = true;", "   srcs.forEach((src, k) => faMap.set(src, k)); faOn = true; window.PROMO_FAON = true;")
rep(" const FU = [.51, .51, .462, .462], rise = new Map();", " if (window.PROMO_SLOTS) faLoad([...document.querySelectorAll('.promo-foil img')]);\n const FU = [.51, .51, .462, .462], rise = new Map();")
(root / 'tools/promo/choco-promo.js').write_text(s)
print('ok')
