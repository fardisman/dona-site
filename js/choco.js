/* DONA — living chocolate background: a glossy molten surface that slowly swirls and smears,
   and follows the pointer. WebGL2 fragment shader, drawn at reduced resolution and upscaled. */
(function () {
 const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
 const cv = document.createElement('canvas');
 const gl = cv.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'low-power' });
 if (!gl) { document.documentElement.classList.remove('pre-choco'); return; }
 cv.id = 'choco'; cv.setAttribute('aria-hidden', 'true');
 const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
 const PHONE = innerWidth < 760;   /* phones: one octave less in the flow, so they can afford full resolution */
 const FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform float T; uniform vec3 M; uniform vec2 S;
uniform sampler2D LG; uniform vec4 LR; uniform float LP; uniform float MF;
uniform vec4 CB[20]; uniform vec4 CP[20]; uniform int CN;
uniform vec4 MG; uniform float MGT;
uniform sampler2D MS; uniform vec4 MGR; uniform vec4 MGW; uniform vec4 MGC;
/* integer hash: stays exact however long the page is open (float hashes drift into visible blocks over time) */
float h21(vec2 p){ p = mod(p, 1024.); p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }   /* cell ids wrapped: stays exact however long the page is open */
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
/* the DONA wordmark under the chocolate; MF melts it: columns sag downward like drips and the relief sinks */
float lg(vec2 fc){
 if (LP <= 0.) return 0.;
 vec2 u = (fc - LR.xy) / LR.zw;
 float sag = MF*MF*(.25 + .95*n(vec2(u.x*7.3, 2.1)) + .5*n(vec2(u.x*23., 5.7)))*1.1;
 u.y += sag; u.x += MF*.012*sin(u.y*18. + T*1.3);
 if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return 0.;
 float win = smoothstep(0.,.07,u.x)*smoothstep(1.,.93,u.x)*smoothstep(0.,.14,u.y)*smoothstep(1.,.86,u.y);   /* fades to nothing before the edge of its box: no visible frame */
 return texture(LG, vec2(u.x, 1. - u.y)).r * win * (1. - MF) * LP;
}
/* candies pressing up out of the chocolate (home collections): round domes and soft pillows, with a meniscus around them */
float candy(vec2 fc){
 float hmax = 0.;
 for (int i = 0; i < 20; i++) {
  if (i >= CN) break;
  vec4 b = CB[i], c = CP[i];
  vec2 q = (fc - b.xy) / b.zw;
  if (abs(q.x) > 1.8 || abs(q.y) > 3.2 || c.y <= 0.) continue;
  q.y += c.w * c.w * (.55 + .9*n(vec2(q.x*2.7 + float(i)*3.1, 4.2)));   /* melting: drips run downward */
  float hh;
  if (c.x < .5) { float d = length(q); hh = d < 1. ? sqrt(1. - d*d) : .32*exp(-(d - 1.)*7.); }
  else { float r = c.z; vec2 q2 = abs(q) - (1. - r); float sd = length(max(q2, 0.)) + min(max(q2.x, q2.y), 0.) - r;
         hh = sd < 0. ? pow(clamp(-sd/.45, 0., 1.), .5)*.9 + .1 : .32*exp(-sd*7.); }
  hmax = max(hmax, hh * c.y * (1. - c.w));
 }
 return hmax;
}
/* the magnet candy drops into the chocolate and is lifted out again: a dent with a lip while it rests,
   a strand of chocolate pulled up as it leaves, and rings running outward when it lands */
float mag(vec2 fc){
 if (MG.z <= 0.) return 0.;
 vec2 q = (fc - MG.xy) / MG.z; q.y *= 3.1; float d = length(q), L = MG.w;
 float rest = 1. - smoothstep(0., .25, L);
 float h = rest * (.6*exp(-abs(d - 1.)*4.5) - .25*exp(-d*d*2.));
 float pull = smoothstep(0., .12, L) * (1. - smoothstep(.12, .45, L));
 h += pull * .55 * exp(-d*d*4.);
 float tau = MGT, ring = tau * 2.4 + .9;
 h += .42 * exp(-tau*1.1) * sin((d - ring)*8.) * exp(-(d - ring)*(d - ring)*1.4) * step(.0, tau);
 return h * smoothstep(3.2, 2.2, d);
}
float obj(vec2 fc){ return max(lg(fc), CN > 0 ? candy(fc) : 0.) + mag(fc); }
out vec4 o;
float fbm(vec2 p){ float v=0., a=.5; mat2 r=mat2(.8,.6,-.6,.8); for(int k=0;k<${PHONE ? 3 : 4};k++){ v+=a*n(p); p=r*p*2.03+3.1; a*=.5; } return v; }
void main(){
 vec2 uv = gl_FragCoord.xy / R.y;
 vec2 p = uv*.8 + vec2(0., S.y*.00035);            /* the surface drifts gently as the page scrolls */
 /* pointer smears the chocolate: a soft swirl that fades after the pointer stops */
 vec2 d = p - (M.xy/R.y*.8 + vec2(0., S.y*.00035)); float w = exp(-dot(d,d)*9.)*M.z;
 p += vec2(-d.y, d.x)*w*1.4 + d*w*.3;
 float t = T*.07;
 vec2 q = vec2(fbm(p + vec2(0., t)), fbm(p + vec2(5.2, 1.3) - t*.8));
 vec2 r = vec2(fbm(p + 3.6*q + vec2(1.7, 9.2) + t*1.3), fbm(p + 3.6*q + vec2(8.3, 2.8) - t*1.1));
 vec2 pw = p + 3.2*r; float e = 1.6/R.y;
 { vec2 fc0 = gl_FragCoord.xy; float px0 = max(1., R.y/700.)*3.;
   float m0 = obj(fc0), gx = obj(fc0+vec2(px0,0.)) - obj(fc0-vec2(px0,0.)), gy = obj(fc0+vec2(0.,px0)) - obj(fc0-vec2(0.,px0));
   float k0 = 1.;
   pw -= vec2(gx, gy) * (.75 + .35*sin(T*.9)) * k0;                  /* flow bends around the shape */
   pw += vec2(-gy, gx) * .6 * k0 * (.6 + .4*sin(T*.7 + fc0.x*.004));   /* and swirls along its edges */
   pw += vec2(sin(T*.31), cos(T*.23)) * .35 * m0; }                       /* the sheet slides back and forth over the shapes (bounded, never drifts away) */
 float h = fbm(pw), hx = fbm(pw + vec2(e,0.)), hy = fbm(pw + vec2(0.,e));
 /* folds of melted chocolate: soft ridges where the flow piles up */
 /* DONA rises out of the chocolate: a rounded relief from the logo, the flow calms on top of it */
 vec2 fc = gl_FragCoord.xy; float px = max(1.5, R.y/520.);
 float m = obj(fc), mx = m + .5*(obj(fc + vec2(px,0.)) - obj(fc - vec2(px,0.))), my = m + .5*(obj(fc + vec2(0.,px)) - obj(fc - vec2(0.,px)));   /* central differences: smooth, no stair-steps */
 /* thick, inflated chocolate letters standing out of the pool, coated by the same glossy flow */
 float A = 5.5 * e;
 float calm = 1. - smoothstep(.3, .85, m) * .72;
 vec3 N = normalize(vec3((h - hx)*calm + (m - mx)*A, (h - hy)*calm + (m - my)*A, e*1.1));
 vec3 L = normalize(vec3(-.45, .55, .7)), V = vec3(0,0,1), Hv = normalize(L+V);
 float dif = clamp(dot(N,L), 0., 1.);
 float msh = obj(fc + vec2(.45,-.55)*px*9.), sh = clamp((msh - m)*2.6, 0., 1.);   /* letters cast a soft shadow on the pool */
 float spec = pow(clamp(dot(N,Hv),0.,1.), 60.) + .25*pow(clamp(dot(N,Hv),0.,1.), 140.) + smoothstep(.3,.9,m)*.6*pow(clamp(dot(N,Hv),0.,1.), 30.);
 float sheen = pow(clamp(dot(N,Hv),0.,1.), 8.);
 float fres = pow(1. - clamp(N.z,0.,1.), 3.);
 vec3 dark = vec3(.16,.07,.032), milk = vec3(.52,.28,.14), cocoa = vec3(.32,.15,.07);
 vec3 col = mix(dark, cocoa, smoothstep(.25,.75,h));
 col = mix(col, milk, smoothstep(.62,.95,h)*.55 + q.x*.12);
 col = mix(col, col*1.18 + vec3(.04,.015,0.), smoothstep(.3,.9,m));
 col *= 1. - .5*sh;
 col *= .62 + .6*dif;
 col += vec3(1., .86, .72)*spec*.5 + vec3(.6,.34,.18)*sheen*.16 + vec3(.4,.22,.12)*fres*.12;
 /* keep text readable: deeper toward the edges and behind the page centre column */
 vec2 c = gl_FragCoord.xy/R - .5; col *= 1. - dot(c,c)*.45;
 col *= 1.02 - .14*exp(-c.x*c.x*14.);
 o = vec4(pow(col, vec3(.95)), 1.);
 /* magnet candy, drawn here so the chocolate really holds it: the pool covers its lower part along a curved,
    glossy meniscus, reflects it, keeps a film on the foil when it is lifted, and pulls a strand after it */
 if (MGR.z > 0.) {
  vec2 f = gl_FragCoord.xy;
  float ex = MGW.x, py = MGW.y, rx = MGW.z, rr = MGW.w, K = .32, H = MGR.w, lift = max(MG.w, 0.);
  if (f.x > MGR.x - rr*.4 && f.x < MGR.x + MGR.z + rr*.4 && f.y > py - H*1.05 && f.y < MGR.y + H + 2.) {
   vec3 cc = o.rgb;
   float kk = smoothstep(0., rr*.3, rx);                                  /* 1 while the candy touches the chocolate */
   float u = (f.x - ex) / max(rx, 1.);
   float yw = py - rx*K*sqrt(max(0., 1. - u*u));                         /* front arc of the contact ellipse */
   float ym = yw + H*(.012 + .009*(.5 + .5*sin(u*6.5 + T*1.6)))*kk*smoothstep(1., .55, abs(u));   /* chocolate creeps up the foil */
   /* soft shadow of the lifted candy on the pool, widening as it rises */
   vec2 sd = (f - vec2(ex + rr*.1, py - rr*K*.3)) / (vec2(rr, rr*K*1.4) * (1. + .8*lift));
   cc *= 1. - (.1 + .38*smoothstep(0., .35, lift)) / (1. + 1.2*lift) * exp(-dot(sd, sd)*1.4);
   /* reflection in the glossy pool: what is above the surface, mirrored, rippled, fading with depth */
   float dr = py - f.y;
   if (dr > 0.) {
    float rip = sin(dr/(H*.03) - T*2.3)*H*.006*(1. + .6*exp(-MGT*1.2));
    vec2 rs = vec2(f.x + rip - MGR.x, 2.*py - f.y - MGR.y) / MGR.zw;
    if (rs.x > 0. && rs.y > 0. && rs.x < 1. && rs.y < 1.) {
     vec4 rc = texture(MS, vec2(rs.x, 1. - rs.y));
     cc += rc.rgb * vec3(.78, .52, .33) * .4 * exp(-dr/(H*.3)) * smoothstep(ym - 1., ym + 2., 2.*py - f.y) * step(f.y, ym);
    }
   }
   /* a strand of chocolate follows the candy out, necks and lets go */
   float yb = MGR.y + H*.012, y0 = py - rr*K*.75, gap = yb - y0;
   if (MGC.z > 0. && gap > 0. && f.y > y0 - 3. && f.y < yb + 3.) {
    float st = gap/(H*.26), t = clamp((f.y - y0)/gap, 0., 1.);
    float wd = rr*.25*(1. - .62*min(st, 1.))*(.34 + .66*pow(abs(t*2. - 1.), 1.5)) + 1.5;
    float dx = (f.x - ex - sin(t*3. + T*1.3)*rr*.025*st) / wd;
    float cov = smoothstep(1., .75, abs(dx)) * smoothstep(1., .82, st) * MGC.z;
    float nz = sqrt(max(0., 1. - dx*dx));
    vec3 scol = vec3(.16, .07, .033)*(.55 + .85*nz) + vec3(1., .86, .7)*.5*exp(-pow((dx + .4)/.17, 2.));
    cc = mix(cc, scol, cov);
   }
   /* the candy itself */
   vec2 su = (f - MGR.xy) / MGR.zw;
   if (su.x > 0. && su.y > 0. && su.x < 1. && su.y < 1.) {
    vec4 s = texture(MS, vec2(su.x, 1. - su.y));
    if (s.a > .003) {
     vec3 c = s.rgb / s.a;
     float k = exp(-max(f.y - ym, 0.)/(H*.075)) * kk;                    /* warm brown bounce + occlusion at the chocolate line */
     c *= mix(vec3(1.), vec3(.5, .32, .19), .62*k);
     /* chocolate film left on the foil, sliding down after it leaves the pool */
     float uf = clamp((f.x - ex)/rr, -1., 1.);
     float dr2 = 1. - MGC.y;                                              /* how far it has drained */
     float streak = pow(abs(sin(uf*5.7 + 1.1)), 5.) * .7 + .3*n(vec2(uf*9. + 2., 4.1));
     float fl = MGR.y + H*MGC.x - rr*K*sqrt(1. - uf*uf) - H*.11*dr2*(1. - streak);   /* drains unevenly: streaks stay higher */
     float film = MGC.y * smoothstep(fl + 1.5, fl - H*.035, f.y) * (.75 + .25*smoothstep(fl - H*.03, fl - H*.12, f.y));
     float lu = dot(c, vec3(.3, .55, .15));
     vec3 fc2 = mix(vec3(.1, .045, .022), vec3(.44, .23, .11), smoothstep(.12, .85, lu)) + vec3(1., .86, .7)*.75*pow(lu, 5.);
     c = mix(c, fc2, film*.93);
     cc += vec3(1., .86, .7)*.3*exp(-pow((ym - f.y - 1.6)/1.3, 2.))*s.a*kk;   /* glossy meniscus line */
     cc = mix(cc, c, s.a * smoothstep(ym - 1., ym + 1., f.y));
    }
   }
   o.rgb = cc;
  }
 }
}`;
 const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(x); return x; };
 let pr;
 try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw 'link'; }
 catch (e) { console.warn('choco', e); document.documentElement.classList.remove('pre-choco'); return; }
 gl.useProgram(pr);
 const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
 const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
 const uLR = gl.getUniformLocation(pr, 'LR'), uLP = gl.getUniformLocation(pr, 'LP'), uMF = gl.getUniformLocation(pr, 'MF');
 const uCB = gl.getUniformLocation(pr, 'CB'), uCP = gl.getUniformLocation(pr, 'CP'), uCN = gl.getUniformLocation(pr, 'CN');
 const uMG = gl.getUniformLocation(pr, 'MG'), uMGT = gl.getUniformLocation(pr, 'MGT');
 let mgLand = -1e9, mgPrevL = 1;
 const uMGR = gl.getUniformLocation(pr, 'MGR'), uMGW = gl.getUniformLocation(pr, 'MGW'), uMGC = gl.getUniformLocation(pr, 'MGC');
 gl.uniform1i(gl.getUniformLocation(pr, 'MS'), 1);
 /* the magnet candy is drawn by the shader (so the chocolate can hold it); the <img> stays for layout and as the fallback */
 const mgEl = document.querySelector('.magnet img');
 let mgOn = false, mgAsp = 489 / 520;
 if (mgEl) {
  const im = new Image(); im.src = mgEl.getAttribute('src');
  im.onload = () => {
   const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tx);
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
   gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
   gl.activeTexture(gl.TEXTURE0);
   mgAsp = im.height / im.width; mgOn = true; mgEl.classList.add('mg-gl'); mgEl.parentElement.classList.add('gl');
   if (reduce) { vis = true; }
  };
 }
 const MAXC = 20, cbA = new Float32Array(MAXC * 4), cpA = new Float32Array(MAXC * 4);
 const uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), uM = gl.getUniformLocation(pr, 'M'), uS = gl.getUniformLocation(pr, 'S');
 const small = innerWidth < 760 || (navigator.hardwareConcurrency || 4) <= 4;
 const DPR = devicePixelRatio || 1;
 let scale = PHONE ? Math.min(2, DPR) : small ? Math.min(1.4, DPR) : Math.min(1.6, DPR), W, H;
 const FLOOR = PHONE ? 1.1 : .8;   /* render at (close to) device resolution so nothing looks pixelated */
 const size = () => { W = cv.width = Math.max(2, Math.round(innerWidth * scale)); H = cv.height = Math.max(2, Math.round(innerHeight * scale)); gl.viewport(0, 0, W, H); gl.uniform2f(uR, W, H); };
 document.body.prepend(cv); document.documentElement.classList.add('has-choco');
 /* home page: the DONA wordmark is pressed up out of the chocolate as a rounded relief */
 let logoEl = null, lp0 = 0;
 const hl = document.querySelector('.hero h1 img');
 if (hl) {
  const im = new Image(); im.src = '/assets/logo-height.png?v=34';   /* inflated height map of the owner's DONA wordmark (hi/lo bytes in R/G) */
  im.onload = () => {
   /* decode the 16-bit height (hi byte in R, lo byte in G) to floats once, then resample to the size it is drawn at:
      filtering whole heights (not bytes) and matching the screen size keeps the letters perfectly smooth */
   const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
   const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
   const px = x.getImageData(0, 0, c.width, c.height).data, FW = c.width, FH = c.height, full = new Float32Array(FW * FH);
   for (let i = 0, j = 0; i < full.length; i++, j += 4) full[i] = (px[j] * 256 + px[j + 1]) / 65535;
   const tx = gl.createTexture();
   const upload = () => {
    const r = hl.getBoundingClientRect(), want = Math.max(64, r.width * scale * (1 + 2 * 220 / 1800) * 1.5);
    const f = Math.max(1, Math.floor(FW / want)), w = Math.floor(FW / f), h = Math.floor(FH / f), out = new Float32Array(w * h), k = 1 / (f * f);
    for (let y = 0; y < h; y++) for (let x2 = 0; x2 < w; x2++) { let sum = 0; for (let dy = 0; dy < f; dy++) { const row = (y * f + dy) * FW + x2 * f; for (let dx = 0; dx < f; dx++) sum += full[row + dx]; } out[y * w + x2] = sum * k; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, out);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
   };
   upload(); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(upload, 300); });
   gl.uniform1i(gl.getUniformLocation(pr, 'LG'), 0);
   logoEl = hl; logoEl._px = 220 / 1800; logoEl._py = 220 / 296; lp0 = performance.now(); document.documentElement.classList.add('emboss');
  };
 } size(); addEventListener('resize', size);
 /* candies rising out of the chocolate: each one first lifts the chocolate as a bulge, then breaks through it (the photo is revealed),
    and settles half-sunk with a little meniscus around it */
 let emerging = [];
 const SHAPE = src => /lh-sq|lsp-sq/.test(src) ? [1, .32] : /lh-br|lsp-br/.test(src) ? [1, .45] : [0, 0];
 window.DONA_CHOCO = {
  /* front collection rises out of the chocolate; the others wait beside it, half-sunk */
  emerge(imgs, waiting) {
   const now = performance.now();
   const many = imgs.length > 6, front = [...imgs].slice(0, MAXC).map((el, i) => {
    el.classList.remove('emerge', 'wait'); el.classList.add('sunk'); void el.offsetWidth;
    const at = now + 450 + i * (many ? 75 : 140); el.style.setProperty('--rd', ((at - now + 950) / 1000) + 's'); el.classList.add('emerge');
    return { el, at, shape: SHAPE(el.getAttribute('src') || '') };
   });
   const prevFront = new Set(emerging.filter(c => !c.wait).map(c => c.el));
   const back = [...(waiting || [])].slice(0, MAXC - front.length).map(el => {
    el.classList.remove('emerge', 'sunk'); el.classList.add('wait');
    /* the collection that just left the front sinks back into the chocolate instead of jumping */
    return { el, wait: true, from: prevFront.has(el) ? now : 0, shape: SHAPE(el.getAttribute('src') || '') };
   });
   emerging = front.concat(back);
  }
 };
 const setEl = document.querySelector('.lsduo .lsset');
 if (setEl && 'IntersectionObserver' in window && !reduce) {
  setEl.querySelectorAll('.lp').forEach(el => el.classList.add('sunk'));
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { window.DONA_CHOCO.emerge(setEl.querySelectorAll('.lp')); io.disconnect(); } }, { threshold: .3 });
  io.observe(setEl);
 }
 const prog = k => { if (k <= 0) return 0; if (k < 1.05) return 1 - Math.pow(1 - k / 1.05, 3); const u = Math.min(1, (k - 1.05) / .9); return 1 - .55 * u * u * (3 - 2 * u); };
 /* pointer: position eases toward the cursor, strength rises while moving and fades when still */
 let mx = innerWidth / 2, my = innerHeight / 2, tx = mx, ty = my, ms = 0, mt = 0;
 addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; mt = Math.min(1, mt + .25); }, { passive: true });
 let vis = true; document.addEventListener('visibilitychange', () => vis = !document.hidden);
 const t0 = performance.now(); let last = 0, slow = 0;
 function frame(t) {
  requestAnimationFrame(frame);
  if (!vis || t - last < 30) return;           /* ~30 fps is smooth for slow liquid */
  const dt = t - last; last = t;
  /* weak device: step resolution down only after a sustained run of slow frames (single hiccups are forgiven) */
  if (t - t0 > 2500) { if (dt > 58) slow++; else slow = Math.max(0, slow - 2); if (slow > 25 && scale > FLOOR) { scale = Math.max(FLOOR, scale - .15); size(); slow = 0; } }
  mx += (tx - mx) * .12; my += (ty - my) * .12; mt *= .94; ms += (mt - ms) * .15;
  gl.uniform1f(uT, reduce ? 20 : (t - t0) / 1000);
  gl.uniform3f(uM, mx * scale, (innerHeight - my) * scale, ms);
  gl.uniform2f(uS, 0, scrollY * scale);
  if (logoEl) {
   const r = logoEl.getBoundingClientRect(), pw = r.width * logoEl._px, ph = r.height * logoEl._py, k = (t - lp0 - 300) / 2600;
   const e = reduce ? 1 : k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);   /* rises with a soft overshoot */
   gl.uniform4f(uLR, (r.left - pw) * scale, (innerHeight - r.bottom - ph) * scale, (r.width + 2 * pw) * scale, (r.height + 2 * ph) * scale);
   gl.uniform1f(uLP, Math.max(0, e) * (1 + .06 * Math.sin((t - lp0) / 700)));
  } else gl.uniform1f(uLP, 0);
  /* scrolling melts the logo */
  gl.uniform1f(uMF, logoEl ? Math.min(1, Math.max(0, scrollY / (innerHeight * .65))) : 0);
  let cn = 0;
  for (const c of emerging) {
   if (cn >= MAXC) break;
   const r = c.el.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50 || !r.width) continue;
   const ins = .07, k = (t - (c.at || 0)) / 1000;
   let pv = reduce ? .45 : prog(k);
   if (c.wait) { const u = c.from ? Math.min(1, (t - c.from) / 900) : 1; pv = .45 + (.3 - .45) * u; }   /* waiting: low, half-sunk */
   const w = r.width * (1 - 2 * ins), h = r.height * (1 - 2 * ins), cx = r.left + r.width * (.5 + .015), cy = r.top + r.height * (.5 + .02);
   cbA.set([cx * scale, (innerHeight - cy) * scale, w / 2 * scale, h / 2 * scale], cn * 4);
   cpA.set([c.shape[0], pv, c.shape[1], 0], cn * 4); cn++;
  }
  const stages = document.getElementsByClassName('vstage');   /* HIGH-END candies are rendered after this script runs */
  if (stages.length && !document.documentElement.classList.contains('he-melt')) document.documentElement.classList.add('he-melt');
  for (const st of stages) {
   if (cn >= MAXC) break;
   const img = st.querySelector('.cut3d:not(.hide) img') || st.querySelector('.spin img');
   const r = img.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80 || !r.width) continue;
   const y = (r.top + r.height / 2) / innerHeight;
   const en = Math.min(1, Math.max(0, (1.02 - y) / .38)), ml = Math.min(1, Math.max(0, (.3 - y) / .38));
   const rv = Math.min(1, Math.max(0, (en - .42) / .5));
   const bump = en < .42 ? en / .42 : 1 - .55 * rv * rv * (3 - 2 * rv);
   img.style.setProperty('--em', rv.toFixed(3)); img.style.setProperty('--ml', ml.toFixed(3));
   /* the drawn candy inside the contained image */
   const nw = img.naturalWidth || 4, nh = img.naturalHeight || 3, k = Math.min(r.width / nw, r.height / nh), w = nw * k, h = nh * k;
   const cut = img.closest('.cut3d') !== null, ix = cut ? .04 : .1, iy = cut ? .05 : .12;
   const cx = r.left + r.width / 2, cy = r.top + r.height / 2 + h * (cut ? .04 : .1);
   cbA.set([cx * scale, (innerHeight - cy) * scale, w * (.5 - ix) * scale, h * (.5 - iy) * scale], cn * 4);
   cpA.set([0, reduce ? .45 : bump, 0, ml], cn * 4); cn++;
  }
  gl.uniform4fv(uCB, cbA); gl.uniform4fv(uCP, cpA); gl.uniform1i(uCN, cn);
  /* magnet candy: lifted out of the chocolate, held, dropped back in, rests half-sunk, again */
  if (mgEl) {
   const r = mgEl.getBoundingClientRect();
   if (r.bottom > -40 && r.top < innerHeight + 40 && r.width) {
    const ph = reduce ? .85 : ((t - t0) / 4200) % 1;
    const eo = x => 1 - Math.pow(1 - x, 3), ei = x => x * x * x, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    let L = ph < .3 ? eo(ph / .3) : ph < .45 ? 1 : ph < .58 ? 1 - ei((ph - .45) / .13) : 0;
    if (ph >= .58 && ph < .66) L = -.07 * Math.sin((ph - .58) / .08 * Math.PI);   /* lands a touch deep, springs back */
    if (mgPrevL > .05 && L <= .05) mgLand = t;
    mgPrevL = L;
    const lift = Math.max(0, L), REST = .3;                       /* share of the candy under the chocolate while it rests */
    const w = r.width, h = w * mgAsp, baseTop = r.top + (r.height - h) / 2;
    const top = baseTop - lift * .44 * h + (L < 0 ? -L * .5 * h : 0);
    const pool = baseTop + h * (1 - REST);                         /* screen y of the chocolate surface at the candy */
    const v = (top + h - pool) / h;                                /* how much of the candy is under it now */
    const half = v > 0 && v < 1 ? .5 * w * Math.sqrt(1 - (2 * v - 1) ** 2) * .97 : 0, rest = .5 * w * Math.sqrt(1 - (2 * REST - 1) ** 2) * .97;
    const s = scale, ex = (r.left + w / 2) * s, py = (innerHeight - pool) * s;
    gl.uniform4f(uMG, ex, py, rest * s, lift);
    gl.uniform1f(uMGT, (t - mgLand) / 1000);
    if (mgOn) {
     gl.uniform4f(uMGR, r.left * s, (innerHeight - top - h) * s, w * s, h * s);
     gl.uniform4f(uMGW, ex, py, half * s, rest * s);
     const going = ph < .58;                                       /* film slides down the foil while it is out */
     gl.uniform4f(uMGC, going ? REST - .17 * sm(.04, .5, ph) : REST, going ? 1 - .45 * sm(.08, .5, ph) : 1, ph < .4 ? 1 : 0, 0);
    } else gl.uniform4f(uMGR, 0, 0, 0, 0);
   } else { gl.uniform4f(uMG, 0, 0, 0, 0); gl.uniform4f(uMGR, 0, 0, 0, 0); }
  } else { gl.uniform4f(uMG, 0, 0, 0, 0); gl.uniform4f(uMGR, 0, 0, 0, 0); }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (reduce) vis = false;                      /* reduced motion: one still frame */
 }
 requestAnimationFrame(frame);
})();
