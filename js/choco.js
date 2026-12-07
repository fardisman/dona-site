/* DONA — living chocolate background: a glossy molten surface that slowly swirls and smears,
   and follows the pointer. WebGL2 fragment shader, drawn at reduced resolution and upscaled. */
(function () {
 const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
 const cv = document.createElement('canvas');
 /* software rendering (no GPU, or hardware acceleration switched off: weak PCs, some Yandex/Chrome setups) would crawl:
    then the page stays plain. ?gl=sw forces it on for testing */
 const sw = /[?&]gl=sw/.test(location.search);
 const gl = cv.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !sw });
 if (!gl) { document.documentElement.classList.remove('pre-choco'); return; }
 cv.id = 'choco'; cv.setAttribute('aria-hidden', 'true');
 const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
 const PHONE = innerWidth < 760;
 /* VH: height of the canvas = the large viewport. On phones the browser toolbar slides in and out while scrolling;
    measuring against this fixed height (not innerHeight) means nothing is resized or rebuilt mid-scroll */
 let VH = innerHeight;
 let lastW = innerWidth; const wCbs = []; const onW = fn => wCbs.push(fn);
 addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; wCbs.forEach(fn => fn()); });   /* phones: one octave less in the flow, so they can afford full resolution */
 const FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform float T; uniform vec3 M; uniform vec2 S;
uniform sampler2D LG; uniform vec4 LR; uniform float LP; uniform float MF;
uniform vec4 CB[20]; uniform vec4 CP[20]; uniform int CN;
precision highp sampler2DArray;
uniform sampler2D MS; uniform sampler2DArray FA;
/* up to 3 candies drawn into the chocolate (magnet + foil candies): SR ellipse centre/half size, SW (visible radius, film edge,
   film amount, rest radius), SX (lift, texture layer or -1 for the magnet sprite, seconds since landing, presence), SU ellipse in the image */
uniform sampler2D TX; uniform vec4 TR; uniform vec4 TA; uniform vec4 TB;
uniform sampler2D HM; uniform float HMon;   /* page headings pressed into the chocolate: R = letters (softened), G = wider halo */
uniform vec4 MX;   /* magnet: cleared field radius (px), candy opacity, seconds since it landed, height while falling */
uniform vec4 SR[3]; uniform vec4 SW[3]; uniform vec4 SX[3]; uniform vec4 SU[3]; uniform int SN;
/* living surface: a low-res wave simulation run by this same shader (MODE 1) into a float texture WV:
   R = surface height, G = previous height, B = last frame's object height, A = glossy trail left behind.
   Anything that moves through the chocolate (logo, candies, titles, headings while scrolling, the pointer) pushes it. */
uniform sampler2D WV; uniform vec2 WZ; uniform int MODE; uniform vec4 MP; uniform float WON;
/* integer hash: stays exact however long the page is open (float hashes drift into visible blocks over time) */
float h21(vec2 p){ p = mod(p, 1024.); p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }   /* cell ids wrapped: stays exact however long the page is open */
float sq(float x){ return x*x; }   /* pow() of a negative number is undefined (black in Safari) */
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
 float hs = 0.;
 for (int i = 0; i < 3; i++) {
  if (i >= SN) break;
  float R0 = SW[i].w; if (R0 <= 0.) continue;
  vec2 q = (fc - SR[i].xy) / R0; q.y *= 1.05; float d = length(q), L = SX[i].x;
  if (d > 3.3) continue;
  float rest = 1. - smoothstep(0., .25, L);
  float h = rest * (.6*exp(-abs(d - 1.)*4.5) - .25*exp(-d*d*2.));
  float pull = smoothstep(0., .12, L) * (1. - smoothstep(.12, .45, L));
  h += pull * .55 * exp(-d*d*4.);
  float tau = SX[i].z, ring = tau * 2.4 + .9;
  h += .42 * exp(-tau*1.1) * sin((d - ring)*8.) * exp(-(d - ring)*(d - ring)*1.4) * step(.0, tau);
  hs += h * smoothstep(3.2, 2.2, d) * SX[i].w;
 }
 return hs;
}
/* one candy seen from above: rises toward us out of the chocolate and sinks back into the depth, the chocolate closing in
   from the edge to the centre, with a glossy rim, a cast shadow and a film that drains off the foil */
vec3 drop(vec3 cc, vec2 f, int i){
 vec4 RR = SR[i], W = SW[i], X = SX[i], U = SU[i];
 vec2 hs = RR.zw, dv = f - RR.xy;
 if (hs.x <= 0. || abs(dv.x) > hs.x*2.4 || abs(dv.y) > hs.y*2.4) return cc;
 float lift = max(X.x, 0.), aa = 1.3/hs.x;
 float an = atan(dv.y, dv.x), dd = length(dv/hs);
 vec2 nd = dv/max(length(dv), 1e-3);
 if (X.y < 0. && MX.x > 1.) {
  /* the magnet pushes the chocolate aside: a clean, dark magnetic field opens up, with filings drawn by the field lines */
  float rr = length(dv)/MX.x;
  float edge = rr + .03*sin(an*7. + T*1.3) + .025*n(vec2(an*2.5 + 4., T*.35));
  float inside = smoothstep(1., .975, edge);
  vec3 gold = vec3(.86, .63, .34);
  vec3 fs = vec3(.075, .058, .05)*(1.15 - .55*rr*rr);
  float rad = pow(abs(sin(an*54. + 1.8*n(vec2(an*5., rr*3.)))), 22.)*smoothstep(.12, .45, rr)*(1. - smoothstep(.7, 1., rr));
  float ring = pow(abs(sin(rr*28. - T*.6)), 16.)*smoothstep(.1, .35, rr);
  fs += gold*(.22*rad + .025*ring)*(1. - .45*rr);
  fs += gold*.12*exp(-rr*rr*9.);                                         /* faint glow at the pole */
  if (MX.z >= 0.) { float pr = .25 + MX.z*.9; fs += gold*.7*exp(-sq((rr - pr)/.045))*exp(-MX.z*1.4); }   /* field pulses as the candy lands */
  float shd = length((dv - vec2(1., -1.)*hs.x*(.06 + .5*MX.w))/(hs.x*(1. + .45*MX.w)));
  fs *= 1. - (.62 - .3*MX.w)*MX.y*smoothstep(1.05, .55, shd);             /* candy's shadow: wide and soft while it falls */
  cc = mix(cc, fs, inside);
  cc += vec3(1., .86, .7)*.4*exp(-sq((edge - 1.02)/.022))*max(0., dot(nd, vec2(-.6, .8)));   /* glossy chocolate wall */
  cc *= 1. - .35*exp(-sq((edge - .975)/.03));                             /* its shadow on the field */
 }
 float kk = 1. - smoothstep(.96, 1., W.x);
 float vr = W.x + (.012*sin(an*5. + T*1.7 + float(i)) + .008*sin(an*11. - T*2.3))*kk + (1. - kk)*.8;
 float sdd = length((dv - vec2(1., -1.)*hs*.14*lift)/(hs*(1. + .2*lift)));
 cc *= 1. - .3*X.w*smoothstep(0., .3, lift)*smoothstep(1.05 + .2*lift, .7, sdd);
 float on = kk*smoothstep(.0, .08, W.x);
 float rim = exp(-sq((dd - vr - .025)/.022));
 cc += vec3(1., .86, .7)*.38*rim*on*(.3 + .7*max(0., dot(nd, vec2(-.6, .8))));
 cc *= 1. - .18*on*exp(-sq((dd - vr - .05)/.03))*max(0., dot(nd, vec2(.6, -.8)));
 vec2 e = dv/hs, uv = vec2(U.x + e.x*U.z, U.y - e.y*U.w);
 if (uv.x <= 0. || uv.y <= 0. || uv.x >= 1. || uv.y >= 1.) return cc;
 vec2 gdx = vec2(U.z/hs.x, 0.), gdy = vec2(0., -U.w/hs.y);   /* exact gradients: no mip jumps at the sprite's edge */
 vec4 sp = X.y < 0. ? textureGrad(MS, uv, gdx, gdy) : textureGrad(FA, vec3(uv, X.y), gdx, gdy);
 sp *= smoothstep(0., .004, min(min(uv.x, uv.y), min(1. - uv.x, 1. - uv.y)));
 if (X.y < 0. && MX.x > 1.) sp *= MX.y;
 if (sp.a < .003) return cc;
 vec3 c = min(sp.rgb/sp.a*1.22 + .03, 1.);
 c *= mix(vec3(1.), vec3(.6, .42, .28), .4*kk*exp(-max(vr - dd, 0.)/.06));
 float streak = pow(abs(sin(an*4. + 1.1)), 5.)*.7 + .3*n(vec2(an*3. + 2., 4.1));
 float fe = W.y - .09*(1. - W.z)*streak;
 float film = (1. - kk)*W.z*smoothstep(fe - .01, fe + .06, dd);
 float lu = dot(c, vec3(.3, .55, .15));
 vec3 fc2 = mix(vec3(.1, .045, .022), vec3(.44, .23, .11), smoothstep(.12, .85, lu)) + vec3(1., .86, .7)*.75*pow(max(lu, 0.), 5.);
 c = mix(c, fc2, film*.9);
 return mix(cc, c, sp.a*smoothstep(vr + aa, vr - aa, dd));
}
/* page title drawn into the chocolate: R = letters, G = softened letters (relief and how deep a point is inside a stroke).
   TA: mode (1 HIGH-END: falls onto the chocolate and sinks into it; 2 LIGHT SIDE: lies on it and gets flooded), height above
   the surface while falling, sink depth, flood; TB: seconds since landing, fade in */
/* once it lies on the chocolate, the title rides it: the letters rise and dip with the waves passing under them,
   and sway slowly, each part of the word on its own beat */
vec2 tdisp(vec2 fc){
 float on = TB.y*smoothstep(0., 1.2, TB.x)*(1. - smoothstep(.2, .8, TA.w));
 if (on <= 0. || MODE == 1) return vec2(0.);          /* the wave step sees the title at rest, so it can't rock itself */
 float w = 0.;
 if (WON > .5) { vec2 a = vec2(.14, 0.)*TR.w, b = vec2(0., .22)*TR.w;   /* only the long swell moves the letters, not the fine ripples */
  w = clamp(.25*(texture(WV, (fc + a + b)/R).r + texture(WV, (fc - a + b)/R).r + texture(WV, (fc + a - b)/R).r + texture(WV, (fc - a - b)/R).r), -.4, .4); }
 return TR.w*on*(vec2(.007*sin(T*.62 + fc.y*.011 + 2.), .016*sin(T*.9 + fc.x*.0085)) + vec2(-.03*w, .1*w));
}
vec4 tsm4(vec2 fc){ vec2 u = (fc - TR.xy)/TR.zw; if (u.x < -.05 || u.y < -.05 || u.x > 1.05 || u.y > 1.05) return vec4(0.);
 u = (fc + tdisp(fc) - TR.xy)/TR.zw; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return vec4(0.); return texture(TX, vec2(u.x, 1. - u.y)); }
vec2 tsm(vec2 fc){ return tsm4(fc).rg; }
float ttl(vec2 fc){
 if (TR.z <= 0.) return 0.;
 vec4 t4 = tsm4(fc); vec2 v = t4.rg; float h;
 vec2 qq = (fc - TR.xy - TR.zw*.5)/vec2(TR.z*.4, TR.w*.55);
 if (dot(qq, qq) > 10.5) return 0.;                    /* far from the title: nothing to add (cheap early out) */
 float on = smoothstep(.25, 0., TA.y);
 if (TA.x < 1.5 && TA.w <= 0.) h = on*.4*v.g*(1. - clamp((TA.z - .7)/.4, 0., 1.));
 else h = on*(.32 + .3*TA.w)*v.g*(1. - smoothstep(.75, 1., TA.w));
 /* landing rings, seen from straight above: they run outward at an even distance from the word's outline
    (a rounded box around the letters), not as an ellipse, which the eye reads as a circle seen at an angle */
 vec2 hp = abs(fc - TR.xy - TR.zw*.5); float U = TR.w*.42;
 float d = (length(vec2(max(hp.x - (TR.z*.4 - TR.w*.12), 0.), hp.y)) - TR.w*.2)/U, tau = TB.x, ring = tau*1.4 + .2;   /* capsule around the word */
 h += .38*exp(-tau*1.1)*sin((d - ring)*7.)*exp(-(d - ring)*(d - ring)*1.6)*step(0., tau)*smoothstep(3., 2., d)*step(0., d);
 /* the weight of the letters presses the chocolate down around them, and it piles up in a soft rim a little further out */
 float press = on*smoothstep(0., .6, tau)*(1. - smoothstep(.0, .6, TA.w));
 h += press*(-.7*t4.b + .55*max(t4.a - .7*t4.b, 0.));
 return h*TB.y;
}
float hds(vec2 fc){ if (HMon <= 0.) return 0.; vec2 m = texture(HM, vec2(fc.x/R.x, 1. - fc.y/R.y)).rg; return (.78*m.g - 1.*m.r)*HMon; }   /* dent under the letters, chocolate piled up around them */
float obj(vec2 fc){ return max(lg(fc), CN > 0 ? candy(fc) : 0.) + mag(fc) + ttl(fc) + hds(fc); }
out vec4 o;
float fbm(vec2 p){ float v=0., a=.5; mat2 r=mat2(.8,.6,-.6,.8); for(int k=0;k<${PHONE ? 3 : 4};k++){ v+=a*n(p); p=r*p*2.03+3.1; a*=.5; } return v; }
float wav(vec2 fc){ return texture(WV, fc/R).r; }
void main(){
 if (MODE == 1) {                                     /* one step of the wave simulation */
  vec2 tx = 1./WZ, u = gl_FragCoord.xy*tx, fcs = u*R;
  vec4 c = texture(WV, u), l = texture(WV, u - vec2(tx.x, 0.)), r2 = texture(WV, u + vec2(tx.x, 0.)),
       dn = texture(WV, u - vec2(0., tx.y)), up = texture(WV, u + vec2(0., tx.y));
  float ob = obj(fcs) - .65*hds(fcs), src = MP.w > .5 ? 0. : clamp(ob - c.b, -.25, .25);
  float nh = (2.*c.r - c.g + .42*(l.r + r2.r + dn.r + up.r - 4.*c.r))*.97 - .006*c.r;
  nh = mix(nh, (l.r + r2.r + dn.r + up.r)*.25, .22);   /* viscosity: thick chocolate keeps only long, soft, slow waves */
  nh += src*.6;                                       /* rising pushes the chocolate up, sinking pulls it in */
  vec2 a0 = MP.xy, ab = M.xy - a0; float k = clamp(dot(fcs - a0, ab)/max(dot(ab, ab), 1e-3), 0., 1.);
  vec2 dp = fcs - a0 - ab*k; float pr = R.y*.04, pz = MP.z*exp(-dot(dp, dp)/(pr*pr));
  nh -= .35*pz;                                       /* the pointer drags a furrow and a wake through it */
  float tr = mix(c.a, (l.a + r2.a + dn.a + up.a)*.25, .35)*.982;
  tr = max(tr, min(1., abs(src)*5. + pz*.9));
  o = vec4(clamp(nh, -1.5, 1.5), c.r, ob, clamp(tr, 0., 1.));
  return;
 }
 vec2 uv = gl_FragCoord.xy / R.y;
 if (TR.z > 0. && TA.x > 1.5) {                       /* glass letters bend the chocolate behind them */
  vec2 f0 = gl_FragCoord.xy, v0 = tsm(f0);
  if (v0.r > .01) { float ep0 = 1.5;
   vec2 g0 = vec2(tsm(f0 + vec2(ep0, 0.)).g - tsm(f0 - vec2(ep0, 0.)).g, tsm(f0 + vec2(0., ep0)).g - tsm(f0 - vec2(0., ep0)).g);
   uv += (g0*9. - vec2(.0, .012)*v0.g)*v0.r*TB.y*(1. - smoothstep(.1, .6, TA.w)); }
 }
 vec2 p = uv*.52 + vec2(0., S.y*.00022);            /* the surface drifts gently as the page scrolls */
 /* pointer smears the chocolate: a soft swirl that fades after the pointer stops */
 vec2 d = p - (M.xy/R.y*.52 + vec2(0., S.y*.00022)); float w = exp(-dot(d,d)*9.)*M.z;
 p += vec2(-d.y, d.x)*w*1.4 + d*w*.3;
 float t = T*.032;   /* thick chocolate moves slowly */
 vec2 q = vec2(fbm(p + vec2(0., t)), fbm(p + vec2(5.2, 1.3) - t*.8));
 vec2 r = vec2(fbm(p + 2.7*q + vec2(1.7, 9.2) + t*1.3), fbm(p + 2.7*q + vec2(8.3, 2.8) - t*1.1));
 vec2 pw = p + 2.5*r; float e = 2.2/R.y;   /* wider slope step: rounded, heavy folds instead of fine ripples */
 float m0;
 { vec2 fc0 = gl_FragCoord.xy; float px0 = max(1., R.y/700.)*3.;
   m0 = obj(fc0); float gx = obj(fc0+vec2(px0,0.)) - obj(fc0-vec2(px0,0.)), gy = obj(fc0+vec2(0.,px0)) - obj(fc0-vec2(0.,px0));
   float k0 = 1.;
   pw -= vec2(gx, gy) * (.75 + .35*sin(T*.9)) * k0;                  /* flow bends around the shape */
   pw += vec2(-gy, gx) * .6 * k0 * (.6 + .4*sin(T*.7 + fc0.x*.004));   /* and swirls along its edges */
   pw += vec2(sin(T*.31), cos(T*.23)) * .35 * m0; }                       /* the sheet slides back and forth over the shapes (bounded, never drifts away) */
 float wh = 0., wxx = 0., wyy = 0., trl = 0.;
 if (WON > .5) {                                      /* waves and trails bend the flow: the pattern is dragged along behind what moved */
  vec2 fw = gl_FragCoord.xy; float pq = R.x/WZ.x;
  vec4 w0 = texture(WV, fw/R); wh = w0.r; trl = w0.a;
  wxx = .33*(wav(fw + vec2(1.5*pq, 0.)) - wav(fw - vec2(1.5*pq, 0.))); wyy = .33*(wav(fw + vec2(0., 1.5*pq)) - wav(fw - vec2(0., 1.5*pq)));   /* a little wider: soft crests, no grid */
  pw -= vec2(wxx, wyy)*.9 + vec2(wxx, wyy)*trl*.6;
 }
 float h = fbm(pw), hx = fbm(pw + vec2(e,0.)), hy = fbm(pw + vec2(0.,e));
 /* folds of melted chocolate: soft ridges where the flow piles up */
 /* DONA rises out of the chocolate: a rounded relief from the logo, the flow calms on top of it */
 vec2 fc = gl_FragCoord.xy; float px = max(1.5, R.y/520.);
 float m = m0, mx = m + .5*(obj(fc + vec2(px,0.)) - obj(fc - vec2(px,0.))), my = m + .5*(obj(fc + vec2(0.,px)) - obj(fc - vec2(0.,px)));   /* central differences: smooth, no stair-steps */
 /* thick, inflated chocolate letters standing out of the pool, coated by the same glossy flow */
 float A = 5.5 * e;
 float calm = (1. - smoothstep(.3, .85, m) * .72) * (1. - .55*trl);   /* a smoothed, glossy track where something passed */
 float AW = 6.*A*px*WZ.y/R.y;                        /* wave slope in the same units as the relief */
 vec3 N = normalize(vec3((h - hx)*calm + (m - mx)*A - wxx*AW, (h - hy)*calm + (m - my)*A - wyy*AW, e*.6));   /* deep relief: heavy, rounded folds */
 vec3 L = normalize(vec3(-.45, .55, .7)), V = vec3(0,0,1), Hv = normalize(L+V);
 float dif = clamp(dot(N,L), 0., 1.);
 float msh = obj(fc + vec2(.45,-.55)*px*9.), sh = clamp((msh - m)*2.6, 0., 1.);   /* letters cast a soft shadow on the pool */
 float spec = pow(clamp(dot(N,Hv),0.,1.), 70.) + .3*pow(clamp(dot(N,Hv),0.,1.), 160.) + smoothstep(.3,.9,m)*.6*pow(clamp(dot(N,Hv),0.,1.), 30.);
 float sheen = pow(clamp(dot(N,Hv),0.,1.), 8.);
 float fres = pow(1. - clamp(N.z,0.,1.), 3.);
 vec3 dark = vec3(.12,.05,.024), milk = vec3(.45,.23,.11), cocoa = vec3(.28,.125,.056);   /* deeper, denser brown */
 vec3 col = mix(dark, cocoa, smoothstep(.25,.75,h));
 col = mix(col, milk, smoothstep(.62,.95,h)*.55 + q.x*.12);
 col = mix(col, col*1.18 + vec3(.04,.015,0.), smoothstep(.3,.9,m));
 col *= 1. - .5*sh;
 col *= .5 + .7*dif;   /* pools sit deeper in shadow */
 col += vec3(1., .86, .72)*spec*.5 + vec3(.6,.34,.18)*sheen*(.16 + .14*trl) + vec3(.4,.22,.12)*fres*.12;
 /* keep text readable: deeper toward the edges and behind the page centre column */
 vec2 c = gl_FragCoord.xy/R - .5; col *= 1. - dot(c,c)*.45;
 col *= 1.02 - .14*exp(-c.x*c.x*14.);
 o = vec4(pow(max(col, 0.), vec3(.95)), 1.);
 for (int i = 0; i < 3; i++) { if (i >= SN) break; o.rgb = drop(o.rgb, gl_FragCoord.xy, i); }
 if (TR.z > 0.) {
  vec2 f = gl_FragCoord.xy, u = (f + tdisp(f) - TR.xy)/TR.zw;
  /* seen from straight above: the letters' only depth cue on the chocolate is their shadow, long and soft while they fall,
     short and close once they lie on it */
  float gone = 1. - smoothstep(.5, 1., max(clamp((TA.z - .7)/.4, 0., 1.), TA.w));
  float shd = tsm(f + vec2(-.6, .9)*TR.w*(.03 + .38*TA.y)).g;
  o.rgb *= 1. - (TA.x < 1.5 ? .5 : .28)*TB.y*(1. - .5*TA.y)*gone*shd;
  if (u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.) {
   vec2 v = texture(TX, vec2(u.x, 1. - u.y)).rg;
   /* letters seen from above: bevelled face lit like the chocolate */
   float ep = 1.5;
   float gx = tsm(f + vec2(ep, 0.)).g - tsm(f - vec2(ep, 0.)).g, gy = tsm(f + vec2(0., ep)).g - tsm(f - vec2(0., ep)).g;
   vec3 Nt = normalize(vec3(-gx, -gy, .09));
   vec3 Lt = normalize(vec3(-.45, .55, .7)), Ht = normalize(Lt + vec3(0., 0., 1.));
   float dft = clamp(dot(Nt, Lt), 0., 1.), spt = pow(clamp(dot(Nt, Ht), 0., 1.), 48.);
   vec3 tc = vec3(.97, .93, .87)*(.62 + .45*dft) + vec3(1., .95, .85)*.55*spt;
   /* HIGH-END: fine ivory porcelain that drinks the chocolate as you scroll (ab), then gives way to it (dis) */
   float ab = clamp(TA.z/.7, 0., 1.), dis = clamp((TA.z - .7)/.4, 0., 1.)*1.04, soak = 0., tide = 0.;
   if (TA.x < 1.5) {
    float wrap = clamp((dot(Nt, Lt) + .45)/1.45, 0., 1.);                 /* soft light that wraps into the shade, like porcelain */
    float grain = .965 + .05*n(f*.55) + .025*n(f*2.1);                    /* fine bisque grain */
    tc = vec3(.95, .915, .86)*(.5 + .58*wrap)*grain;
    tc += vec3(.42, .2, .09)*.42*smoothstep(.4, .05, v.g)*v.r;            /* light glows warm through the thin edges */
    tc += vec3(1., .97, .92)*(.38*spt + .12*pow(clamp(dot(Nt, Ht), 0., 1.), 9.));
    if (TB.z > .5) {                                                       /* polished metal leaf (1 gold, 2 copper like the black box's logo): dark in the bevels, bright where it faces the light */
     float env = smoothstep(-.5, .75, dot(Nt.xy, vec2(-.55, .75))*1.6 + (Nt.z - .8)*1.2);
     vec3 m0 = TB.z > 1.5 ? vec3(.3, .15, .08) : vec3(.36, .22, .1), m1 = TB.z > 1.5 ? vec3(1., .74, .52) : vec3(1., .82, .5);
     tc = mix(m0, m1, .3 + .7*env*(.55 + .45*dft))*(.94 + .06*n(f*vec2(.22, 3.)));
     tc += (TB.z > 1.5 ? vec3(1., .88, .76) : vec3(1., .95, .82))*(1.35*spt + .22*pow(clamp(dot(Nt, Ht), 0., 1.), 10.));
    }
    /* capillary front: rises from where the letters touch the chocolate and creeps in from their edges, unevenly */
    float af = .42*(1. - v.g) + .26*u.y + .22*n(u*vec2(16., 6.) + 3.1) + .1*n(u*vec2(55., 20.));
    float fz2 = ab*1.25 - af;
    soak = smoothstep(-.015, .05, fz2) * step(.001, ab);
    tide = exp(-sq((fz2 - .01)/.022)) * step(.001, ab) * (1. - dis);
    vec3 wet = mix(vec3(.36, .19, .09), vec3(.22, .1, .045), smoothstep(.0, .35, fz2))*(.7 + .45*wrap) + vec3(1., .9, .78)*.65*spt;   /* stained, wet and glossy */
    tc = mix(tc, wet, soak);
    tc = mix(tc, vec3(.16, .07, .03), .55*tide);                           /* dark tide line at the front */
   }
   float vis, fr;
   o.rgb *= 1. - .28*TB.y*v.g*(1. - v.r)*smoothstep(.3, 0., TA.y)*(1. - smoothstep(.6, 1., max(TA.z, TA.w)));           /* the letters sit in the chocolate */
   if (TA.x < 1.5 && TA.w <= 0.) {                                         /* sinks: the chocolate closes over the strokes from their edges inward */
    float th = dis;
    vis = v.r*(th <= .001 ? 1. : smoothstep(th - .035, th + .035, v.g));
    fr = th > .001 ? exp(-sq((v.g - th)/.03))*smoothstep(.05, .25, v.g) : 0.;
   } else {                                                                /* flooded: chocolate runs over the letters, thin parts first */
    float fld = .45*(1. - v.g) + .4*n(u*vec2(7., 2.6) + vec2(T*.06, 0.)) + .15*u.y;
    float w = TA.w*1.25 - .12 - fld;
    vis = v.r*(1. - smoothstep(-.04, .04, w));
    fr = exp(-sq(w/.035))*smoothstep(.05, .25, v.g)*step(.001, TA.w);
   }
   o.rgb += vec3(1., .86, .7)*.32*fr*TB.y;                                 /* glossy edge of the chocolate */
   if (TA.x < 1.5) o.rgb = mix(o.rgb, tc, vis*TB.y);
   else {                                                                  /* liquid glass: clear body, bright fresnel rim, sharp highlights */
    float fz = pow(max(0., 1. - Nt.z), 1.6);
    vec3 gcol = o.rgb*1.3 + vec3(.07, .065, .06);
    gcol += vec3(1., .97, .93)*(1.1*fz + 1.2*spt) + vec3(.92, .96, 1.)*.38*smoothstep(.3, .05, v.g)*v.r;
    gcol += vec3(1.)*.5*pow(max(0., dot(Nt.xy, vec2(-.6, .8))), 3.)*fz;    /* bright lit rim on the upper left */
    gcol = mix(gcol, gcol*vec3(.92, .96, 1.04), .4*fz);                    /* cool tint at the edges, like thick glass */
    o.rgb = mix(o.rgb, gcol, vis*TB.y);
   }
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
 const uMX = gl.getUniformLocation(pr, 'MX');
 const uSR = gl.getUniformLocation(pr, 'SR'), uSW = gl.getUniformLocation(pr, 'SW'), uSX = gl.getUniformLocation(pr, 'SX'), uSU = gl.getUniformLocation(pr, 'SU'), uSN = gl.getUniformLocation(pr, 'SN');
 const sR = new Float32Array(12), sW = new Float32Array(12), sX = new Float32Array(12), sU = new Float32Array(12);
 const land = new Map(), prevL = new Map();
 gl.uniform1i(gl.getUniformLocation(pr, 'MS'), 1); gl.uniform1i(gl.getUniformLocation(pr, 'FA'), 2);
 /* one lift-hold-drop-rest cycle; returns [L (lift, slightly negative = lands a touch deep), phase] */
 const cyc = (t, per, off) => { const ph = reduce ? .85 : (((t - t0) / per + off) % 1 + 1) % 1, eo = x => 1 - Math.pow(1 - x, 3), ei = x => x * x * x;
  let L = ph < .3 ? eo(ph / .3) : ph < .45 ? 1 : ph < .58 ? 1 - ei((ph - .45) / .13) : 0;
  if (ph >= .58 && ph < .66) L = -.04 * Math.sin((ph - .58) / .08 * Math.PI); return [L, ph]; };
 const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
 const REST = .9;                                   /* share of the candy's radius above the chocolate while it rests */
 let sn = 0;
 const slot = (key, t, cx, cy, hw, hh, L, ph, pres, layer, u) => {
  if (sn >= 3) return;
  if ((prevL.get(key) ?? 1) > .05 && L <= .05) land.set(key, t); prevL.set(key, L);
  const lift = Math.max(0, L), going = ph < .58;
  const vr = (L < 0 ? REST + L * 2 : REST + (1 - REST) * Math.min(1, lift / .3)) * pres;   /* the chocolate closes in from the edge */
  const sc = (L < 0 ? .97 + L * .4 : .97 + .2 * lift) * (.8 + .2 * pres);                   /* closer when lifted, smaller as it sinks */
  const s = scale, i = sn * 4;
  sR.set([cx * s, (VH - cy) * s, layer === null ? 0 : hw * sc * s, hh * sc * s], i);
  sW.set([vr, going ? REST + .08 * sm(.04, .5, ph) : REST, going ? 1 - .45 * sm(.08, .5, ph) : 1, hw * .95 * REST * pres * s], i);
  sX.set([lift * pres, layer === null ? -1 : layer, (t - (land.get(key) ?? -1e9)) / 1000, pres], i);
  sU.set(u, i); sn++;
 };
 /* foil candies on the HIGH-END page: all stills share one size, so they go into one texture array */
 let faOn = false, faMap = new Map(), faAsk = false;
 const faLoad = imgs => {
  faAsk = true; const srcs = [...new Set(imgs.map(i => i.getAttribute('src')))].slice(0, 16);
  Promise.all(srcs.map(src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; }))).then(ims => {
   const w = ims[0].width, h = ims[0].height; if (ims.some(i => i.width !== w || i.height !== h)) return;
   const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx);
   gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h, ims.length);
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
   ims.forEach((im, k) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, im));
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
   gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
   gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
   gl.activeTexture(gl.TEXTURE0);
   srcs.forEach((src, k) => faMap.set(src, k)); faOn = true;
  }).catch(() => {});
 };
 const FU = [.51, .51, .462, .462], rise = new Map();   /* the sphere inside each top-view foil render; when each one started rising */
 /* page title (HIGH-END / LIGHT SIDE) drawn into the chocolate from the real text: letters + a softened copy for the relief */
 const uTR = gl.getUniformLocation(pr, 'TR'), uTA = gl.getUniformLocation(pr, 'TA'), uTB = gl.getUniformLocation(pr, 'TB');
 gl.uniform1i(gl.getUniformLocation(pr, 'TX'), 3);
 const tEl = document.querySelector('h1.big');
 const tMat = !tEl ? 0 : ({ gold: 1, copper: 2 })[tEl.dataset.mat] || 0;   /* title material: porcelain (default), gold or copper leaf */
 const tMode = !tEl ? 0 : /high-end/.test(location.pathname) ? 1 : /light-side/.test(location.pathname) ? 2 : 0;
 let tOn = false, tPad = 0, tW = 0, tH = 0, tT0 = 0, tLand = -1e9, tTex = null;
 const tBuild = () => {
  const r = tEl.getBoundingClientRect(); if (!r.width) return;
  const cs = getComputedStyle(tEl), fs = parseFloat(cs.fontSize);
  tPad = fs * .6; tW = r.width + 2 * tPad; tH = r.height + 2 * tPad;
  const k = Math.min(2, 2048 / tW), cw = Math.round(tW * k), ch = Math.round(tH * k);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.font = `${cs.fontStyle} ${cs.fontWeight} ${fs * k}px ${cs.fontFamily}`; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  if ('letterSpacing' in x) x.letterSpacing = (parseFloat(cs.letterSpacing) || 0) * k + 'px';
  const node = [...tEl.childNodes].find(nd => nd.nodeType === 3); if (!node) return;
  const rg = document.createRange(), re = /\S+/g, words = []; let m;
  while ((m = re.exec(node.data))) {
   rg.setStart(node, m.index); rg.setEnd(node, m.index + m[0].length);
   const wr = rg.getBoundingClientRect(), mt = x.measureText(m[0]);
   const asc = mt.fontBoundingBoxAscent / k, dsc = mt.fontBoundingBoxDescent / k;
   const base = wr.top + (wr.height - asc - dsc) / 2 + asc;
   x.fillText(m[0], (wr.left - r.left + tPad) * k, (base - r.top + tPad) * k);
   words.push([m[0], (wr.left - r.left + tPad) * k, (base - r.top + tPad) * k]);
  }
  /* data-thin: shave the strokes evenly (share of the font size per side) for a finer line than the font has */
  const thin = parseFloat(tEl.dataset.thin) || 0;
  if (thin > 0) { x.globalCompositeOperation = 'destination-out'; x.lineJoin = 'round'; x.lineWidth = fs * k * thin * 2; x.strokeStyle = '#000';
   for (const [wd, wx, wy] of words) x.strokeText(wd, wx, wy); x.globalCompositeOperation = 'source-over'; }
  const px = x.getImageData(0, 0, cw, ch).data, N = cw * ch, A = new Float32Array(N), T2 = new Float32Array(N);
  for (let i = 0; i < N; i++) A[i] = px[i * 4 + 3] / 255;
  /* three box blurs ≈ gaussian, normalised to 1 */
  const blur = rad => { const B = new Float32Array(A);
   for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < ch; y++) { let acc = 0; const o = y * cw;
     for (let i = -rad; i <= rad; i++) acc += B[o + Math.min(cw - 1, Math.max(0, i))];
     for (let xx = 0; xx < cw; xx++) { T2[o + xx] = acc / (2 * rad + 1); acc += B[o + Math.min(cw - 1, xx + rad + 1)] - B[o + Math.max(0, xx - rad)]; } }
    for (let xx = 0; xx < cw; xx++) { let acc = 0;
     for (let i = -rad; i <= rad; i++) acc += T2[Math.min(ch - 1, Math.max(0, i)) * cw + xx];
     for (let y = 0; y < ch; y++) { B[y * cw + xx] = acc / (2 * rad + 1); acc += T2[Math.min(ch - 1, y + rad + 1) * cw + xx] - T2[Math.max(0, y - rad) * cw + xx]; } }
   }
   let mx = 0; for (let i = 0; i < N; i++) if (B[i] > mx) mx = B[i]; mx = mx || 1; for (let i = 0; i < N; i++) B[i] = Math.min(1, B[i] / mx); return B; };
  /* G: softened copy about a stroke wide (the bevel); B, A: wide halos — the hollow the letters press into the chocolate and the rim it piles up into */
  const B = blur(Math.max(2, Math.round(fs * k * (parseFloat(cs.fontWeight) < 450 ? .03 : .07)))), W1 = blur(Math.max(3, Math.round(fs * k * .07))), W2 = blur(Math.max(4, Math.round(fs * k * .17)));
  const D = new Float32Array(N * 4); for (let i = 0; i < N; i++) { D[i * 4] = A[i]; D[i * 4 + 1] = B[i]; D[i * 4 + 2] = W1[i]; D[i * 4 + 3] = W2[i]; }
  if (!tTex) tTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cw, ch, 0, gl.RGBA, gl.FLOAT, D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  if (!tOn) { tOn = true; tT0 = performance.now(); tEl.classList.add('tgl'); }
 };
 /* headings on the page press into the chocolate: each heading's letters are drawn once (small, softened) and every frame
    they are placed where the heading is on screen, into a low-resolution mask the shader reads */
 const HS = 4, hmC = document.createElement('canvas'), hmX = hmC.getContext('2d'), hmT = gl.createTexture();
 gl.uniform1i(gl.getUniformLocation(pr, 'HM'), 4); const uHMon = gl.getUniformLocation(pr, 'HMon');
 let heads = [], hmLast = -1, hmDirty = true, hmMove = -1e9;
 const softCopy = (src, f) => { const a = document.createElement('canvas'); a.width = Math.max(1, Math.round(src.width / f)); a.height = Math.max(1, Math.round(src.height / f));
  const x = a.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, a.width, a.height); return a; };
 const headBuild = () => {
  heads = [...document.querySelectorAll('main h2, main h3, main .big')].filter(e => !e.closest('.ttlhero') && !e.closest('nav') && e.textContent.trim()).map(el => {
   const r = el.getBoundingClientRect(); if (!r.width) return null;
   const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), pad = fs * .7, k = 1 / HS;
   const W = Math.ceil((r.width + 2 * pad) * k), H = Math.ceil((r.height + 2 * pad) * k);
   const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
   x.font = `${cs.fontStyle} ${cs.fontWeight} ${fs * k}px ${cs.fontFamily}`; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
   if ('letterSpacing' in x) x.letterSpacing = (parseFloat(cs.letterSpacing) || 0) * k + 'px';
   const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rg = document.createRange(); let nd;
   while ((nd = tw.nextNode())) { const re = /\S+/g; let m; while ((m = re.exec(nd.data))) {
    rg.setStart(nd, m.index); rg.setEnd(nd, m.index + m[0].length); const wr = rg.getBoundingClientRect(); if (!wr.width) continue;
    const mt = x.measureText(m[0]), asc = mt.fontBoundingBoxAscent / k, dsc = mt.fontBoundingBoxDescent / k;
    x.fillText(m[0], (wr.left - r.left + pad) * k, (wr.top + (wr.height - asc - dsc) / 2 + asc - r.top + pad) * k); } }
   /* R: letters slightly softened; G: a wide soft halo (downscale then upscale = blur that works in every browser) */
   const out = document.createElement('canvas'); out.width = W; out.height = H; const o = out.getContext('2d');
   const n1 = softCopy(c, 1.6), w1 = softCopy(softCopy(c, 4), 2);
   o.fillStyle = '#000'; o.fillRect(0, 0, W, H); o.globalCompositeOperation = 'lighter';
   const tint = (img, col) => { const t = document.createElement('canvas'); t.width = W; t.height = H; const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high';
    tx.drawImage(img, 0, 0, W, H); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = col; tx.fillRect(0, 0, W, H); return t; };
   o.drawImage(tint(n1, '#f00'), 0, 0); o.drawImage(tint(w1, '#0f0'), 0, 0); o.drawImage(tint(w1, '#0f0'), 0, 0);
   return { el, cv: out, pad, dx: r.left, dy: r.top + scrollY };
  }).filter(Boolean);
  hmDirty = true;
 };
 /* keep (0..1): how much of the last imprint stays. While the letters move, the old imprint closes up slowly behind them
    (thick chocolate is slow to level out), so they leave a soft trail; at rest the mask is redrawn clean */
 const headDraw = (keep = 0) => {
  const W = Math.max(2, Math.round(innerWidth / HS)), H = Math.max(2, Math.round(VH / HS));
  if (hmC.width !== W || hmC.height !== H) { hmC.width = W; hmC.height = H; keep = 0; }
  hmX.globalAlpha = 1; hmX.globalCompositeOperation = 'source-over'; hmX.fillStyle = keep > 0 ? `rgba(0,0,0,${(1 - keep).toFixed(3)})` : '#000'; hmX.fillRect(0, 0, W, H);
  hmX.globalCompositeOperation = keep > 0 ? 'lighten' : 'lighter';
  let any = false;
  for (const h of heads) { const r = h.el.getBoundingClientRect(); if (r.bottom < -100 || r.top > VH + 100 || !r.width) continue;
   const op = parseFloat(getComputedStyle(h.el).opacity); if (op < .05) continue;
   hmX.globalAlpha = Math.min(1, op); hmX.drawImage(h.cv, (r.left - h.pad) / HS, (r.top - h.pad) / HS); any = true; }
  hmX.globalAlpha = 1;
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, hmT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hmC);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1f(uHMon, any ? 1 : 0);
 };
 (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => { try { headBuild(); } catch (e) { console.warn('heads', e); } }, 400));
 { let rt; onW(() => { clearTimeout(rt); rt = setTimeout(() => { try { headBuild(); } catch (e) {} }, 300); }); }
 /* headings rendered later by scripts (HIGH-END candies, language switch) */
 setTimeout(() => { try { headBuild(); } catch (e) {} }, 2500);
 document.addEventListener('dona:lang', () => setTimeout(() => { try { headBuild(); } catch (e) {} }, 100));
 if (tMode) {
  const go = () => { try { tBuild(); } catch (e) { console.warn('title', e); } if (!tOn) tEl.classList.add('tfail'); };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(go, 60));
  let rt; onW(() => { clearTimeout(rt); rt = setTimeout(go, 250); });
 }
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
 let scale = PHONE ? Math.min(1.8, DPR) : small ? Math.min(1.4, DPR) : Math.min(1.6, DPR), W, H;
 const FLOOR = PHONE ? 1 : .8;   /* render at (close to) device resolution so nothing looks pixelated */
 /* living surface: two float textures, ping-ponged by the wave step (falls back to the still surface if floats can't be drawn into) */
 const uMODE = gl.getUniformLocation(pr, 'MODE'), uWZ = gl.getUniformLocation(pr, 'WZ'), uMP = gl.getUniformLocation(pr, 'MP'), uWON = gl.getUniformLocation(pr, 'WON');
 gl.uniform1i(gl.getUniformLocation(pr, 'WV'), 5);
 const wOK = !reduce && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
 let wT = [], wF = [], wCur = 0, wW = 0, wH = 0, wOn = false, wFresh = true;
 const waveSize = () => {
  wOn = false; if (!wOK) return;
  const c = PHONE ? 4 : 5, w = Math.max(8, Math.round(innerWidth / c)), h = Math.max(8, Math.round(VH / c));
  if (w === wW && h === wH && wT.length) { wOn = true; return; }
  wW = w; wH = h; gl.activeTexture(gl.TEXTURE5);
  for (let i = 0; i < 2; i++) {
   if (!wT[i]) { wT[i] = gl.createTexture(); wF[i] = gl.createFramebuffer(); }
   gl.bindTexture(gl.TEXTURE_2D, wT[i]);
   gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
   gl.bindFramebuffer(gl.FRAMEBUFFER, wF[i]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, wT[i], 0);
   if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); return; }
   gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0);
  gl.uniform2f(uWZ, w, h); wFresh = true; wOn = true;
 };
 gl.uniform1i(uMODE, 0); gl.uniform1f(uWON, 0); gl.uniform2f(uWZ, 8, 8);
 const size = () => { VH = cv.clientHeight || innerHeight; const nw = Math.max(2, Math.round(innerWidth * scale)), nh = Math.max(2, Math.round(VH * scale)); if (nw === W && nh === H) return; W = cv.width = nw; H = cv.height = nh; gl.viewport(0, 0, W, H); gl.uniform2f(uR, W, H); try { waveSize(); } catch (e) { wOn = false; } };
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
   upload(); let rt; onW(() => { clearTimeout(rt); rt = setTimeout(upload, 300); });
   gl.uniform1i(gl.getUniformLocation(pr, 'LG'), 0);
   logoEl = hl; logoEl._px = 220 / 1800; logoEl._py = 220 / 296; lp0 = performance.now(); document.documentElement.classList.add('emboss');
  };
 } size(); addEventListener('resize', size);
 /* candies rising out of the chocolate: each one first lifts the chocolate as a bulge, then breaks through it (the photo is revealed),
    and settles half-sunk with a little meniscus around it */
 let emerging = [];
 const SHAPE = src => /lh-sq|lsp-sq/.test(src) ? [1, .32] : /lh-br|lsp-br/.test(src) ? [1, .45] : [0, 0];
 window.DONA_CHOCO = {
  /* front collection rises out of the chocolate; the others wait beside it, fully under the chocolate */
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
 let mx = innerWidth / 2, my = VH / 2, tx = mx, ty = my, ms = 0, mt = 0, pmx = mx, pmy = my, sy = scrollY;
 addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; mt = Math.min(1, mt + .25); }, { passive: true });
 let vis = true; document.addEventListener('visibilitychange', () => vis = !document.hidden);
 const t0 = performance.now();
 /* one chocolate across pages: the flow picks up where the previous page left it */
 let tc = t0; try { const p = JSON.parse(sessionStorage.getItem('donaT') || 'null'); if (p && Date.now() - p.at < 60000) tc = t0 - p.el - (Date.now() - p.at); } catch (e) {}
 addEventListener('pagehide', () => { try { sessionStorage.setItem('donaT', JSON.stringify({ el: performance.now() - tc, at: Date.now() })); } catch (e) {} });
 let last = 0, slow = 0, fast = PHONE ? (navigator.hardwareConcurrency || 4) > 2 : !small;   /* start at 60 fps where the device can hold it (phones included); slow devices fall back to 30 below */
 /* the browser can drop the GPU context (long background tab, driver reset): fall back to the plain page instead of a black screen,
    and come back to the chocolate when the browser hands the context back */
 let lost = false;
 cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; cv.style.display = 'none';
  document.documentElement.classList.remove('has-choco', 'pre-choco'); }, false);
 cv.addEventListener('webglcontextrestored', () => { if (!document.hidden) location.reload(); else document.addEventListener('visibilitychange', () => location.reload(), { once: true }); }, false);
 function frame(t) {
  if (lost) return;
  requestAnimationFrame(frame);
  if (!vis || t - last < (fast ? 14 : 30)) return;   /* 120 Hz screens still get 60 */
  const dt = Math.min(100, t - last); last = t;
  /* weak device: first drop to 30 fps, then step resolution down, only after a sustained run of slow frames (hiccups are forgiven) */
  if (t - t0 > 2500) { if (dt > (fast ? 26 : 58)) slow++; else slow = Math.max(0, slow - 2);
   if (slow > 25) { slow = 0; if (fast) fast = false; else if (scale > FLOOR) { scale = Math.max(FLOOR, scale - .15); size(); } } }
  const f = dt / 33.3, ez = k => 1 - Math.pow(1 - k, f);   /* easing per frame, the same speed at 30 and 60 fps */
  pmx = mx; pmy = my;
  mx += (tx - mx) * ez(.12); my += (ty - my) * ez(.12); mt *= Math.pow(.94, f); ms += (mt - ms) * ez(.15);
  sy += (scrollY - sy) * ez(.35); if (Math.abs(scrollY - sy) < .5) sy = scrollY;   /* scroll-driven melting/flooding follows the page softly */
  gl.uniform1f(uT, reduce ? 20 : (t - tc) / 1000);
  gl.uniform3f(uM, mx * scale, (VH - my) * scale, ms);
  gl.uniform2f(uS, 0, sy * scale);
  if (logoEl) {
   const r = logoEl.getBoundingClientRect(), pw = r.width * logoEl._px, ph = r.height * logoEl._py, k = (t - lp0 - 300) / 2600;
   const e = reduce ? 1 : k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);   /* rises with a soft overshoot */
   gl.uniform4f(uLR, (r.left - pw) * scale, (VH - r.bottom - ph) * scale, (r.width + 2 * pw) * scale, (r.height + 2 * ph) * scale);
   gl.uniform1f(uLP, Math.max(0, e) * (1 + .06 * Math.sin((t - lp0) / 700)));
  } else gl.uniform1f(uLP, 0);
  /* scrolling melts the logo */
  gl.uniform1f(uMF, logoEl ? Math.min(1, Math.max(0, sy / (VH * .65))) : 0);
  let cn = 0; sn = 0;
  for (const c of emerging) {
   if (cn >= MAXC) break;
   const r = c.el.getBoundingClientRect(); if (r.bottom < -50 || r.top > VH + 50 || !r.width) continue;
   const ins = .07, k = (t - (c.at || 0)) / 1000;
   let pv = reduce ? .45 : prog(k);
   if (c.wait) { if (!c.from) continue; const u = Math.min(1, (t - c.from) / 1100); if (u >= 1) continue; pv = .45 * (1 - u * u * (3 - 2 * u)); }   /* the collection that left the front sinks all the way back under the chocolate */
   const w = r.width * (1 - 2 * ins), h = r.height * (1 - 2 * ins), cx = r.left + r.width * (.5 + .015), cy = r.top + r.height * (.5 + .02);
   cbA.set([cx * scale, (VH - cy) * scale, w / 2 * scale, h / 2 * scale], cn * 4);
   cpA.set([c.shape[0], pv, c.shape[1], 0], cn * 4); cn++;
  }
  const stages = document.getElementsByClassName('vstage');   /* HIGH-END candies are rendered after this script runs */
  if (stages.length && !document.documentElement.classList.contains('he-melt')) document.documentElement.classList.add('he-melt');
  if (stages.length && !faAsk) faLoad([...document.querySelectorAll('.vstage .spin img')]);
  for (const st of stages) {
   if (cn >= MAXC) break;
   const img = st.querySelector('.cut3d:not(.hide) img') || st.querySelector('.spin img');
   const r = img.getBoundingClientRect(); if (r.bottom < -80 || r.top > VH + 80 || !r.width) continue;
   const foil = !img.closest('.cut3d'), layer = foil && faOn ? faMap.get(img.getAttribute('src')) : undefined;
   if (foil && layer !== undefined) {
    img.classList.add('gl');
    if (sn >= 3) continue;
    const y = (r.top + r.height / 2) / VH;
    /* like the DONA logo on the home page: rises out of the chocolate with a soft overshoot when it comes into view,
       chocolate running off the foil, and melts back down into it as you scroll on */
    const key = img.getAttribute('src'), en = sm(1.05, .7, y), ml = sm(.32, -.05, y);
    if (en > .25 && !rise.has(key)) rise.set(key, t); if (en < .02) rise.delete(key);
    const u = rise.has(key) ? (t - rise.get(key)) / 1500 : 0, uu = Math.min(1, u);
    const up = reduce ? 1 : u <= 0 ? 0 : 1 + 2.2 * Math.pow(uu - 1, 3) + 1.2 * Math.pow(uu - 1, 2);
    const pres = Math.max(0, up) * (1 - ml), L = reduce ? 0 : .3 * Math.sin(Math.PI * uu), ph = u < 1.1 ? Math.min(.57, u * .5) : .9;
    const NW = img.naturalWidth || 900, NH = img.naturalHeight || 900, k = Math.min(r.width / NW, r.height / NH), il = r.left + (r.width - NW * k) / 2, it = r.top + (r.height - NH * k) / 2;
    slot(key, t, il + FU[0] * NW * k, it + FU[1] * NH * k, FU[2] * NW * k, FU[3] * NH * k, L, ph, pres, layer, FU);
    continue;
   }
   const y = (r.top + r.height / 2) / VH;
   const en = Math.min(1, Math.max(0, (1.02 - y) / .38)), ml = Math.min(1, Math.max(0, (.3 - y) / .38));
   const rv = Math.min(1, Math.max(0, (en - .42) / .5));
   const bump = en < .42 ? en / .42 : 1 - .55 * rv * rv * (3 - 2 * rv);
   img.style.setProperty('--em', rv.toFixed(3)); img.style.setProperty('--ml', ml.toFixed(3));
   /* the drawn candy inside the contained image */
   const nw = img.naturalWidth || 4, nh = img.naturalHeight || 3, k = Math.min(r.width / nw, r.height / nh), w = nw * k, h = nh * k;
   const cut = img.closest('.cut3d') !== null, ph = /photo-/.test(img.src), ix = cut ? .04 : ph ? .19 : .1, iy = cut ? .05 : ph ? .09 : .12;   /* photo-: real foil photos */
   const cx = r.left + r.width / 2, cy = r.top + r.height / 2 + h * (cut ? .04 : ph ? -.03 : .1);
   cbA.set([cx * scale, (VH - cy) * scale, w * (.5 - ix) * scale, h * (.5 - iy) * scale], cn * 4);
   cpA.set([0, reduce ? .45 : bump, 0, ml], cn * 4); cn++;
  }
  gl.uniform4fv(uCB, cbA); gl.uniform4fv(uCP, cpA); gl.uniform1i(uCN, cn);
  /* magnet candy: lifted out of the chocolate, held, dropped back in, rests in it, again */
  if (mgEl) {
   const r = mgEl.getBoundingClientRect();
   if (r.bottom > -40 && r.top < VH + 40 && r.width) {
    /* the chocolate is pushed aside, a clean magnetic field opens, the candy falls onto it and is held; then it lifts away
       and the chocolate flows back */
    const per = 6500, p = reduce ? .5 : ((t - t0) / per) % 1, w = r.width, h = w * mgAsp;
    const eo = x => 1 - Math.pow(1 - x, 3);
    const cr = p < .14 ? eo(p / .14) : p < .86 ? 1 : 1 - sm(.86, 1, p);
    const fall = p < .16 ? 0 : p < .32 ? (p - .16) / .16 : 1;
    const lift = p < .32 ? 1 - fall * fall : p < .74 ? 0 : sm(.74, .9, p);
    const alpha = p < .16 ? 0 : p < .2 ? (p - .16) / .04 : p < .78 ? 1 : 1 - sm(.8, .9, p);
    const sc = 1 + .55 * lift + (p > .32 && p < .74 ? .008 * Math.sin((p - .32) * 40) * Math.exp(-(p - .32) * 12) : 0);
    const s = scale, cx = (r.left + w / 2) * s, cy = (VH - r.top - r.height / 2) * s, FR = w * .5 * 1.75 * s * cr, i4 = sn * 4;
    if (sn < 3 && mgOn) {
     sR.set([cx, cy, w * .42 * sc * s, h * .42 * sc * s], i4); sW.set([2, 1, 0, FR], i4); sX.set([0, -1, -1, cr], i4); sU.set(/topx-/.test(mgEl.src) ? FU : [.5, .5, .5, .5], i4); sn++;
     gl.uniform4f(uMX, FR, alpha, p >= .32 ? (p - .32) * per / 1000 : -1, lift);
    } else gl.uniform4f(uMX, 0, 0, -1, 0);
   }
  }
  if (heads.length) {
   if (scrollY !== hmLast) { hmMove = t; hmLast = scrollY; }
   const since = t - hmMove;
   if (since < 700) headDraw(reduce ? 0 : Math.pow(.5, dt / 140));      /* moving, or the trail still closing up */
   else if (hmDirty || since < 760 || (t | 0) % 6 === 0) headDraw();    /* at rest: clean imprint */
   hmDirty = false;
  }
  if (tOn) {
   const r = tEl.getBoundingClientRect(), s = scale, k = (t - tT0) / 1000;
   let sc = 1, lift = 0, sink = 0, flood = 0, fade = Math.min(1, k / .35);
   const fl = reduce ? 1 : Math.min(1, k / 1.05); lift = 1 - fl * fl;   /* falls onto the chocolate, lands with rings */
   if (fl >= 1 && tLand < 0) tLand = t;
   sc = 1 + .45 * lift;
   if (tMode === 1) {                                     /* sinks into the chocolate as you scroll, like LIGHT SIDE */
    flood = Math.min(1, Math.max(0, sy / (VH * .55)));
   } else {                                               /* glass: scrolling floods it with chocolate */
    flood = Math.min(1, Math.max(0, sy / (VH * .55)));
   }
   const fl2 = reduce ? 0 : 1 - lift;                     /* once it lies on the chocolate it rides the flow a little */
   sc *= 1 + .006 * fl2 * Math.sin(k * .8);
   if (tLand > 0 && !reduce) { const tl = (t - tLand) / 1000; sc *= 1 - .03 * Math.exp(-tl * 2.6) * Math.sin(tl * 7.5); }   /* lands: dips in, bobs up, settles */
   const w = tW * sc, h = tH * sc, cx = r.left + r.width / 2 + fl2 * 3 * Math.sin(k * .37), cy = r.top + r.height / 2 + fl2 * 2 * Math.cos(k * .29);
   if (r.bottom + tPad > -20 && r.top - tPad < VH + 20) {
    gl.uniform4f(uTR, (cx - w / 2) * s, (VH - cy - h / 2) * s, w * s, h * s);
    gl.uniform4f(uTA, tMode, lift, sink, flood);
    gl.uniform4f(uTB, tLand > 0 ? (t - tLand) / 1000 : -1, fade, tMat, 0);
   } else gl.uniform4f(uTR, 0, 0, 0, 0);
  } else gl.uniform4f(uTR, 0, 0, 0, 0);
  gl.uniform4fv(uSR, sR); gl.uniform4fv(uSW, sW); gl.uniform4fv(uSX, sX); gl.uniform4fv(uSU, sU); gl.uniform1i(uSN, sn);
  if (wOn) {
   /* the surface moves on: one wave step per 1/60 s, pushed by everything that changed since the last frame */
   const sp = Math.min(1.5, Math.hypot(mx - pmx, my - pmy) / f / 18);
   const steps = fast ? 1 : 2;
   gl.viewport(0, 0, wW, wH); gl.uniform1i(uMODE, 1); gl.activeTexture(gl.TEXTURE5);
   for (let i = 0; i < steps; i++) {
    gl.uniform4f(uMP, pmx * scale, (VH - pmy) * scale, sp, wFresh ? 1 : 0); wFresh = false;
    gl.bindTexture(gl.TEXTURE_2D, wT[wCur]); gl.bindFramebuffer(gl.FRAMEBUFFER, wF[1 - wCur]);
    gl.drawArrays(gl.TRIANGLES, 0, 3); wCur = 1 - wCur;
   }
   gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, wT[wCur]); gl.activeTexture(gl.TEXTURE0);
   gl.viewport(0, 0, W, H); gl.uniform1i(uMODE, 0); gl.uniform1f(uWON, 1);
  } else gl.uniform1f(uWON, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (reduce) vis = false;                      /* reduced motion: one still frame */
 }
 requestAnimationFrame(frame);
})();
