/* C0VE City: the look. The city is drawn small into a low-resolution buffer (16 pixels per tile), outlined,
   then scaled up with hard pixels. Lighting is toon-style: three tones per surface, cool shadows, warm sun.
   Every surface pattern (windows, bricks, roof tiles, grass, water) is drawn per pixel in the shaders from
   the world position, so there are no texture files and the pixels stay put as the camera moves. */
(function (C) {
  'use strict';
  const T = THREE;
  const col = (hex) => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };
  C.col = col;
  C.PITCH = 42 * Math.PI / 180;

  /* ---------- uniforms shared by every material ---------- */
  C.U = {
    uCut: { value: new T.Vector4(0, 0, 0, 0) }, uRes: { value: new T.Vector2(1, 1) }, uTime: { value: 0 },
    uPx: { value: 16 }, uCS: { value: new T.Vector2(Math.cos(C.PITCH), Math.sin(C.PITCH)) },
    uSun: { value: new T.Vector3(-0.5, 0.75, 0.42).normalize() }, uSunCol: { value: new T.Color(0.62, 0.57, 0.44) },
    uAmb: { value: new T.Color(0.47, 0.5, 0.66) }, uAmbG: { value: new T.Color(0.4, 0.4, 0.52) },
    uNight: { value: 0 }, uLampK: { value: 1 }, uWet: { value: 1 }, tLight: { value: null }, uLMap: { value: new T.Vector2(C.W, C.H) }, uSkyHi: { value: new T.Color(0.2, 0.22, 0.3) }, uSkyLo: { value: new T.Color(0.9, 0.45, 0.2) }, uCloud: { value: new T.Vector2(0, 0) }, uCloudK: { value: 1 }, uGlowK: { value: 1 }
  };

  /* ---------- shader pieces ---------- */
  const COMMON = `
    uniform float uTime, uPx, uNight, uCloudK, uLampK, uWet; uniform vec2 uCS, uCloud, uLMap;
    uniform vec3 uSun, uSunCol, uAmb, uAmbG, uSkyHi, uSkyLo; uniform sampler2D tLight;
    uniform vec4 uCut; uniform vec2 uRes;
    varying vec4 vSt; varying vec3 vWN; varying vec3 vWP; varying float vVZ;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p){ return vnoise(p) * 0.55 + vnoise(p * 2.13 + 3.7) * 0.29 + vnoise(p * 4.31 + 9.1) * 0.16; }
    /* the screen pixel this fragment is, counted in the world (stays put as the camera scrolls) */
    vec2 wpx(){ return floor(vec2(vWP.x, vWP.y * uCS.x - vWP.z * uCS.y) * uPx); }
    float bayer(vec2 p){ vec2 a = mod(p, 2.0), b = mod(floor(p * 0.5), 2.0);
      return (4.0 * mod(a.x * 2.0 + a.y * 3.0, 4.0) + mod(b.x * 2.0 + b.y * 3.0, 4.0) + 0.5) / 16.0; }
    float inR(vec2 q, vec4 r){ return step(r.x, q.x) * step(q.x, r.z) * step(r.y, q.y) * step(q.y, r.w); }
    float lum(vec3 c){ return dot(c, vec3(0.3, 0.59, 0.11)); }
    float cloudK(vec2 wp){
      vec2 q = vWP.xz * 0.03 + uCloud; float n = vnoise(q) * 0.62 + vnoise(q * 2.6 + 3.1) * 0.38;
      return uCloudK * smoothstep(0.52, 0.72, n + (bayer(wp) - 0.5) * 0.05);
    }
    /* sun, sky and every street lamp and shop sign nearby (tLight holds their light, painted over the map) */
    vec3 cityLight(vec3 base, vec3 N, float sh, vec2 wp, float gloss){
      float cl = cloudK(wp), l = max(0.0, dot(N, uSun)) * sh * (1.0 - 0.55 * cl);
      float bn = (bayer(wp) - 0.5) * 0.05; l = max(0.0, floor((l + bn) * 14.0 + 0.5) / 14.0);
      vec3 V = vec3(0.0, uCS.y, uCS.x);
      vec3 amb = mix(uAmbG, uAmb, clamp(N.y * 0.5 + 0.5, 0.0, 1.0)) * (0.9 + 0.1 * dot(N, V));
      vec3 lamp = texture2D(tLight, (vWP.xz + N.xz * 0.75) / uLMap).rgb; lamp = lamp * lamp; lamp = lamp / (0.55 + lamp) * 1.42 * uLampK;
      lamp *= exp(-max(0.0, vWP.y - 2.4) * 0.5) * (0.62 + 0.38 * clamp(N.y * 0.6 + N.z * 0.55 + 0.25, 0.0, 1.0));
      vec3 c = base * (amb + uSunCol * l * 1.7 + lamp);
      /* a rim of light on round shapes, and shine on glossy ones */
      float fr = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
      c += (uSkyHi * 0.35 + uSunCol * 0.5 * max(0.0, dot(N, vec3(uSun.x, 0.0, uSun.z)))) * fr * (0.25 + gloss * 0.6) * (0.35 + lum(base));
      if (gloss > 0.01) { vec3 H = normalize(uSun + V); c += uSunCol * pow(max(0.0, dot(N, H)), 36.0) * gloss * 1.5 * sh; vec3 H2 = normalize(vec3(-0.2, 0.9, 0.35) + V); c += lamp * pow(max(0.0, dot(N, H2)), 24.0) * gloss * 0.7; c += uSkyHi * 0.10 * gloss * smoothstep(0.2, 1.0, N.y); }
      return c;
    }
    /* which way a surface faces, stored in the alpha channel so the outline pass can find creases */
    float faceCode(vec3 N){ vec3 q = step(vec3(-0.5), N) + step(vec3(0.5), N); return (q.x * 9.0 + q.y * 3.0 + q.z + 1.0) / 32.0; }
  `;
  const CUT = `
    if (uCut.w > 0.0 && vWP.y > 0.25) {
      vec2 sp = gl_FragCoord.xy / uRes * 2.0 - 1.0; vec2 d = sp - uCut.xy; d.x *= uRes.x / uRes.y * 0.72;
      float r = length(d);
      if (r < uCut.w && vVZ < uCut.z - 0.75) { if (bayer(wpx()) < smoothstep(uCut.w, uCut.w * 0.62, r) * 1.05) discard; }
    }`;

  /* every solid surface: walls, roofs, props, people. vSt = (style, floor height, column width, seed) */
  const SURF = `
    float gGloss = 0.0;
    /* what the glass reflects: the evening sky and a skyline across the street */
    vec3 skyRefl(float u, float v, float k){
      float sky = smoothstep(0.0, 9.0, v + vnoise(vec2(u * 0.25, k * 9.0)) * 3.0);
      vec3 c = mix(uSkyLo, uSkyHi, sky);
      float hs = 1.2 + 3.6 * h21(vec2(floor(u * 0.8 + k * 3.0), 4.0)); c = mix(c, vec3(0.055, 0.065, 0.07) + uAmbG * 0.22, step(v, hs) * 0.75);
      return c;
    }
    /* a room behind the glass: look down onto the floor, or across to the back wall with its shelves */
    vec3 room(float u, float v, float D, float k, float shop){
      float tp = uCS.y / uCS.x, yb = v - D * tp;
      vec3 wall = k < 0.25 ? vec3(0.62, 0.40, 0.24) : (k < 0.5 ? vec3(0.42, 0.44, 0.28) : (k < 0.75 ? vec3(0.66, 0.56, 0.42) : vec3(0.36, 0.30, 0.30)));
      if (yb < 0.0) { float z = v / tp, pl = floor(z * 7.0); return mix(vec3(0.34, 0.21, 0.12), vec3(0.44, 0.29, 0.17), h21(vec2(pl, k * 7.0))) * (0.55 + 0.5 * z / D); }
      vec3 c = wall * (0.72 + 0.4 * yb);
      if (shop > 0.5) {
        float sy = yb / 0.24, row = floor(sy), fy = fract(sy), iu = u / 0.105, it = floor(iu), h = h21(vec2(it, row) + k * 31.0);
        float on = step(fy, 0.14 + 0.62 * h) * step(0.14, fy) * step(0.12, fract(iu)) * step(0.16, h);
        vec3 ic = h < 0.35 ? vec3(0.85, 0.42, 0.14) : (h < 0.55 ? vec3(0.86, 0.80, 0.66) : (h < 0.72 ? vec3(0.40, 0.44, 0.22) : (h < 0.86 ? vec3(0.62, 0.17, 0.12) : vec3(0.22, 0.36, 0.42))));
        c = mix(c, ic, on); c = mix(c, vec3(0.20, 0.13, 0.08), step(fy, 0.13));
      } else {
        float a = abs(u - 0.4), pic = step(a, 0.13) * step(abs(yb - 0.42), 0.09); c = mix(c, vec3(0.8, 0.72, 0.55), pic * step(0.5, k));
        c = mix(c, vec3(0.16, 0.20, 0.12), step(length(vec2(u - 0.14, yb - 0.18) * vec2(1.0, 0.7)), 0.11) * step(k, 0.55));
      }
      return c;
    }
    void citySurf(inout vec3 c, inout vec3 em, vec3 N, vec2 wp){
      float st = floor(vSt.x + 0.5), r0 = h21(wp);
      if (st < 0.5) { c *= 0.985 + 0.03 * r0; return; }
      vec3 V = vec3(0.0, uCS.y, uCS.x);
      /* ---------- props and roofs (style 20+) ---------- */
      if (st >= 19.5) {
        if (st == 20.0 || st == 32.0) {                     /* leaves: ragged edges, clumps, single bright leaves */
          vec2 q = vec2(vWP.x + vWP.z * 0.37, vWP.y - vWP.z * 0.5);
          float n = fbm(q * 5.5 + vSt.w), lf = vnoise(q * 17.0 + vSt.w * 3.0), ed = dot(N, V);
          if (st == 20.0 && ed < 0.42 * lf + 0.1 * n) discard;
          c *= 0.62 + 0.75 * n; c = mix(c, c * vec3(1.5, 1.42, 1.0) + 0.012, smoothstep(0.68, 0.8, lf)); c *= mix(0.62, 1.0, smoothstep(0.12, 0.42, lf));
          c *= 0.78 + 0.22 * clamp(N.y + 0.5, 0.0, 1.0);
        } else if (st == 21.0) {                            /* pantiles */
          vec2 q = abs(N.x) > abs(N.z) ? vec2(vWP.z, -sign(N.x) * vWP.x + vWP.y) : vec2(vWP.x, vWP.y * 1.2 - vWP.z);
          float col = fract(q.x / 0.17), row = fract(q.y / 0.26), id = h21(vec2(floor(q.x / 0.17), floor(q.y / 0.26)));
          float rd = sin(col * 3.14159); c *= (0.5 + 0.72 * rd) * (0.86 + 0.26 * id); c *= mix(0.58, 1.0, smoothstep(0.0, 0.16, row)); c += c * 0.35 * smoothstep(0.86, 1.0, rd) * step(0.25, row);
        } else if (st == 22.0) {                            /* wood */
          vec2 q = N.y > 0.5 ? vWP.xz : vec2(abs(N.z) > 0.5 ? vWP.x : vWP.z, vWP.y); float pl = floor(q.y / 0.13), g = vnoise(vec2(q.x * 2.2 + pl * 7.0, q.y * 34.0));
          c *= (0.78 + 0.26 * h21(vec2(pl, 3.0)) + 0.16 * g) * mix(0.55, 1.0, step(0.1, fract(q.y / 0.13)));
        } else if (st == 23.0) {                            /* painted sheet metal with seams and rust */
          float s = fract((abs(N.x) > 0.6 ? vWP.z : vWP.x) / 0.32); c *= s < 0.08 ? 1.25 : (s < 0.16 ? 0.72 : 1.0); gGloss = 0.35;
          float ru = smoothstep(0.62, 0.78, fbm(vWP.xz * 0.9 + vWP.y * 0.7)); c = mix(c, c * vec3(0.72, 0.46, 0.3), ru * 0.55);
        } else if (st == 24.0) {                            /* shingles */
          vec2 q = abs(N.x) > abs(N.z) ? vec2(vWP.z, vWP.y) : vec2(vWP.x, vWP.y * 0.7 - vWP.z * 0.7); float row = floor(q.y / 0.14), tx = q.x / 0.24 + mod(row, 2.0) * 0.5;
          c *= (0.68 + 0.5 * h21(vec2(floor(tx), row))) * mix(0.55, 1.0, step(0.16, fract(q.y / 0.14))) * mix(0.75, 1.0, step(0.07, fract(tx)));
        } else if (st == 25.0 || st == 33.0) {              /* flat roofs: rolled membrane, patches, stains, standing water */
          vec2 p = vWP.xz; float sm = step(fract(p.x / 1.1), 0.03) * 0.16 + step(fract(p.y / 3.1 + floor(p.x / 1.1) * 0.37), 0.012) * 0.16, st2 = fbm(p * 0.7 + 3.0);
          c *= (0.76 + 0.4 * st2) * (1.0 - sm) * (0.95 + 0.1 * r0); c *= 1.0 - 0.3 * smoothstep(0.62, 0.7, vnoise(p * 0.42 + 11.0));
        } else if (st == 26.0) {                            /* glass roof */
          vec2 g = fract(vec2(vWP.x, vWP.z) / 0.62); float bar = max(step(g.x, 0.07), step(g.y, 0.09));
          vec3 gl = mix(vec3(0.16, 0.25, 0.24), uSkyHi, 0.35 + 0.35 * vnoise(vWP.xz * 0.6)); em += vec3(1.0, 0.68, 0.34) * 0.32 * uNight * (1.0 - bar) * vnoise(vWP.xz * 1.1);
          c = mix(gl, c * 0.75, bar); gGloss = 0.8;
        } else if (st == 27.0) {                            /* cut stone */
          vec2 q = N.y > 0.5 ? vWP.xz : vec2(abs(N.z) > 0.4 ? vWP.x : vWP.z, vWP.y); float row = floor(q.y / 0.4), bx = q.x / 0.9 + mod(row, 2.0) * 0.5;
          float j = max(step(fract(q.y / 0.4), 0.07), step(fract(bx), 0.03)); c *= (0.8 + 0.2 * h21(vec2(floor(bx), row)) + 0.18 * fbm(q * 3.0)) * mix(1.0, 0.62, j);
        } else if (st == 28.0) {                            /* ribbed panels */
          float m = fract((abs(N.x) > 0.6 ? vWP.z : vWP.x) / 0.16); c *= 0.72 + 0.42 * sin(m * 3.14159); c *= 0.88 + 0.2 * fbm(vec2(vWP.x * 1.3, vWP.y * 0.6 + vWP.z)); gGloss = 0.2;
        } else if (st == 29.0) {                            /* canvas */
          c *= 0.86 + 0.2 * vnoise(vec2(vWP.x * 2.0, vWP.y * 5.0 + vWP.z)) - 0.05 * r0;
        } else if (st == 30.0) { gGloss = 1.0; c *= 0.94 + 0.1 * vnoise(vWP.xz * 1.6 + vWP.y); }
        else if (st == 31.0) { { float rb = abs(fract(atan(N.x, N.z) * 1.6) - 0.5); em += c * (0.30 + 0.75 * uNight) * (0.72 + 0.5 * clamp(0.6 - N.y, 0.0, 1.0)) * mix(1.0, 0.82, step(0.44, rb)); c *= 0.5; } }
        else if (st == 36.0) {                              /* pools and fountains */
          float t = uTime, n = vnoise(vWP.xz * 3.4 + vec2(t * 0.5, -t * 0.3)) * 0.6 + vnoise(vWP.xz * 7.5 - t * 0.6) * 0.4, ca = smoothstep(0.06, 0.0, abs(vnoise(vWP.xz * 4.2 + vec2(t * 0.35, t * 0.2)) - 0.5));
          em += mix(uSkyLo, uSkyHi, smoothstep(0.36, 0.6, n)) * 0.17 * smoothstep(0.45, 0.72, n) + c * uNight * 0.22; c = c * (0.6 + 0.35 * n) + c * ca * 0.55; gGloss = 0.5; }
        else if (st == 35.0) {                              /* roll-up shutters */
          float rb = fract(vWP.y / 0.075); c *= (0.5 + 0.62 * sin(rb * 3.14159)) * (0.72 + 0.42 * fbm(vec2(vWP.x * 2.0, vWP.y * 1.2))); gGloss = 0.25; }
        else if (st == 34.0) {                              /* cloth: hoodies, jeans */
          c *= 0.9 + 0.12 * vnoise(vec2(wp) * 0.45) + 0.04 * r0;
        }
        return;
      }
      /* ---------- walls (styles 1..12) ---------- */
      bool front = abs(N.z) > 0.5;
      float u = front ? vWP.x : vWP.z, v = vWP.y, fh = vSt.y, cw = vSt.z, seed = vSt.w, org = fract(seed), v0 = st == 4.0 || st == 1.0 || st == 7.0 ? 2.3 : 0.0; seed = floor(seed);
      float grime = fbm(vec2(u * 0.8 + seed, v * 0.35)), streak = vnoise(vec2(u * 5.0 + seed, v * 0.5));
      float dirt = (0.74 + 0.4 * grime) * (1.0 - 0.16 * smoothstep(0.6, 0.95, streak)) * mix(0.72, 1.0, smoothstep(0.0, 0.55, v));
      /* street level: shops, roll-up shutters and doors */
      bool shopF = v < 2.3 && (st == 4.0 || st == 1.0 || st == 7.0);
      if (shopF) {
        float B = cw * 2.0, ub = u / B - org, id = floor(ub), t = h21(vec2(id, seed + 0.5)), a = fract(ub) * B, top = 1.93;
        if (st == 1.0) { float row = floor(v / 0.105), bx = u / 0.3 + mod(row, 2.0) * 0.5; c *= (0.78 + 0.34 * h21(vec2(floor(bx), row) + seed)) * mix(1.2, 1.0, step(0.26, fract(v / 0.105)) * step(0.06, fract(bx))); }
        c *= dirt;
        if (a < 0.13 || a > B - 0.13) { c *= a < 0.03 || a > B - 0.03 ? 0.7 : 1.05; return; }
        if (v > top) { c = c * 0.42; c *= v > top + 0.24 || v < top + 0.04 ? 1.7 : 1.0; return; }
        float dw = step(0.5, t) * step(abs(a - B * 0.5), 0.33), dfr = step(0.5, t) * step(abs(a - B * 0.5), 0.39) - dw;
        if (dfr > 0.5) { c = vec3(0.10, 0.10, 0.085); return; }
        if (dw < 0.5 && v < 0.36) { float pn = step(abs(fract(a * 1.6) - 0.5), 0.38) * step(abs(v - 0.15), 0.09); c = vec3(0.16, 0.15, 0.11) * (1.0 + 0.5 * pn); return; }
        if (dw > 0.5 && (v < 0.14 || abs(a - B * 0.5) > 0.27)) { c = vec3(0.14, 0.13, 0.10); return; }
        if (abs(v - 1.5) < 0.022 || (dw < 0.5 && abs(fract((a - 0.13) / (B - 0.26) * 2.0) - 0.0) < 0.03)) { c = vec3(0.12, 0.115, 0.09); return; }
        float k = h21(vec2(id + 7.0, seed)); vec3 rm = room(a, v, st == 7.0 ? 0.7 : 0.95, k, 1.0);
        float glow = (0.42 + 0.75 * uNight) * (0.72 + 0.5 * smoothstep(0.2, 1.8, v)); vec3 lc = st == 7.0 ? vec3(1.0, 0.58, 0.32) : mix(vec3(1.0, 0.74, 0.42), vec3(1.0, 0.86, 0.64), k);
        em += rm * lc * glow * 1.25; c = rm * 0.16;
        vec3 rf = skyRefl(u, v + 0.6, k); em += rf * 0.16 + vec3(0.9, 0.95, 1.0) * 0.07 * step(fract((a + v * 0.8) * 0.9 + k), 0.13);
        em *= 1.0 - 0.75 * smoothstep(0.1, 0.0, top - v); return;                      /* the frame's shadow on the glass */
      }
      float uu = u / cw - (v0 > 0.0 ? org * 2.0 : org), vv = (v - v0) / fh;
      vec2 cell = vec2(floor(uu), floor(vv)); float U = fract(uu) * cw, Y = fract(vv) * fh, rnd = h21(cell + seed * 7.31), kk = h21(cell + 9.1);
      float lit = step(0.46, rnd) * smoothstep(0.05, 0.5, uNight + 0.0), ww = min(cw * 0.6, 0.84), wh = fh * 0.56, wy = fh * 0.25, arch = 0.0, mull = 1.0; vec3 trim = vec3(0.60, 0.56, 0.46);
      if (st == 13.0) { float row = floor(v / 0.105), bx = u / 0.3 + mod(row, 2.0) * 0.5; c *= (0.74 + 0.4 * h21(vec2(floor(bx), row) + seed)) * mix(1.26, 1.0, step(0.26, fract(v / 0.105)) * step(0.06, fract(bx))) * dirt; return; }
      if (st == 1.0 || st == 9.0 || st == 4.0) {
        float row = floor(v / 0.105), bx = u / 0.3 + mod(row, 2.0) * 0.5; float brick = st == 4.0 ? step(0.45, h21(vec2(seed, 2.0))) : 1.0;
        vec3 bc = c * (0.72 + 0.42 * h21(vec2(floor(bx), row) + seed)) * mix(1.28, 1.0, step(0.26, fract(v / 0.105)) * step(0.06, fract(bx)));
        c = mix(c * (0.94 + 0.08 * r0), bc, brick); if (st == 9.0) trim = vec3(0.70, 0.64, 0.52);
      } else if (st == 2.0) { ww = cw - 0.05; wh = fh - 0.17; wy = 0.15; trim = c * 0.55 + 0.05; mull = 0.0; lit = step(0.62, rnd) * uNight; c = c * 0.45 + 0.06; }
      else if (st == 3.0) { ww = cw - 0.1; wh = fh * 0.5; wy = fh * 0.32; trim = c * 0.6; c *= 0.94 + 0.08 * r0; }
      else if (st == 5.0 || st == 11.0) {
        if (st == 11.0) c *= mix(0.62, 1.0, smoothstep(0.0, 0.2, fract(v / 0.12))); ww = min(0.52, cw * 0.44); wh = fh * 0.6; wy = fh * 0.2; trim = vec3(0.80, 0.77, 0.68);
        float sh = step(abs(abs(U - cw * 0.5) - ww * 0.5 - 0.13), 0.09) * step(wy, Y) * step(Y, wy + wh); vec3 shc = h21(vec2(seed)) < 0.5 ? vec3(0.13, 0.16, 0.10) : vec3(0.34, 0.13, 0.08); c = mix(c, shc * mix(0.65, 1.1, step(0.4, fract(Y / 0.055))), sh);
      } else if (st == 6.0) {
        float j = max(step(fract(v / 0.42), 0.05), step(fract(u / 0.84 + mod(floor(v / 0.42), 2.0) * 0.5), 0.025)); c *= mix(1.0, 0.7, j) * (0.92 + 0.1 * h21(vec2(floor(u / 0.84 + mod(floor(v / 0.42), 2.0) * 0.5), floor(v / 0.42))));
        ww = min(cw * 0.5, 1.0); wh = fh * 0.62; wy = fh * 0.1; arch = 1.0; trim = vec3(0.68, 0.62, 0.50);
      } else if (st == 7.0) { trim = vec3(0.52, 0.13, 0.08); ww = min(cw * 0.6, 0.7); float bx = floor(v / 0.105); c *= 0.9 + 0.12 * h21(vec2(floor(u / 0.3 + mod(bx, 2.0) * 0.5), bx)); }
      else if (st == 8.0) {
        float m = fract(u / 0.16); c *= 0.62 + 0.55 * sin(m * 3.14159); float ru = smoothstep(0.55, 0.75, fbm(vec2(u * 1.1, v * 0.5) + seed)); c = mix(c, vec3(0.30, 0.16, 0.08), ru * 0.6); gGloss = 0.2;
        float dr = step(abs(U - cw * 0.5), cw * 0.32) * step(v, 2.2) * step(0.45, h21(vec2(cell.x, seed))); if (dr > 0.5) { float e = step(cw * 0.3, abs(U - cw * 0.5)) + step(2.13, v); c = mix(vec3(0.17, 0.19, 0.13) * (0.7 + 0.5 * sin(fract(v / 0.09) * 3.14)), vec3(0.62, 0.34, 0.08), min(1.0, e)); }
        c *= dirt; return;
      } else if (st == 10.0) {
        c *= (0.84 + 0.24 * h21(vec2(floor(u / 0.42 + floor(v / 0.075) * 0.37), floor(v / 0.075)))) * mix(1.18, 1.0, step(0.22, fract(v / 0.075)));
        float fv = fh > 2.2 ? Y : Y, rb = step(0.95, fv) * step(fv, 1.72), a = fract(u / 0.55) * 0.55; c = mix(c, vec3(0.52, 0.45, 0.34), step(abs(fv - 0.9), 0.05) + step(abs(fv - 1.77), 0.05));
        if (rb > 0.5) { if (a < 0.05) { c = vec3(0.2, 0.13, 0.08); return; } float ln = max(max(step(abs(a - 0.3), 0.012), step(abs(fract((fv - 0.95) / 0.26) - 0.5), 0.04)), step(abs(abs(a - 0.3) - (fv - 1.3) * 0.5), 0.012)); vec3 gl = h21(floor(vec2(a / 0.12, fv / 0.13)) + 3.0) < 0.3 ? vec3(0.8, 0.5, 0.14) : (h21(floor(vec2(a / 0.12, fv / 0.13)) + 5.0) < 0.35 ? vec3(0.34, 0.4, 0.14) : vec3(0.78, 0.66, 0.42)); em += gl * (0.22 + 0.65 * uNight) * (1.0 - ln); c = vec3(0.04); return; }
        c *= dirt; return;
      } else if (st == 12.0) { c *= (0.84 + 0.24 * fbm(vec2(u * 0.6, v * 1.6) + 2.0)) * mix(0.72, 1.0, step(0.03, fract(v / 0.62))) * mix(0.86, 1.0, step(0.015, fract(u / 1.24))); c *= 1.0 - 0.4 * step(length(vec2(fract(u / 0.62) - 0.5, fract(v / 0.62) - 0.5)), 0.045); c *= dirt; return; }
      c *= dirt;
      float a = U - cw * 0.5, b = Y - wy, hw = ww * 0.5;
      float inside = step(abs(a), hw) * step(0.0, b) * step(b, wh), fr = step(abs(a), hw + 0.06) * step(-0.05, b) * step(b, wh + 0.09);
      if (arch > 0.5) { float yc = wh - hw, rr = length(vec2(a, b - yc)); if (b > yc) { inside = step(rr, hw); fr = step(rr, hw + 0.1); } }
      if (vv < 0.0 || (st != 2.0 && v > 90.0)) { inside = 0.0; fr = 0.0; }
      c = mix(c, trim * (0.8 + 0.25 * grime), fr);
      float dp = step(abs(a), hw + 0.12) * step(b, -0.05) * step(-0.62, b); c *= 1.0 - 0.22 * dp * smoothstep(-0.62, -0.05, b) * streak;   /* streaks under the sill */
      if (inside > 0.5) {
        float mm = mull * max(step(abs(a), 0.018), step(abs(b - wh * 0.5), 0.02)), shd = smoothstep(0.0, 0.13, (arch > 0.5 ? hw - length(vec2(a, max(0.0, b - (wh - hw)))) : wh - b));
        vec3 rf = skyRefl(u, v, kk);
        if (lit > 0.5) { vec3 rm = room(a + hw, b + 0.32, 0.55, kk, 0.0), lc = mix(vec3(1.0, 0.64, 0.30), vec3(1.0, 0.84, 0.58), h21(cell + 2.2)); float cur = step(hw * (0.45 + 0.4 * rnd), abs(a)); rm = mix(rm, vec3(0.72, 0.55, 0.36) * (0.8 + 0.3 * sin(a * 60.0)), cur * step(0.6, h21(cell + 5.5))); em += rm * lc * (0.5 + 0.95 * uNight) * (0.6 + 0.4 * shd) + rf * 0.06; c = vec3(0.03); }
        else { float bl = step(0.72, h21(cell + 6.1)) * step(wh * (0.3 + 0.4 * kk), b); em += mix(rf * (0.5 + 0.3 * vnoise(vec2(u * 2.0, v * 2.0))), vec3(0.0), bl) * mix(0.55, 1.0, shd); c = mix(vec3(0.035, 0.042, 0.04), vec3(0.36, 0.33, 0.26) * mix(0.7, 1.0, step(0.35, fract(b / 0.05))), bl); }
        if (mm > 0.5) { em *= 0.0; c = trim * 0.7; }
        gGloss = 0.0;
      }
    }`;

  /* the ground: x = ground type, y = plank direction. gWet: how much it mirrors the street above it */
  const GROUND = `
    float gWet = 0.0; float gGloss = 0.0;
    float crack(vec2 p, float w){ float n = vnoise(p * 1.1) + 0.45 * vnoise(p * 3.7); return 1.0 - smoothstep(0.0, w, abs(n - 0.72)); }
    void cityGround(inout vec3 c, inout vec3 em, vec2 wp){
      float t = floor(vSt.x + 0.5); vec2 p = vWP.xz; float px = 1.0 / uPx, pz = 1.0 / (uPx * uCS.y), r = h21(wp), big = fbm(p * 0.35), fine = fbm(p * 2.6);
      float pud = smoothstep(0.60, 0.635, vnoise(p * vec2(0.42, 0.55) + 5.3) * 0.72 + vnoise(p * 1.7 + 2.0) * 0.28);
      if (t == 1.0) {                                       /* asphalt: patches, tar lines, cracks */
        vec2 pc = floor(p / vec2(4.0, 2.7)); float ph = h21(pc + 0.7); c *= (0.78 + 0.34 * big + 0.12 * fine) * (0.9 + 0.2 * r) * (ph > 0.86 ? 0.74 : 1.0);
        float ck = crack(p * 0.8, 0.016) * step(0.45, vnoise(p * 0.18 + 7.0)); c *= 1.0 - 0.6 * ck; c += 0.05 * step(0.985, r);
        gWet = pud * 0.75 + 0.22 * smoothstep(0.35, 0.65, big); c *= mix(1.0, 0.62, gWet);
      } else if (t == 2.0 || t == 9.0) {                    /* concrete sidewalk: joints, gum, cracks, stains */
        vec2 f = fract(p), id = floor(p); float j = max(step(f.x, px * 1.2), step(f.y, pz * 1.2)), ed = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
        c *= (0.80 + 0.12 * h21(id) + 0.24 * fine * big + 0.08 * r) * mix(0.93, 1.0, smoothstep(0.0, 0.07, ed)) * mix(1.0, 0.5, j);
        float ck = crack(p * 0.6 + 9.0, 0.011) * step(0.66, h21(id + 4.0)); c *= 1.0 - 0.45 * ck;
        vec2 gu = floor(p * 3.0); vec2 go = fract(p * 3.0) - 0.3 - 0.4 * vec2(h21(gu), h21(gu + 3.0)); c *= 1.0 - 0.32 * step(length(go), 0.11) * step(0.86, h21(gu + 8.0));
        gWet = pud * 0.5; c *= mix(1.0, 0.66, pud * 0.85);
      } else if (t == 3.0) {                                /* grass: blades, dry patches, clover */
        float bl = vnoise(vec2(p.x * 26.0, p.y * 9.0)), dry = smoothstep(0.52, 0.72, big + 0.12 * fine); c = mix(c, vec3(0.32, 0.27, 0.10), dry * 0.55);
        c *= 0.60 + 0.62 * bl * (0.6 + 0.5 * fine) + 0.18 * big; c = mix(c, c * vec3(1.6, 1.5, 1.05), step(0.80, bl) * step(0.5, r));
        vec2 fl = floor(p * 5.0); float fh2 = h21(fl + 1.7); vec2 fo = fract(p * 5.0) - 0.5; c = mix(c, fh2 > 0.985 ? vec3(0.92, 0.86, 0.72) : vec3(0.9, 0.5, 0.14), step(0.965, fh2) * step(length(fo), 0.2));
      } else if (t == 4.0) {                                /* sand */
        float rip = sin(p.y * 7.0 + sin(p.x * 1.1) * 1.5 + fine * 5.0); c *= 0.86 + 0.14 * big + 0.06 * rip * smoothstep(0.4, 0.7, vnoise(p * 0.25)) + 0.1 * (r - 0.5);
        vec2 q = floor(p * 4.0); c *= 1.0 - 0.3 * step(length(fract(p * 4.0) - 0.5), 0.13) * step(0.95, h21(q));
      } else if (t == 5.0) {                                /* cobbles, damp between the stones */
        float row = floor(p.y / 0.21), q = p.x / 0.27 + mod(row, 2.0) * 0.5 + 0.16 * h21(vec2(row, 3.0)); vec2 f = vec2(fract(q) - 0.5, fract(p.y / 0.21) - 0.5); float id = h21(vec2(floor(q), row)), d = length(pow(abs(f) * vec2(1.02, 1.05), vec2(2.6)));
        float dome = smoothstep(0.25, 0.02, d); c *= (0.70 + 0.36 * id) * mix(0.42, 1.04, dome) * (0.92 + 0.16 * r) * (0.86 + 0.2 * big); c += c * 0.22 * smoothstep(0.16, 0.0, length(f - vec2(-0.12, -0.18)));
        gWet = pud * 0.6 * (1.0 - 0.4 * dome) + 0.12 * dome; c *= mix(1.0, 0.7, pud);
      } else if (t == 6.0) {                                /* the square: bluestone and brick bands, worn paint */
        vec2 id = floor(p), f = fract(p); float m6 = min(mod(id.x + 2.0, 7.0), mod(id.y + 1.0, 7.0));
        if (m6 < 0.5) { float row = floor(p.y * 4.0), q = p.x * 2.0 + mod(row, 2.0) * 0.5; c = vec3(0.36, 0.15, 0.085) * (0.7 + 0.5 * h21(vec2(floor(q), row))) * mix(1.0, 0.5, max(step(fract(p.y * 4.0), pz * 4.5), step(fract(q), px * 2.4))); }
        else { float sp = step(0.5, h21(id + 2.0)); vec2 f2 = sp > 0.5 ? vec2(fract(p.x * 2.0) * 0.5, f.y) : f; float j = max(step(f2.x, px * 1.2), step(f.y, pz * 1.2)); c *= (0.76 + 0.22 * h21(id * 1.31 + sp * floor(p.x * 2.0)) + 0.18 * fine) * mix(1.0, 0.5, j); }
        c *= 0.86 + 0.2 * big + 0.05 * r; gWet = pud * 0.62 + 0.05; c *= mix(1.0, 0.68, pud);
      } else if (t == 7.0) {                                /* boardwalk */
        float a = vSt.y > 0.5 ? p.x : p.y, b = vSt.y > 0.5 ? p.y : p.x, k = floor(a * 5.0), g = vnoise(vec2(b * 1.6 + k * 5.0, a * 60.0)), sh = h21(vec2(k, 2.0)) * 3.0, e = fract(b / 2.6 + sh);
        c *= (0.62 + 0.34 * h21(vec2(k, floor(b / 2.6 + sh))) + 0.22 * g) * mix(0.35, 1.0, smoothstep(0.02, 0.1, fract(a * 5.0))) * mix(0.4, 1.0, step(0.012, e)); c *= 1.0 - 0.6 * step(abs(e - 0.035), 0.012) * step(abs(abs(fract(a * 5.0) - 0.5) - 0.22), 0.07);
        gWet = pud * 0.3;
      } else if (t == 8.0 || t == 10.0) { float s = vnoise(p * 9.0); c *= 0.5 + 0.75 * s + 0.2 * r; }
      else if (t == 11.0) {                                 /* station marble, polished */
        vec2 f = fract(p); float ch = mod(floor(p.x) + floor(p.y), 2.0), ve = smoothstep(0.03, 0.0, abs(fbm(p * 1.4) - 0.5)); c *= mix(0.5, 0.82, ch) * (0.94 + 0.08 * fine) * (1.0 - 0.18 * ve) * mix(1.0, 0.6, max(step(f.x, px), step(f.y, pz))); gWet = 0.30;
      } else if (t == 12.0) {                               /* brick paving */
        float row = floor(p.y * 5.0), q = p.x * 2.4 + mod(row, 2.0) * 0.5, l = max(step(fract(p.y * 5.0), pz * 5.5), step(fract(q), px * 2.8)); c *= (0.60 + 0.5 * h21(vec2(floor(q), row)) + 0.14 * fine) * mix(1.0, 0.48, l) * (0.86 + 0.22 * big); gWet = pud * 0.6; c *= mix(1.0, 0.66, pud);
      } else if (t == 13.0) {
        vec2 q = p * vec2(0.7, 1.05); float row = floor(q.y), qx = q.x + mod(row, 2.0) * 0.5, l = max(step(fract(q.y), pz * 1.3), step(fract(qx), px)); c *= (0.76 + 0.24 * h21(vec2(floor(qx), row)) + 0.16 * fine) * mix(1.0, 0.5, l); gWet = pud * 0.4;
      } else { c *= 0.8 + 0.3 * fine + 0.1 * r; }
      gWet *= uWet;
    }`;

  function inject(mat, name) {
    mat.onBeforeCompile = (sh) => {
      for (const k in C.U) sh.uniforms[k] = C.U[k];
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aStyle; varying vec4 vSt; varying vec3 vWN; varying float vVZ; varying vec3 vWP;')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvWN = normalize(mat3(modelMatrix) * objectNormal);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt = aStyle * vec4(1.0, 0.000244140625, 0.000244140625, 0.00390625); vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;')
        .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR_ALPHA\nvColor.rgb *= vColor.rgb;\n#endif')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvVZ = -mvPosition.z;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + COMMON + (name === 'ground' ? GROUND : SURF))
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (name === 'ground' || name === 'dyn' || name === 'tex' ? '' : CUT))
        .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', `
          vec3 Nw = normalize(vWN); if (!gl_FrontFacing) Nw = -Nw;
          vec2 wpq = wpx(); vec3 cc = diffuseColor.rgb, emc = vec3(0.0);
          ${name === 'ground' ? 'cityGround(cc, emc, wpq);' : 'citySurf(cc, emc, Nw, wpq);'}
          float shd = 1.0;
          #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
            shd = receiveShadow ? getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]) : 1.0;
          #endif
          vec3 outgoingLight = cityLight(cc, Nw, shd, wpq, gGloss) + emc + totalEmissiveRadiance;`)
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + (name === 'tex' ? '' : 'gl_FragColor.a = faceCode(Nw);') + (name === 'ground' ? ' if (gWet > 0.04) gl_FragColor.a = 0.60 + 0.08 * clamp(gWet, 0.0, 1.0);' : ''));
    };
    mat.customProgramCacheKey = () => 'city5-' + name;
    return mat;
  }

  C.makeMaterials = function () {
    const M = {};
    M.solid = inject(new T.MeshLambertMaterial({ vertexColors: true }), 'solid');
    /* walls are open boxes (no north faces), so they cast shadows from their sunny side */
    M.solid.shadowSide = T.FrontSide;
    M.ground = inject(new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), 'ground');
    M.paint = inject(new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 'paint');
    M.dyn = inject(new T.MeshLambertMaterial({ vertexColors: true }), 'dyn');   /* moving things: no wall patterns, normal shadows */
    M.glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    M.glow.onBeforeCompile = (sh) => {
      for (const k in C.U) sh.uniforms[k] = C.U[k];
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vVZ; varying vec3 vWP; varying vec4 vSt; varying vec3 vWN;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvVZ = -mvPosition.z; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = vec3(0.0, 1.0, 0.0); vSt = vec4(0.0);').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= vColor.rgb;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlowK;' + COMMON)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + CUT)
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb *= uGlowK; gl_FragColor.a = 0.98;');
    };
    M.glow.customProgramCacheKey = () => 'city5-glow';
    M.water = new T.ShaderMaterial({
      uniforms: Object.assign({ tShore: { value: null }, uMap: { value: new T.Vector2(C.W, C.H) } }, C.U),
      vertexShader: 'varying vec3 vWP; varying float vVZ; varying vec4 vSt; varying vec3 vWN; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; vec4 mv = viewMatrix * w; vVZ = -mv.z; vSt = vec4(0.0); vWN = vec3(0.0, 1.0, 0.0); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D tShore; uniform vec2 uMap;' + COMMON + `
        void main(){
          vec2 p = vWP.xz, wp = wpx(); float t = uTime, r = h21(wp), d = texture2D(tShore, p / uMap).r * 8.0;
          vec2 w1 = vec2(p.x * 0.55 + t * 0.12, p.y * 1.5 - t * 0.35), w2 = vec2(p.x * 1.4 - t * 0.2, p.y * 3.6 + t * 0.5);
          float n = vnoise(w1) * 0.6 + vnoise(w2) * 0.4, n2 = vnoise(w2 * 2.3 + 4.0), sl = n - 0.5 + (n2 - 0.5) * 0.35;
          vec3 deep = vec3(0.016, 0.050, 0.056), shal = vec3(0.075, 0.185, 0.150);
          vec3 c = mix(shal, deep, smoothstep(0.55, 3.4, d + sl * 0.7)) * (uAmb * 1.5 + uSunCol * 0.7 + 0.12);
          c = mix(c, mix(uSkyLo, uSkyHi, smoothstep(-0.25, 0.3, sl)) * 0.8, 0.13 + 0.55 * smoothstep(0.05, 0.32, sl));
          c += uSunCol * 2.4 * smoothstep(0.245, 0.32, sl) * smoothstep(0.35, 0.75, vnoise(vec2(p.x * 0.35, p.y * 0.08 + t * 0.03)));
          vec3 lamp = texture2D(tLight, p / uLMap).rgb; c += lamp * lamp * 1.3 * uLampK * (0.12 + 0.9 * smoothstep(0.0, 0.28, sl));
          float lace = vnoise(p * vec2(2.4, 3.1) + vec2(t * 0.25, sin(t * 0.5) * 0.4)) * 0.6 + vnoise(p * 6.0 - t * 0.3) * 0.4, sw = 0.72 + 0.16 * sin(t * 0.8 + p.x * 0.35 + p.y * 0.21);
          float f = smoothstep(sw + 0.16, sw - 0.12, d) * smoothstep(0.36, 0.56, lace + 0.25 * smoothstep(0.75, 0.5, d)) + 0.55 * smoothstep(0.09, 0.0, abs(d - sw - 0.34 - 0.12 * n)) * step(0.52, lace);
          c = mix(c, vec3(0.80, 0.78, 0.70) * (uAmb * 1.2 + uSunCol * 0.9), clamp(f, 0.0, 0.92));
          c *= 1.0 - 0.2 * cloudK(wp);
          gl_FragColor = vec4(c * (0.97 + 0.06 * r), 0.97);
        }`
    });
    return M;
  };

  /* ---------- the geometry builder ---------- */
  const F = C.FACE = { TOP: 1, S: 2, N: 4, E: 8, W: 16, B: 32 };
  F.SEEN = F.TOP | F.S | F.W | F.E;           /* the camera sees tops and south faces; west and east cast the sun's shadows */
  F.ALL = 63;
  const ST0 = [0, 1, 1, 0];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  class Acc {
    constructor() { this.cap = 256; this.count = 0; this.ox = this.oz = 0; this.p = new Float32Array(768); this.n = new Int8Array(1024); this.c = new Uint8Array(1024); this.s = new Uint16Array(1024); this.i = []; }
    grow() { this.cap *= 2; for (const k of ['p', 'n', 'c', 's']) { const o = this[k], a = new o.constructor(this.cap * (k === 'p' ? 3 : 4)); a.set(o); this[k] = a; } }
    /* colours are stored as square roots (more steps in the dark), styles as fixed point */
    vert(x, y, z, nx, ny, nz, c, st) {
      if (this.count === this.cap) this.grow(); const k = this.count++, a = k * 3, b = k * 4; this.p[a] = x + this.ox; this.p[a + 1] = y; this.p[a + 2] = z + this.oz; this.n[b] = nx * 127; this.n[b + 1] = ny * 127; this.n[b + 2] = nz * 127;
      this.c[b] = Math.sqrt(Math.min(1, Math.max(0, c[0]))) * 255 + 0.5; this.c[b + 1] = Math.sqrt(Math.min(1, Math.max(0, c[1]))) * 255 + 0.5; this.c[b + 2] = Math.sqrt(Math.min(1, Math.max(0, c[2]))) * 255 + 0.5; this.c[b + 3] = 255;
      this.s[b] = st[0]; this.s[b + 1] = st[1] * 4096 + 0.5; this.s[b + 2] = st[2] * 4096 + 0.5; this.s[b + 3] = Math.min(65535, st[3] * 256 + 0.5);
    }
    /* a grid of shared corners: f(i, j) gives [x, y, z, nx, ny, nz] */
    grid(ni, nj, f, cl, st, flip) {
      const k = this.count; st = st || ST0; for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) { const v = f(i, j); this.vert(v[0], v[1], v[2], v[3], v[4], v[5], cl, st); }
      for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const a = k + j * (ni + 1) + i, b = a + 1, c = b + ni + 1, d = a + ni + 1; if (flip) this.i.push(a, c, b, a, d, c); else this.i.push(a, b, c, a, c, d); }
    }
    /* four corners, counter-clockwise seen from the front. nrm null: worked out from the corners */
    quad(a, b, c, d, n, cl, st) {
      const k = this.count; st = st || ST0; n = n || nrm(crs(sub(b, a), sub(c, a)));
      this.vert(a[0], a[1], a[2], n[0], n[1], n[2], cl, st); this.vert(b[0], b[1], b[2], n[0], n[1], n[2], cl, st);
      this.vert(c[0], c[1], c[2], n[0], n[1], n[2], cl, st); this.vert(d[0], d[1], d[2], n[0], n[1], n[2], cl, st);
      this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    tri(a, b, c, n, cl, st) {
      const k = this.count; st = st || ST0; n = n || nrm(crs(sub(b, a), sub(c, a)));
      this.vert(a[0], a[1], a[2], n[0], n[1], n[2], cl, st); this.vert(b[0], b[1], b[2], n[0], n[1], n[2], cl, st); this.vert(c[0], c[1], c[2], n[0], n[1], n[2], cl, st);
      this.i.push(k, k + 1, k + 2);
    }
    /* an axis-aligned box. top: the roof's colour, topSt its style */
    box(x0, y0, z0, x1, y1, z1, cl, st, faces, top, topSt) {
      faces = faces == null ? F.SEEN : faces; st = st || ST0; const tc = top || cl, ts = topSt || (top ? ST0 : st);
      if (faces & F.TOP) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], tc, ts);
      if (faces & F.S) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], cl, st);
      if (faces & F.N) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], cl, st);
      if (faces & F.E) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], cl, st);
      if (faces & F.W) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], cl, st);
      if (faces & F.B) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], cl, st);
    }
    /* a box whose top edges are bevelled by b (reads as rounded) */
    bevel(x0, y0, z0, x1, y1, z1, b, cl, st, top, topSt, faces) {
      faces = faces == null ? F.SEEN | F.N : faces; const yb = y1 - b, tc = top || cl, ts = topSt || st;
      this.box(x0, y0, z0, x1, yb, z1, cl, st, faces & ~F.TOP);
      this.quad([x0 + b, y1, z1 - b], [x1 - b, y1, z1 - b], [x1 - b, y1, z0 + b], [x0 + b, y1, z0 + b], [0, 1, 0], tc, ts);
      this.quad([x0, yb, z1], [x1, yb, z1], [x1 - b, y1, z1 - b], [x0 + b, y1, z1 - b], null, tc, ts);
      this.quad([x1, yb, z1], [x1, yb, z0], [x1 - b, y1, z0 + b], [x1 - b, y1, z1 - b], null, tc, ts);
      this.quad([x0, yb, z0], [x0, yb, z1], [x0 + b, y1, z1 - b], [x0 + b, y1, z0 + b], null, tc, ts);
      if (faces & F.N) this.quad([x1, yb, z0], [x0, yb, z0], [x0 + b, y1, z0 + b], [x1 - b, y1, z0 + b], null, tc, ts);
    }
    /* a slab whose top is smaller than its base (car cabins, roofs of kiosks) */
    frustum(x0, y0, z0, x1, y1, z1, ix, iz, cl, st, top, topSt) {
      const tc = top || cl, ts = topSt || st;
      const a = [x0, y0, z1], b = [x1, y0, z1], c = [x1, y0, z0], d = [x0, y0, z0];
      const A = [x0 + ix, y1, z1 - iz], B = [x1 - ix, y1, z1 - iz], Cc = [x1 - ix, y1, z0 + iz], D = [x0 + ix, y1, z0 + iz];
      this.quad(A, B, Cc, D, [0, 1, 0], tc, ts);
      this.quad(a, b, B, A, null, cl, st); this.quad(b, c, Cc, B, null, cl, st); this.quad(c, d, D, Cc, null, cl, st); this.quad(d, a, A, D, null, cl, st);
    }
    /* a flat rectangle on the ground (y = height) */
    flat(x0, z0, x1, z1, y, cl, st) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], cl, st); }
    /* a flat disc */
disc(x, y, z, r, n, cl, st) { const k = this.count; st = st || ST0; this.vert(x, y, z, 0, 1, 0, cl, st); for (let q = 0; q <= n; q++) { const a = q / n * Math.PI * 2; this.vert(x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0, 1, 0, cl, st); } for (let q = 0; q < n; q++) this.i.push(k, k + q + 2, k + q + 1); }
    /* a cylinder or cone (r1 = top radius), n sides, smooth sides */
    cyl(x, y0, z, r0, y1, r1, n, cl, st, cap, top, topSt) {
      const sl = (r0 - r1) / Math.max(0.01, y1 - y0), rm = Math.max(r0, r1); if (n > 4) n = Math.max(Math.min(n, 12), rm > 3 ? 40 : rm > 1 ? 26 : rm > 0.4 ? 18 : rm > 0.12 ? 10 : 6);
      const flat = n <= 4;
      if (flat) for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1); this.quad([x + c1 * r0, y0, z + s1 * r0], [x + c0 * r0, y0, z + s0 * r0], [x + c0 * r1, y1, z + s0 * r1], [x + c1 * r1, y1, z + s1 * r1], nrm([Math.cos((a0 + a1) / 2), sl, Math.sin((a0 + a1) / 2)]), cl, st); }
      else this.grid(n, 1, (i, j) => { const a = -i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = nrm([c, sl, s]), r = j ? r1 : r0; return [x + c * r, j ? y1 : y0, z + s * r, q[0], q[1], q[2]]; }, cl, st);
      if (cap !== false && r1 > 0.001) this.disc(x, y1, z, r1, n, top || cl, topSt || st);
    }
    /* a ball with smooth normals; sy squashes it; v0..v1 limit it (0..1 of the way from top to bottom) */
    ball(x, y, z, r, cl, st, sy, nU, nV, v0f, v1f) {
      sy = sy || 1; const lo = r > 3 ? 30 : r > 0.8 ? 20 : r > 0.3 ? 14 : r > 0.1 ? 9 : 6; nU = nU < 0 ? -nU : lo; nV = nV < 0 ? -nV : Math.max(3, Math.round(lo * 0.62)); const vA = (v0f || 0) * Math.PI, vB = (v1f == null ? 1 : v1f) * Math.PI;
      if (v0f || v1f != null) nV = Math.max(3, Math.round(nV * ((v1f == null ? 1 : v1f) - (v0f || 0)) + 1));
      this.grid(nU, nV, (i, j) => { const u = i / nU * Math.PI * 2, v = vA + (vB - vA) * j / nV, a = Math.sin(v) * Math.cos(u), b = Math.cos(v), c = Math.sin(v) * Math.sin(u), q = nrm([a, b / sy, c]); return [x + a * r, y + b * r * sy, z + c * r, q[0], q[1], q[2]]; }, cl, st);
    }
    dome(x, y, z, r, cl, st, sy) { this.ball(x, y, z, r, cl, st, sy, 14, 5, 0, 0.5); }
    /* a cluster of balls: a tree canopy or a bush */
    blob(x, y, z, r, cl, st, seed) {
      st = st || ST0; const R = C.rng((seed || 7) + 11), S2 = (k) => [st[0], st[1], st[2], R() * 60], n = r > 0.7 ? 15 : r > 0.34 ? 7 : 4;
      this.ball(x, y - r * 0.05, z, r * 0.78, shade(cl, 0.62), S2(), 0.82, -9, -6);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, el = Math.acos(1 - 1.55 * t), a = k * 2.39996 + R() * 0.5, d = r * (0.6 + R() * 0.14), q = r * (n > 10 ? 0.4 : 0.52) * (0.85 + R() * 0.35);
        const lift = Math.cos(el); this.ball(x + Math.cos(a) * Math.sin(el) * d, y + lift * d * 0.82, z + Math.sin(a) * Math.sin(el) * d, q, shade(cl, 0.82 + 0.26 * Math.max(0, lift) + R() * 0.12), S2(), 0.88, r > 0.5 ? -8 : -7, r > 0.5 ? -6 : -5);
      }
    }
    cylX(x0, x1, y, z, r, n, cl, st, capC) {
      this.grid(n, 1, (i, j) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [j ? x1 : x0, y + c * r, z + s * r, 0, c, s]; }, cl, st);
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2, y0 = Math.cos(a), z0 = Math.sin(a), y1 = Math.cos(b), z1 = Math.sin(b); this.tri([x1, y, z], [x1, y + y0 * r, z + z0 * r], [x1, y + y1 * r, z + z1 * r], [1, 0, 0], capC || cl, st); this.tri([x0, y, z], [x0, y + y1 * r, z + z1 * r], [x0, y + y0 * r, z + z0 * r], [-1, 0, 0], capC || cl, st); }
    }
    /* a skin over rings: rings = [[z, half width, bottom y, top y, roundness], ...], used for car bodies */
    skin(rings, m, cl, st, colAt) {
      st = st || ST0; const P = (r, k) => { const a = k / m * Math.PI * 2, e = 2 / (r[4] || 4), c = Math.cos(a), s = Math.sin(a), h = (r[3] - r[2]) / 2; return [Math.sign(c) * Math.pow(Math.abs(c), e) * r[1], r[2] + h + Math.sign(s) * Math.pow(Math.abs(s), e) * h, r[0]]; };
      const G = rings.map((r) => Array.from({ length: m }, (_, k) => P(r, k)));
      const N = (i, k) => { const a = G[Math.max(0, i - 1)][k], b = G[Math.min(G.length - 1, i + 1)][k], c = G[i][(k + m - 1) % m], d = G[i][(k + 1) % m]; return nrm(crs(sub(d, c), sub(b, a))); };
      if (!colAt) this.grid(m, G.length - 1, (k, i) => { const p = G[i][k % m], n = N(i, k % m); return [p[0], p[1], p[2], n[0], n[1], n[2]]; }, cl, st);
      else for (let i = 0; i < G.length - 1; i++) for (let k = 0; k < m; k++) { const k2 = (k + 1) % m, kk = this.count, c = colAt ? colAt(i, k / m) : cl; for (const [a, b] of [[i, k], [i, k2], [i + 1, k2], [i + 1, k]]) { const p = G[a][b], n = N(a, b); this.vert(p[0], p[1], p[2], n[0], n[1], n[2], c, st); } this.i.push(kk, kk + 1, kk + 2, kk, kk + 2, kk + 3); }
      for (const [e, s] of [[0, -1], [G.length - 1, 1]]) { const r = rings[e], ct = [0, (r[2] + r[3]) / 2, r[0]]; for (let k = 0; k < m; k++) { const a = G[e][k], b = G[e][(k + 1) % m]; if (s > 0) this.tri(ct, a, b, [0, 0, 1], cl, st); else this.tri(ct, b, a, [0, 0, -1], cl, st); } }
    }
    /* a tapered limb from a to b with round ends */
    limb(a, b, ra, rb, cl, st) {
      const d = nrm(sub(b, a)), s = nrm(crs(d, Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), t = crs(d, s), n = Math.max(ra, rb) > 0.05 ? 9 : 6; this.grid(n, 1, (i, j) => { const g2 = i / n * Math.PI * 2, c = Math.cos(g2), v = Math.sin(g2), m = [s[0] * c + t[0] * v, s[1] * c + t[1] * v, s[2] * c + t[2] * v], p = j ? b : a, r = j ? rb : ra; return [p[0] + m[0] * r, p[1] + m[1] * r, p[2] + m[2] * r, m[0], m[1], m[2]]; }, cl, st);
      if (Math.max(ra, rb) < 0.024) return;
      this.ball(a[0], a[1], a[2], ra, cl, st, 1, -8, -5); this.ball(b[0], b[1], b[2], rb, cl, st, 1, -8, -5);
    }
    /* a bar from a to b, w wide and h tall (ridge caps, rails) */
    bar(a, b, w, h, cl, st) {
      const d = nrm(sub(b, a)); let s = nrm(crs(d, [0, 1, 0])); if (Math.abs(d[1]) > 0.99) s = [1, 0, 0]; const u = crs(s, d);
      const P = (p, i, j) => [p[0] + s[0] * w / 2 * i + u[0] * h * j, p[1] + s[1] * w / 2 * i + u[1] * h * j, p[2] + s[2] * w / 2 * i + u[2] * h * j];
      this.quad(P(a, -1, 1), P(a, 1, 1), P(b, 1, 1), P(b, -1, 1), null, cl, st); this.quad(P(a, 1, 0), P(b, 1, 0), P(b, 1, 1), P(a, 1, 1), null, cl, st);
      this.quad(P(b, -1, 0), P(a, -1, 0), P(a, -1, 1), P(b, -1, 1), null, cl, st); this.quad(P(a, -1, 0), P(a, 1, 0), P(a, 1, 1), P(a, -1, 1), null, cl, st); this.quad(P(b, 1, 0), P(b, -1, 0), P(b, -1, 1), P(b, 1, 1), null, cl, st);
    }
    /* a flat ring on the ground, its segments taking the colours in turn */
    ring(x, y, z, r0, r1, n, cols, st) {
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2, c0 = Math.cos(a), s0 = Math.sin(a), c1 = Math.cos(b), s1 = Math.sin(b);
        this.quad([x + c0 * r1, y, z + s0 * r1], [x + c0 * r0, y, z + s0 * r0], [x + c1 * r0, y, z + s1 * r0], [x + c1 * r1, y, z + s1 * r1], [0, 1, 0], cols[k % cols.length], st); }
    }
    /* a gable roof with the ridge along x (slopes face south and north) */
    gableX(x0, y0, z0, x1, z1, h, cl, st, gableCl, gst) {
      const zm = (z0 + z1) / 2, y1 = y0 + h, g = gableCl || cl;
      this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, zm], [x0, y1, zm], null, cl, st);
      this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, zm], [x1, y1, zm], null, cl, st);
      this.tri([x0, y0, z0], [x0, y0, z1], [x0, y1, zm], [-1, 0, 0], g, gst);
      this.tri([x1, y0, z1], [x1, y0, z0], [x1, y1, zm], [1, 0, 0], g, gst);
    }
    /* a gable roof with the ridge along z: the triangle faces south, towards the camera */
    gableZ(x0, y0, z0, x1, z1, h, cl, st, gableCl, gst) {
      const xm = (x0 + x1) / 2, y1 = y0 + h, g = gableCl || cl;
      this.quad([x0, y0, z0], [x0, y0, z1], [xm, y1, z1], [xm, y1, z0], null, cl, st);
      this.quad([x1, y0, z1], [x1, y0, z0], [xm, y1, z0], [xm, y1, z1], null, cl, st);
      this.tri([x0, y0, z1], [x1, y0, z1], [xm, y1, z1], [0, 0, 1], g, gst);
      this.tri([x1, y0, z0], [x0, y0, z0], [xm, y1, z0], [0, 0, -1], g, gst);
    }
    /* a hip roof with overhanging eaves. lift > 0 turns the corners up (a pagoda roof) */
    hip(x0, z0, x1, z1, y, h, ov, cl, st, lift) {
      x0 -= ov; z0 -= ov; x1 += ov; z1 += ov; lift = lift || 0;
      const w = x1 - x0, d = z1 - z0, y1 = y + h, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
      let r0, r1;
      if (w >= d) { r0 = [x0 + d / 2, y1, zm]; r1 = [x1 - d / 2, y1, zm]; } else { r0 = [xm, y1, z0 + w / 2]; r1 = [xm, y1, z1 - w / 2]; }
      const a = [x0, y + lift, z1], b = [x1, y + lift, z1], c = [x1, y + lift, z0], e = [x0, y + lift, z0];
      const ms = [xm, y, z1], me = [x1, y, zm], mn = [xm, y, z0], mw = [x0, y, zm];
      if (w >= d) {
        this.quad(a, ms, [xm, y1, zm], r0, null, cl, st); this.quad(ms, b, r1, [xm, y1, zm], null, cl, st);
        this.quad(c, mn, [xm, y1, zm], r1, null, cl, st); this.quad(mn, e, r0, [xm, y1, zm], null, cl, st);
        this.tri(e, mw, r0, null, cl, st); this.tri(mw, a, r0, null, cl, st);
        this.tri(b, me, r1, null, cl, st); this.tri(me, c, r1, null, cl, st);
      } else {
        this.quad(e, mw, [xm, y1, zm], r0, null, cl, st); this.quad(mw, a, r1, [xm, y1, zm], null, cl, st);
        this.quad(b, me, [xm, y1, zm], r1, null, cl, st); this.quad(me, c, r0, [xm, y1, zm], null, cl, st);
        this.tri(a, ms, r1, null, cl, st); this.tri(ms, b, r1, null, cl, st);
        this.tri(c, mn, r0, null, cl, st); this.tri(mn, e, r0, null, cl, st);
      }
    }
    /* a barrel vault along x: half a cylinder of radius r over z0..z1 */
    vaultX(x0, x1, y, z0, z1, n, cl, st, ends) {
      const zm = (z0 + z1) / 2, r = (z1 - z0) / 2; this.grid(1, n, (i, j) => { const a = j / n * Math.PI; return [i ? x1 : x0, y + Math.sin(a) * r, zm + Math.cos(a) * r, 0, Math.sin(a), Math.cos(a)]; }, cl, st);
      if (ends) for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI, a1 = (k + 1) / n * Math.PI, p0 = [zm + Math.cos(a0) * r, y + Math.sin(a0) * r], p1 = [zm + Math.cos(a1) * r, y + Math.sin(a1) * r]; this.tri([x0, y, zm], [x0, p0[1], p0[0]], [x0, p1[1], p1[0]], [-1, 0, 0], ends, st); this.tri([x1, y, zm], [x1, p1[1], p1[0]], [x1, p0[1], p0[0]], [1, 0, 0], ends, st); }
    }
    geometry(still) {
      let I = this.i, n = this.count, P = this.p, N = this.n, Cc = this.c, S = this.s;
      if (still) {
        const keep = [], V = [0, Math.sin(C.PITCH), Math.cos(C.PITCH)], SUN = [[-0.52, 0.74, 0.44], [-0.86, 0.46, 0.42], [-0.4, 0.8, 0.4]];
        for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-7) continue;
          if (y * V[1] + z * V[2] > 0.004 * l || (still !== 'glow' && l > 0.012 && SUN.some((q) => x * q[0] + y * q[1] + z * q[2] > 0.08 * l))) keep.push(I[t], I[t + 1], I[t + 2]); }
        const map = new Int32Array(n).fill(-1); let m = 0; for (let t = 0; t < keep.length; t++) { const v = keep[t]; if (map[v] < 0) map[v] = m++; keep[t] = map[v]; }
        const P2 = new Float32Array(m * 3), N2 = new Int8Array(m * 4), C2 = new Uint8Array(m * 4), S2 = new Uint16Array(m * 4); for (let v = 0; v < n; v++) { const d = map[v]; if (d < 0) continue; for (let q = 0; q < 3; q++) P2[d * 3 + q] = P[v * 3 + q]; for (let q = 0; q < 4; q++) { N2[d * 4 + q] = N[v * 4 + q]; C2[d * 4 + q] = Cc[v * 4 + q]; S2[d * 4 + q] = S[v * 4 + q]; } }
        P = P2; N = N2; Cc = C2; S = S2; I = keep; n = m;
      } else { P = P.slice(0, n * 3); N = N.slice(0, n * 4); Cc = Cc.slice(0, n * 4); S = S.slice(0, n * 4); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('color', new T.BufferAttribute(Cc, 4, true)); g.setAttribute('aStyle', new T.BufferAttribute(S, 4, false));
      g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); this.p = this.n = this.c = this.s = this.i = null; return g;
    }
  }
  const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  C.shade = shade; C.Acc = Acc; C.ST0 = ST0;
  C.st = (style, fh, cw, seed) => [style, fh || 1, cw || 1, seed || 0];

  /* chunks: one accumulator per material per 32 x 32 tiles */
  const CH = 32;
  C.Chunks = class {
    constructor() { this.m = new Map(); }
    acc(kind, x, z) {
      const cx = Math.max(0, Math.min(6, Math.floor(x / CH))), cz = Math.max(0, Math.min(6, Math.floor(z / CH)));
      const key = kind + ':' + cx + ':' + cz; let a = this.m.get(key);
      if (!a) { a = new Acc(); a.kind = kind; this.m.set(key, a); }
      return a;
    }
    build(scene, M, shadows) {
      const meshes = [];
      this.m.forEach((a) => {
        if (!a.count) return;
        const mesh = new T.Mesh(a.geometry(a.kind === 'solid' ? true : 'glow'), M[a.kind]);
        mesh.matrixAutoUpdate = false; mesh.updateMatrix();
        mesh.castShadow = shadows && a.kind === 'solid';
        mesh.receiveShadow = a.kind !== 'glow';
        mesh.userData.kind = a.kind;
        scene.add(mesh); meshes.push(mesh);
      });
      return meshes;
    }
  };

  /* ---------- a 5 x 7 pixel font for signs in the world ---------- */
  const GL = {
    A: '.###.#...##...#######...##...##...#', B: '####.#...##...#####.#...##...#####.', C: '.###.#...##....#....#....#...#.###.', D: '####.#...##...##...##...##...#####.',
    E: '######....#....####.#....#....#####', F: '######....#....####.#....#....#....', G: '.###.#...##....#.####...##...#.####', H: '#...##...##...#######...##...##...#',
    I: '.###...#....#....#....#....#...###.', J: '..###...#....#....#....#.#..#..##..', K: '#...##..#.#.#..##...#.#..#..#.#...#', L: '#....#....#....#....#....#....#####',
    M: '#...###.###.#.##.#.##...##...##...#', N: '#...##...###..##.#.##..###...##...#', O: '.###.#...##...##...##...##...#.###.', P: '####.#...##...#####.#....#....#....',
    Q: '.###.#...##...##...##.#.##..#..##.#', R: '####.#...##...#####.#.#..#..#.#...#', S: '.#####....#.....###.....#....#####.', T: '#####..#....#....#....#....#....#..',
    U: '#...##...##...##...##...##...#.###.', V: '#...##...##...##...##...#.#.#...#..', W: '#...##...##...##.#.##.#.##.#.#.#.#.', X: '#...##...#.#.#...#...#.#.#...##...#',
    Y: '#...##...#.#.#...#....#....#....#..', Z: '#####....#...#...#...#...#....#####',
    0: '.###.#...##..###.#.###..##...#.###.', 1: '..#...##....#....#....#....#...###.', 2: '.###.#...#....#...#...#...#...#####', 3: '####.....#....#.###.....#....#####.',
    4: '...#...##..#.#.#..#.#####...#....#.', 5: '######....####.....#....##...#.###.', 6: '..##..#...#....####.#...##...#.###.', 7: '#####....#...#...#...#....#....#...',
    8: '.###.#...##...#.###.#...##...#.###.', 9: '.###.#...##...#.####....#...#..##..',
    '.': '..........................##...##..', ',': '.....................##....#...#...', ':': '......##...##.........##...##......', '!': '..#....#....#....#....#.........#..',
    '-': '................###................', "'": '..#....#...#.......................', '&': '.##..#..#.#.#...#...#.#.##..#..##.#', '#': '.#.#..#.#.#####.#.#.#####.#.#..#.#.',
    '/': '....#...#....#...#...#....#...#....', '?': '.###.#...#....#...#...#.........#..', '+': '.......#....#..#####..#....#.......', '·': '.................#.................',
    '(': '...#...#...#....#....#.....#.....#.', ')': '.#.....#.....#....#....#...#...#...', '*': '.......#.#.#.###.#.#.#.............', '%': '##...##..#...#...#...#...#..##...##'
  };
  /* trims empty columns off punctuation so it sits close */
  const glyph = (ch) => { const s = GL[ch]; if (!s) return null; let a = 0, b = 4; if (!/[A-Z0-9]/.test(ch)) { const colOn = (c) => { for (let r = 0; r < 7; r++) if (s[r * 5 + c] === '#') return true; return false; }; while (a < 4 && !colOn(a)) a++; while (b > a && !colOn(b)) b--; } return { s, a, b }; };
  C.pixWidth = function (text, sc) { sc = sc || 1; let w = 0; for (const ch of String(text).toUpperCase()) { if (ch === ' ') { w += 3 * sc; continue; } const g = glyph(ch); if (!g) continue; w += (g.b - g.a + 2) * sc; } return Math.max(0, w - sc); };
  /* draws text with the pixel font onto a 2D canvas context; x is the left edge, y the top */
  C.pixText = function (g, text, x, y, sc, color, shadow) {
    sc = sc || 1; x = Math.round(x); y = Math.round(y);
    const draw = (ox, oy, c) => { let cx = x + ox; g.fillStyle = c; for (const ch of String(text).toUpperCase()) { if (ch === ' ') { cx += 3 * sc; continue; } const gl = glyph(ch); if (!gl) continue; for (let r = 0; r < 7; r++) for (let k = gl.a; k <= gl.b; k++) if (gl.s[r * 5 + k] === '#') g.fillRect(cx + (k - gl.a) * sc, y + oy + r * sc, sc, sc); cx += (gl.b - gl.a + 2) * sc; } };
    if (shadow) draw(0, sc, shadow);
    draw(0, 0, color);
  };
  /* the biggest whole-number scale at which text fits in w x h pixels */
  C.pixFit = function (text, w, h, max) { let sc = max || 4; while (sc > 1 && (C.pixWidth(text, sc) > w || 7 * sc > h)) sc--; return sc; };

  /* canvas textures. pixel: hard pixels, no smoothing (signs drawn at their real size on screen) */
  C.canvasTex = function (w, h, draw, pixel) {
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = !pixel; draw(g, cv.width, cv.height);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace;
    if (pixel) { t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; } else t.anisotropy = 4;
    t.userData = { cv, g };
    return t;
  };
  /* pixel size of a sign w x h world units: upright signs are squashed by the camera's tilt */
  C.signPx = (w, h, tilted) => [Math.round(w * 16), Math.round(h * 16 * (tilted ? 1 : Math.cos(C.PITCH)))];
  /* a flat sign facing south, centred on x, bottom at y. tilted: leans back to face the camera */
  C.sign = function (scene, tex, x, y, z, w, h, glow, tilted) {
    const mat = glow ? new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }) : C.texMat({ map: tex, transparent: true });
    C.keepAlpha(mat);
    if (glow) mat.onBeforeCompile = (sh) => { sh.uniforms.uGlowK = C.U.uGlowK; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlowK;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb *= 0.35 + 0.75 * uGlowK;'); };
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    if (tilted) { m.rotation.x = -(Math.PI / 2 - C.PITCH); m.position.set(x, y + Math.cos(Math.PI / 2 - C.PITCH) * h / 2, z - Math.sin(Math.PI / 2 - C.PITCH) * h / 2); }
    else m.position.set(x, y + h / 2, z);
    m.matrixAutoUpdate = false; m.updateMatrix(); m.renderOrder = 2;
    scene.add(m); return m;
  };
  /* a picture lit like everything else in the city */
  C.texMat = (o) => inject(new T.MeshLambertMaterial(o), 'tex');
  /* see-through materials must not change the alpha channel (it holds the face code for outlines) */
  C.keepAlpha = function (mat) {
    mat.blending = T.CustomBlending; mat.blendEquation = T.AddEquation;
    mat.blendSrc = mat.userData.add ? T.SrcAlphaFactor : T.SrcAlphaFactor; mat.blendDst = mat.userData.add ? T.OneFactor : T.OneMinusSrcAlphaFactor;
    mat.blendSrcAlpha = T.ZeroFactor; mat.blendDstAlpha = T.OneFactor;
    return mat;
  };
  C.addMat = function (opts) { const m = new T.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, toneMapped: false }, opts)); m.userData.add = true; return C.keepAlpha(m); };

  /* ---------- the picture: draw small, then outlines, soft corner shadows, wet reflections, glow, haze and
     colour grading, then scale up with hard pixels ---------- */
  C.Pipe = class {
    constructor(renderer) {
      this.r = renderer;
      const ext = renderer.getContext().getExtension('EXT_color_buffer_float') || renderer.getContext().getExtension('EXT_color_buffer_half_float');
      this.type = ext ? T.HalfFloatType : T.UnsignedByteType;
      const quad = new T.PlaneGeometry(2, 2), VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
      this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const mat = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false });
      this.bright = mat({ tCol: { value: null }, uTx: { value: new T.Vector2() } }, `
        uniform sampler2D tCol; uniform vec2 uTx; varying vec2 vUv;
        void main(){ vec3 s = vec3(0.0); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec3 c = min(texture2D(tCol, vUv + (vec2(float(x), float(y)) * 2.0 - 1.0) * uTx).rgb, vec3(4.0)); float l = max(c.r, max(c.g, c.b)); s += c * smoothstep(0.62, 1.25, l); } gl_FragColor = vec4(s * 0.25, 1.0); }`);
      this.blur = mat({ tSrc: { value: null }, uDir: { value: new T.Vector2() } }, `
        uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
        void main(){ vec3 s = texture2D(tSrc, vUv).rgb * 0.19; for (int i = 1; i < 6; i++) { float w = 0.162 * exp(-float(i * i) / 13.0) ; s += (texture2D(tSrc, vUv + uDir * float(i) * 1.5).rgb + texture2D(tSrc, vUv - uDir * float(i) * 1.5).rgb) * w; } gl_FragColor = vec4(s, 1.0); }`);
      this.post = mat({
        tCol: { value: null }, tDep: { value: null }, tGlow: { value: null }, uTx: { value: new T.Vector2() }, uRange: { value: 300 }, uThr: { value: 0.32 }, uNight: C.U.uNight, uPx: C.U.uPx, uCS: C.U.uCS, uTime: C.U.uTime,
        uOut: { value: new T.Color(0.34, 0.3, 0.3) }, uSkyHi: C.U.uSkyHi, uSkyLo: C.U.uSkyLo, uHaze: { value: new T.Vector4(0.6, 0.35, 0.2, 0.3) }, uShift: { value: new T.Vector2() }, uGlow: { value: 1 }, uFx: { value: 1 }, uExp: { value: 1.1 }
      }, `
        uniform sampler2D tCol, tDep, tGlow; uniform vec2 uTx, uCS, uShift; uniform float uRange, uThr, uNight, uPx, uTime, uGlow, uFx, uExp; uniform vec3 uOut, uSkyHi, uSkyLo; uniform vec4 uHaze; varying vec2 vUv;
        float D(vec2 o){ return texture2D(tDep, vUv + o * uTx).x * uRange; }
        vec4 Cl(vec2 o){ return texture2D(tCol, vUv + o * uTx); }
        float lum(vec3 c){ return dot(c, vec3(0.3, 0.59, 0.11)); }
        float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
        vec3 toS(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
        float pair(vec2 o, float d){ float a = D(o) - d, b = D(-o) - d; float m = -(a + b) * 0.5; return clamp(m * 1.9, 0.0, 1.0) * step(m, 1.5) * step(abs(a), 2.4) * step(abs(b), 2.4); }
        void main(){
          vec4 c = Cl(vec2(0.0)); float d = D(vec2(0.0)); vec3 col = c.rgb; vec2 wp = floor(vUv / uTx) + uShift;
          bool raw = c.a > 0.995;
          if (!raw && c.a > 0.001) {
            /* soft shadow in corners and where things touch the ground */
            if (uFx > 0.5) { float k = uPx / 36.0, ao = 0.0; ao += pair(vec2(0.0, 5.0) * k, d) + pair(vec2(5.0, 0.0) * k, d) + pair(vec2(3.5, 3.5) * k, d) + pair(vec2(-3.5, 3.5) * k, d); ao += 0.6 * (pair(vec2(0.0, 11.0) * k, d) + pair(vec2(11.0, 0.0) * k, d)); col *= 1.0 - 0.42 * clamp(ao * 0.5, 0.0, 1.0); }
            /* outlines, and light on edges */
            vec4 cu = Cl(vec2(0.0, 1.0)), cd = Cl(vec2(0.0, -1.0)), cl = Cl(vec2(-1.0, 0.0)), cr = Cl(vec2(1.0, 0.0));
            float du = D(vec2(0.0, 1.0)), ddn = D(vec2(0.0, -1.0)), dl = D(vec2(-1.0, 0.0)), dr = D(vec2(1.0, 0.0));
            float far = max(max(du, ddn), max(dl, dr)) - d;
            if (far > uThr) col *= mix(uOut, vec3(0.62), 0.25 * smoothstep(0.32, 0.9, uThr / max(far, 0.01)));
            else { float L = lum(col), h = 0.0;
              if (abs(cu.a - c.a) > 0.01 && abs(du - d) < uThr && L > lum(cu.rgb) + 0.02) h = 1.0;
              if (abs(cd.a - c.a) > 0.01 && abs(ddn - d) < uThr && L > lum(cd.rgb) + 0.02) h = 1.0;
              if (c.a < 0.595 || c.a > 0.685) col = mix(col, col * 1.22 + vec3(0.012, 0.009, 0.004), h); }
            /* wet ground mirrors what stands behind it: at this camera angle a reflection runs straight up the screen */
            float wet = c.a > 0.599 && c.a < 0.6815 ? (c.a - 0.60) / 0.08 : 0.0;
            if (wet > 0.03 && uFx > 0.5) {
              float s2 = 2.0 * uCS.x * uCS.y, c2 = uCS.x * uCS.x - uCS.y * uCS.y, rip = (vn(wp * vec2(0.07, 0.24) + uTime * 0.7) - 0.5) * 1.4, j = mod(wp.x + wp.y, 2.0) * 0.5, blur = (1.0 - wet) * 3.0;
              vec3 ref = mix(uSkyLo, uSkyHi, 0.7) * 0.30 + col * 0.35; float hit = 0.0, far = 1.0;
              for (int i = 1; i < 26; i++) { float q = (float(i) - 0.6 * j) * uPx / 36.0 * (1.5 + float(i) * 0.16); vec2 o = vec2(rip * (0.4 + float(i) * 0.05) + (j - 0.25) * blur * float(i) * 0.1, q); vec2 su = vUv + o * uTx; if (su.y > 0.998) break;
                float dr2 = d - q / uPx * c2 / s2, ds = texture2D(tDep, su).x * uRange; if (ds < dr2 - 0.04 && ds > dr2 - 9.0) { ref = min(texture2D(tCol, su).rgb, vec3(2.4)); hit = 1.0; far = 1.0 - float(i) / 27.0; break; } }
              col = mix(col, ref * 0.92, wet * (hit > 0.5 ? 0.62 * far * far + 0.12 : 0.4));
            }
          }
          /* haze that thickens up the street, then glow */
          float up = smoothstep(0.5, 1.1, vUv.y), hz = uHaze.a * up * (0.72 + 0.5 * vn(wp * 0.012 + uTime * 0.02));
          col = mix(col, uHaze.rgb, clamp(hz, 0.0, 0.85));
          vec3 gl = texture2D(tGlow, vUv).rgb; col += gl * uGlow;
          /* tone and colour: olive in the shadows, orange in the lights */
          col *= uExp; col = max(vec3(0.0), col - 0.012); col = col * (1.0 + col * 0.20) / (1.0 + col * 0.60); { vec3 k = clamp(col, 0.0, 1.0); float mx = max(k.r, max(k.g, k.b)); k = mix(k, vec3(lum(k)), smoothstep(0.82, 1.0, mx) * 0.3); col = mix(k, k * k * (3.0 - 2.0 * k), 0.42); }
          float L = lum(col); col = mix(col, col * vec3(0.93, 1.02, 0.86), 1.0 - smoothstep(0.0, 0.32, L)); col = mix(col, col * vec3(1.06, 1.0, 0.9), smoothstep(0.25, 0.9, L));
          vec2 v = vUv - 0.5; col *= 1.0 - smoothstep(0.32, 0.86, length(v * vec2(1.0, 0.92))) * 0.62;
          col = toS(col); col += (h21(wp + floor(uTime * 12.0)) - 0.5) * 0.012;
          gl_FragColor = vec4(col, 1.0);
        }`);
      this.blit = new T.ShaderMaterial({
        uniforms: { tSrc: { value: null }, uSrc: { value: new T.Vector2() }, uDev: { value: new T.Vector2() }, uS: { value: 2 }, uF: { value: new T.Vector2() }, tSoft: { value: null }, tDep: { value: null }, uOn: { value: 0 }, uBox: { value: new T.Vector4() }, uEye: { value: new T.Vector4() }, uHalf: { value: new T.Vector2() }, uAng: { value: new T.Vector2() } },
        vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `uniform sampler2D tSrc, tSoft, tDep; uniform vec2 uSrc, uDev, uF, uHalf, uAng; uniform float uS, uOn; uniform vec4 uBox, uEye;
          void main(){ vec2 q = floor((gl_FragCoord.xy - uDev * 0.5) / uS + uSrc * 0.5 + uF); vec2 uv = (q + 0.5) / uSrc; gl_FragColor = texture2D(tSrc, uv);
            /* the part of the city that isn't open yet is out of focus: work out where on the map this pixel is */
            if (uOn > 0.5) { vec2 v = (uv * 2.0 - 1.0) * uHalf; float d = texture2D(tDep, uv).x * uEye.w + 1.0; vec2 p = vec2(uEye.x + v.x, uEye.z - uAng.x * v.y - uAng.y * d);
              float o = max(max(uBox.x - p.x, p.x - uBox.z), max(uBox.y - p.y, p.y - uBox.w)), m = smoothstep(0.0, 0.4, o); if (m > 0.0) { vec2 su = ((gl_FragCoord.xy - uDev * 0.5) / uS + uSrc * 0.5 + uF) / uSrc; gl_FragColor.rgb = mix(gl_FragColor.rgb, texture2D(tSoft, su).rgb * 0.8, m); } } }`,
        depthTest: false, depthWrite: false
      });
      const sc = (m) => { const s = new T.Scene(), q = new T.Mesh(quad, m); q.frustumCulled = false; s.add(q); return s; };
      this.sPost = sc(this.post); this.sBlit = sc(this.blit); this.sBright = sc(this.bright); this.sBlur = sc(this.blur);
      this.w = 0; this.h = 0; this.fx = true;
    }
    /* lw x lh: the low-resolution size (even numbers) */
    setSize(lw, lh) {
      if (lw === this.w && lh === this.h) return;
      this.w = lw; this.h = lh;
      if (this.a) { this.a.depthTexture.dispose(); for (const t of [this.a, this.b, this.g1, this.g2, this.s1, this.s2]) t.dispose(); }
      const dt = new T.DepthTexture(lw, lh); dt.type = T.UnsignedIntType;
      this.a = new T.WebGLRenderTarget(lw, lh, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: true, depthTexture: dt, type: this.type });
      this.b = new T.WebGLRenderTarget(lw, lh, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: false });
      const gw = Math.max(2, lw >> 2), gh = Math.max(2, lh >> 2), go = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false, type: this.type };
      this.g1 = new T.WebGLRenderTarget(gw, gh, go); this.g2 = new T.WebGLRenderTarget(gw, gh, go);
      const so = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false }; this.s1 = new T.WebGLRenderTarget(gw, gh, so); this.s2 = new T.WebGLRenderTarget(gw, gh, so); this.blit.uniforms.tSoft.value = this.s1.texture; this.blit.uniforms.tDep.value = dt;
      const u = this.post.uniforms; u.tCol.value = this.a.texture; u.tDep.value = dt; u.tGlow.value = this.g1.texture; u.uTx.value.set(1 / lw, 1 / lh);
      this.bright.uniforms.tCol.value = this.a.texture; this.bright.uniforms.uTx.value.set(1 / lw, 1 / lh);
      this.blit.uniforms.tSrc.value = this.b.texture; this.blit.uniforms.uSrc.value.set(lw, lh);
    }
    /* where the camera is, for the blur outside the open part of the map */
    place(cam, sP, cP) { const u = this.blit.uniforms, B = C.BLUR && C.OPEN; u.uOn.value = B ? 1 : 0; if (!B) return; u.uBox.value.set(B.x0 - 0.9, B.z0 - 0.3, B.x1 + 1.9, B.z1 + 1.05); u.uEye.value.set(cam.position.x, cam.position.y, cam.position.z, cam.far - cam.near); u.uHalf.value.set(cam.right, cam.top); u.uAng.value.set(sP, cP); }
    render(scene, cam, s, fx, fy, devW, devH) {
      const r = this.r, u = this.post.uniforms;
      u.uRange.value = cam.far - cam.near; u.uFx.value = this.fx ? 1 : 0;
      r.setRenderTarget(this.a); r.setClearColor(0x0c0e0a, 0); r.clear(true, true, false); r.render(scene, cam); this.calls = r.info.render.calls; this.tris = r.info.render.triangles;
      r.setRenderTarget(this.g1); r.render(this.sBright, this.cam);
      const d = this.blur.uniforms.uDir.value, gw = 1 / this.g1.width, gh = 1 / this.g1.height;
      for (let k = 0; k < (this.fx ? 2 : 1); k++) {
        this.blur.uniforms.tSrc.value = this.g1.texture; d.set(gw * (1 + k * 1.6), 0); r.setRenderTarget(this.g2); r.render(this.sBlur, this.cam);
        this.blur.uniforms.tSrc.value = this.g2.texture; d.set(0, gh * (1 + k * 1.6)); r.setRenderTarget(this.g1); r.render(this.sBlur, this.cam);
      }
      r.setRenderTarget(this.b); r.render(this.sPost, this.cam);
      if (C.OPEN && C.BLUR) { this.blit.uniforms.uHalf.value.set(cam.right, cam.top); const bu = this.blur.uniforms; for (let k = 0; k < 3; k++) { bu.tSrc.value = k ? this.s1.texture : this.b.texture; d.set(gw * (0.6 + k * 0.45), 0); r.setRenderTarget(this.s2); r.render(this.sBlur, this.cam); bu.tSrc.value = this.s2.texture; d.set(0, gh * (0.6 + k * 0.45)); r.setRenderTarget(this.s1); r.render(this.sBlur, this.cam); } }
      r.setRenderTarget(null);
      this.blit.uniforms.uS.value = s; this.blit.uniforms.uF.value.set(fx, fy); this.blit.uniforms.uDev.value.set(devW, devH);
      r.render(this.sBlit, this.cam);
    }
  };

  /* ---------- the light map: every lamp, sign and shop window, splatted as soft colour over the city ---------- */
  C.LightMap = class {
    constructor(res) { this.res = res || 3; this.w = C.W * this.res; this.h = C.H * this.res; this.d = new Float32Array(this.w * this.h * 3); }
    /* a light at (x, z): hex colour, radius in tiles, strength. sx stretches it sideways */
    add(x, z, hex, rad, k, sx) {
      const c = new T.Color(hex), q = this.res, R = rad * q, rx = R * (sx || 1), cx = x * q, cz = z * q;
      for (let j = Math.max(0, Math.floor(cz - R)); j <= Math.min(this.h - 1, Math.ceil(cz + R)); j++) for (let i = Math.max(0, Math.floor(cx - rx)); i <= Math.min(this.w - 1, Math.ceil(cx + rx)); i++) {
        const dx = (i + 0.5 - cx) / rx, dz = (j + 0.5 - cz) / R, r2 = dx * dx + dz * dz; if (r2 >= 1) continue;
        const f = (1 - r2) * (1 - r2) * k, o = (j * this.w + i) * 3; this.d[o] += c.r * f; this.d[o + 1] += c.g * f; this.d[o + 2] += c.b * f;
      }
    }
    texture() {
      const n = this.w * this.h, a = new Uint8Array(n * 4), s = (v) => Math.min(255, Math.round(Math.sqrt(Math.min(1, v / 1.25)) * 255));
      for (let k = 0; k < n; k++) { a[k * 4] = s(this.d[k * 3]); a[k * 4 + 1] = s(this.d[k * 3 + 1]); a[k * 4 + 2] = s(this.d[k * 3 + 2]); a[k * 4 + 3] = 255; }
      const t = new T.DataTexture(a, this.w, this.h, T.RGBAFormat, T.UnsignedByteType); t.magFilter = T.LinearFilter; t.minFilter = T.LinearFilter; t.needsUpdate = true; this.d = null; return t;
    }
  };
})(window.CITY);
