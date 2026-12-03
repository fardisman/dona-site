/* DONA — living chocolate background: a glossy molten surface that slowly swirls and smears,
   and follows the pointer. WebGL2 fragment shader, drawn at reduced resolution and upscaled. */
(function () {
 const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
 const cv = document.createElement('canvas');
 const gl = cv.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'low-power' });
 if (!gl) return;
 cv.id = 'choco'; cv.setAttribute('aria-hidden', 'true');
 const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
 const FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform float T; uniform vec3 M; uniform vec2 S;
uniform sampler2D LG; uniform vec4 LR; uniform float LP;
float lg(vec2 fc){ vec2 u = (fc - LR.xy) / LR.zw; if (LP <= 0. || u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return 0.; return texture(LG, vec2(u.x, 1. - u.y)).r; }
out vec4 o;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; mat2 r=mat2(.8,.6,-.6,.8); for(int k=0;k<4;k++){ v+=a*n(p); p=r*p*2.03+3.1; a*=.5; } return v; }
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
   float m0 = lg(fc0), gx = lg(fc0+vec2(px0,0.)) - lg(fc0-vec2(px0,0.)), gy = lg(fc0+vec2(0.,px0)) - lg(fc0-vec2(0.,px0));
   float k0 = min(LP,1.);
   pw -= vec2(gx, gy) * (.75 + .35*sin(T*.9)) * k0;                  /* flow bends around the shape */
   pw += vec2(-gy, gx) * 1.1 * k0 * (.6 + .4*sin(T*.7 + fc0.x*.004));   /* and swirls along its edges */
   pw += vec2(T*.05, -T*.02) * m0 * k0; }                              /* the sheet slides over the letters */
 float h = fbm(pw), hx = fbm(pw + vec2(e,0.)), hy = fbm(pw + vec2(0.,e));
 /* folds of melted chocolate: soft ridges where the flow piles up */
 /* DONA rises out of the chocolate: a rounded relief from the logo, the flow calms on top of it */
 vec2 fc = gl_FragCoord.xy; float px = max(1.5, R.y/450.);
 float m = lg(fc), mx = lg(fc + vec2(px,0.)), my = lg(fc + vec2(0.,px));
 float A = LP * 2.2 * e / (px/R.y) * .028;
 float calm = 1. - smoothstep(.1, .9, m) * .25 * min(LP, 1.);
 float wv = 7., sp = T*1.3;
 float rp = sin(m*wv - sp)*m*(1.-m)*4., rpx = sin(mx*wv - sp)*mx*(1.-mx)*4., rpy = sin(my*wv - sp)*my*(1.-my)*4.;
 float Ar = A*.07;
 vec3 N = normalize(vec3((h - hx)*calm + (m - mx)*A + (rp - rpx)*Ar, (h - hy)*calm + (m - my)*A + (rp - rpy)*Ar, e*1.1));
 vec3 L = normalize(vec3(-.45, .55, .7)), V = vec3(0,0,1), Hv = normalize(L+V);
 float dif = clamp(dot(N,L), 0., 1.);
 float spec = pow(clamp(dot(N,Hv),0.,1.), 60.) + .35*pow(clamp(dot(N,Hv),0.,1.), 220.);
 float sheen = pow(clamp(dot(N,Hv),0.,1.), 8.);
 float fres = pow(1. - clamp(N.z,0.,1.), 3.);
 vec3 dark = vec3(.16,.07,.032), milk = vec3(.52,.28,.14), cocoa = vec3(.32,.15,.07);
 vec3 col = mix(dark, cocoa, smoothstep(.25,.75,h));
 col = mix(col, milk, smoothstep(.62,.95,h)*.55 + q.x*.12);
 col *= 1. + smoothstep(.2,.95,m)*.10*min(LP,1.);   /* the stretched sheet catches a little more light */
 col *= .62 + .6*dif;
 col += vec3(1., .86, .72)*spec*.5 + vec3(.6,.34,.18)*sheen*.16 + vec3(.4,.22,.12)*fres*.12;
 /* keep text readable: deeper toward the edges and behind the page centre column */
 vec2 c = gl_FragCoord.xy/R - .5; col *= 1. - dot(c,c)*.45;
 col *= 1.02 - .14*exp(-c.x*c.x*14.);
 o = vec4(pow(col, vec3(.95)), 1.);
}`;
 const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(x); return x; };
 let pr;
 try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw 'link'; }
 catch (e) { console.warn('choco', e); return; }
 gl.useProgram(pr);
 const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
 const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
 const uLR = gl.getUniformLocation(pr, 'LR'), uLP = gl.getUniformLocation(pr, 'LP');
 const uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), uM = gl.getUniformLocation(pr, 'M'), uS = gl.getUniformLocation(pr, 'S');
 const small = innerWidth < 760 || (navigator.hardwareConcurrency || 4) <= 4;
 let scale = small ? .55 : Math.min(.85, 1.4 / (devicePixelRatio || 1)), W, H;
 const size = () => { W = cv.width = Math.max(2, Math.round(innerWidth * scale)); H = cv.height = Math.max(2, Math.round(innerHeight * scale)); gl.viewport(0, 0, W, H); gl.uniform2f(uR, W, H); };
 document.body.prepend(cv); document.documentElement.classList.add('has-choco');
 /* home page: the DONA wordmark is pressed up out of the chocolate as a rounded relief */
 let logoEl = null, lp0 = 0;
 const hl = document.querySelector('.hero h1 img');
 if (hl) {
  const im = new Image(); im.src = hl.currentSrc || hl.src;
  im.onload = () => {
   const w = 1600, pad = 260, h = Math.round(w * im.height / im.width), c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2;
   const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
   const layer = (b, a) => { x.filter = `blur(${b}px)`; x.globalAlpha = a; x.drawImage(im, pad, pad, w, h); };
   x.globalCompositeOperation = 'lighter'; layer(64, .4); layer(32, .35); layer(14, .3); x.filter = 'none'; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
   const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx);
   gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
   gl.uniform1i(gl.getUniformLocation(pr, 'LG'), 0);
   logoEl = hl; logoEl._pad = pad / w; lp0 = performance.now(); document.documentElement.classList.add('emboss');
  };
 } size(); addEventListener('resize', size);
 /* pointer: position eases toward the cursor, strength rises while moving and fades when still */
 let mx = innerWidth / 2, my = innerHeight / 2, tx = mx, ty = my, ms = 0, mt = 0;
 addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; mt = Math.min(1, mt + .25); }, { passive: true });
 let vis = true; document.addEventListener('visibilitychange', () => vis = !document.hidden);
 const t0 = performance.now(); let last = 0, slow = 0;
 function frame(t) {
  requestAnimationFrame(frame);
  if (!vis || t - last < 30) return;           /* ~30 fps is smooth for slow liquid */
  const dt = t - last; last = t;
  if (dt > 60 && ++slow > 20 && scale > .35) { scale -= .06; size(); slow = 0; }   /* weak device: drop resolution */
  mx += (tx - mx) * .12; my += (ty - my) * .12; mt *= .94; ms += (mt - ms) * .15;
  gl.uniform1f(uT, reduce ? 20 : (t - t0) / 1000);
  gl.uniform3f(uM, mx * scale, (innerHeight - my) * scale, ms);
  gl.uniform2f(uS, 0, scrollY * scale);
  if (logoEl) {
   const r = logoEl.getBoundingClientRect(), pw = r.width * logoEl._pad, k = (t - lp0 - 400) / 3200;
   const e = reduce ? 1 : k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);   /* rises with a soft overshoot */
   gl.uniform4f(uLR, (r.left - pw) * scale, (innerHeight - r.bottom - pw) * scale, (r.width + 2 * pw) * scale, (r.height + 2 * pw) * scale);
   gl.uniform1f(uLP, Math.max(0, e) * (1 + .12 * Math.sin((t - lp0) / 650) + .05 * Math.sin((t - lp0) / 260)));
  } else gl.uniform1f(uLP, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (reduce) vis = false;                      /* reduced motion: one still frame */
 }
 requestAnimationFrame(frame);
})();
