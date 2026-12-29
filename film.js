// The film behind the page: one photographed hall, four chrome bodies cut out of the same shot.
// Scrolling moves `stelle` from chapter to chapter; between two chapters one body melts into the next.
const Film = (() => {
  const BPM = 155; // the light follows the kick, 2.6 per second: below 3 flashes per second
  const BILDER = ['oben', 'hoert', 'vergleicht', 'dreht'];
  const cv = document.getElementById('hall'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false });
  let keys = [], ziel = 0, stelle = 0, extra = {}, clock = 0, hitAt = -9, auf = 0, last = 0, quality = 1, slow = 0, ready = false;
  const maus = { x: 0, y: 0, zx: 0, zy: 0 };

  const FS = `precision highp float;
  uniform vec2 R, at, maus; uniform float t, ph, hit, live, light, size, ia, ib, f, seite, unten, gleich, dreh, weg, auf;
  uniform sampler2D hall, form, ta, tb;
  const vec3 ACID = vec3(.80, 1., .10);
  float kick;
  float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
  float noise(vec2 p) { vec2 i = floor(p), g = fract(p); g = g * g * (3. - 2. * g);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), g.x), g.y); }
  float fluss(vec2 p) { return noise(p) * .65 + noise(p * 2.1 + 7.) * .35; }

  // distance to the outline in picture points, inside positive
  float rand(float i, vec2 q) {
    vec2 u = clamp(q * vec2(.5, -.5) + .5, .003, .997);
    vec3 s = texture2D(form, (u + vec2(mod(i, 2.), floor(i * .5))) * .5).rgb;
    float fein = (s.g * 255. - 128.) / 6.;
    return abs(fein) < 18. ? fein : (s.r * 255. - 128.) * 2.5;
  }
  vec3 farbe(sampler2D b, vec2 q, float grob) { return texture2D(b, q * vec2(.5, -.5) + .5, grob).rgb; }

  // what plain mercury mirrors: the hall wrapped around it, a silver sky, a black horizon, two long lights
  vec3 welt(vec3 d) {
    vec3 c = texture2D(hall, vec2(.5 + atan(d.x, abs(d.z) + .2) * .30, .46 - asin(clamp(d.y, -1., 1.)) * .29)).rgb;
    c = mix(vec3(dot(c, vec3(.4, .3, .3))), c, .25) * 1.7 * smoothstep(-.45, .05, d.y) + .03 + .24 * (.5 + .5 * sin(d.x * 5. + d.y * 4.)) * smoothstep(.2, .9, d.z);
    c += vec3(.30, .325, .33) * smoothstep(-.02, .55, d.y) * (.6 + .4 * sin(d.x * 6. + 1.)) + vec3(.17, .185, .19) * smoothstep(-.18, -.8, d.y);
    vec2 g = vec2(d.x + .16, d.y - .62) * mat2(.94, .34, -.34, .94); // the skylight
    c += vec3(.95, 1., 1.) * smoothstep(.24, .15, abs(g.x)) * smoothstep(.36, .24, abs(g.y)) * (.55 + .45 * smoothstep(.0, .05, abs(g.x + .02)));
    c += vec3(.55, .6, .61) * smoothstep(.10, .03, abs(d.x - .74)) * smoothstep(.55, .25, abs(d.y - .05));
    return c + ACID * smoothstep(.05, .015, abs(d.x + .60 - d.y * .3)) * smoothstep(.45, .15, abs(d.y + .15)) * .9;
  }
  // every body has its own life
  vec3 koerper(sampler2D b, float i, vec2 q, float d, float grob) {
    if (i > .5 && i < 1.5) { // sound runs outward through the mirror: two shifted copies fade over each other, so the rings never jump
      vec2 v = q - vec2(.2, .015); float r = length(v); v /= max(r, .02);
      float tief = smoothstep(0., 110., d) * smoothstep(.0, .05, r), lauf = t * .55 * (.35 + live);
      float stoss = .035 * sin(r * 26. - hit * 17.) * exp(-hit * 2.2) + .016 * kick * sin(r * 16. - ph * 9.);
      float a = fract(lauf), c = fract(lauf + .5);
      return mix(farbe(b, q - v * (.085 * (a - .5) + stoss) * tief, grob), farbe(b, q - v * (.085 * (c - .5) + stoss) * tief, grob), abs(a * 2. - 1.));
    }
    if (i > 1.5 && i < 2.5 && q.x < -.02) { // the dented one becomes like its neighbour
      vec2 z = (q - vec2(-.47, -.015)) * 1.09 + vec2(.432, 0.);
      return mix(farbe(b, q, grob), farbe(b, z, grob), gleich);
    }
    if (i > 2.5) { // the knob turns
      vec2 v = q * vec2(1., -1.) - vec2(-.1317, -.0283), e = vec2(v.x * .98723 + v.y * .15932, -v.x * .15932 + v.y * .98723) / vec2(.5017, .59);
      vec3 c = farbe(b, q, grob); float r = length(e), w = mix(2.45, 5.52, dreh); vec2 n = vec2(cos(w), sin(w));
      if (r < 1.) c *= 1. + .22 * cos(2. * (atan(e.y, e.x) - w)) * smoothstep(.02, .25, r) * smoothstep(1., .96, r);
      float l = dot(e, n), o = length(e - n * clamp(l, .31, .90));
      c = mix(c, vec3(.76, .98, .12) * (1.05 + .3 * kick), smoothstep(.030, .020, o));
      return c + ACID * exp(-o * 13.) * .34 * smoothstep(1.04, .98, r);
    }
    return farbe(b, q, grob);
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / R, p = (gl_FragCoord.xy * 2. - R) / R.y;
    float asp = R.x / R.y; kick = exp(-6.5 * ph) * live;

    // the hall; the camera moves slowly towards the back wall while you read
    vec2 h = (uv - .5) * (.965 - .075 * weg - .005 * kick) + .5 + maus * .006;
    float k = asp / 1.7778; h = k > 1. ? vec2(h.x, (h.y - .5) / k + .5) : vec2((h.x - .5) * k + .5, h.y);
    vec3 c = texture2D(hall, vec2(h.x, 1. - h.y)).rgb;
    float strahl = clamp((c.g - c.b) * 2.2, 0., 1.), an = light * smoothstep(.25, .8, auf);
    float dunst = .74 + .52 * fluss(vec2(h.x * 9. + h.y * 4. - t * .05, h.y * 5. + t * .11));
    c = mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(.52, .56, .56), strahl * (1. - min(an, 1.)));
    c *= 1. + strahl * an * (dunst - 1. + .42 * kick);
    for (int i = 0; i < 2; i++) { float z = 11. + float(i) * 8.; // dust in the light
      vec2 g = p * z + vec2(t * .14, -t * (.20 + .1 * float(i))) + float(i) * 17., id = floor(g), l = fract(g) - .5;
      vec2 o = vec2(hash(id), hash(id + 7.)) - .5;
      c += ACID * smoothstep(.06, 0., length(l - o * .7)) * step(.55, hash(id + 3.)) * strahl * an * (.35 + .35 * sin(t * 1.3 + hash(id) * 40.)); }

    // the chrome
    float T = .784 * size, m = 4. * f * (1. - f), aa = 900. / (T * R.y);
    vec2 mitte = at + vec2(0., .012 * sin(t * .7)) - maus * vec2(.035, .025);
    vec2 q = (p - mitte) / (T * (1. + .014 * kick));
    vec2 w = vec2(fluss(q * 1.6 + vec2(t * .10, 3.)), fluss(q * 1.6 + vec2(9., -t * .12))) - .5;

    // mirrored in the wet floor, soft
    float boden = smoothstep(-.42, -.62, p.y);
    if (boden > 0.) {
      vec2 s = vec2(p.x + (noise(p * vec2(9., 26.) + t * .2) - .5) * .05, -1.34 - p.y * 1.15), qs = (s - mitte * vec2(1., .55)) / T;
      float ds = mix(rand(ia, qs), rand(ib, qs), f);
      vec3 sp = mix(farbe(ta, qs, 3.5), farbe(tb, qs, 3.5), f);
      float nass = .16 + .9 * smoothstep(.05, .30, dot(c, vec3(.33)));
      c = mix(c, c * .55 + sp * nass * .8, boden * smoothstep(-60., 70., ds) * .8 * auf);
    }
    vec2 sh = (p - vec2(mitte.x, -.80)) / (vec2(.60, .11) * size);
    c *= 1. - .5 * exp(-dot(sh, sh) * 1.2);

    if (max(abs(q.x), abs(q.y)) < 1.15) {
      vec2 lebt = w * .035 * step(ia, .5) * (1. - f) + w * .035 * step(ib, .5) * f; // only the free form breathes
      vec2 qf = q + w * .22 * m;
      float d = mix(rand(ia, qf + lebt), rand(ib, qf + lebt), f) + m * 60. * (fluss(q * 2.3 + t * .16 + f * 2.) - .5);
      float deckt = smoothstep(-aa, aa, d);
      if (deckt > 0.) {
        float ort = smoothstep(.0, 1., f * 1.9 - .45 + (fluss(q * 2. + 4.) - .5) * 1.1 * m); // it changes in pools, not all at once
        vec3 a = koerper(ta, ia, q + lebt + w * .30 * f, d, 0.), b = koerper(tb, ib, q + lebt - w * .30 * (1. - f), d, 0.);
        vec3 metall = mix(a, b, ort);
        if (m > .01) { // in between it is plain mercury: a domed drop with a few slow waves, mirroring the hall
          vec2 n = normalize(q + .001) * pow(1. - min(d / 360., 1.), 1.5) * .96 * smoothstep(0., .45, length(q));
          n += vec2(sin(q.y * 3.1 + q.x * 1.4 + t * .35 + f * 3.), sin(q.x * 3.4 - q.y * 1.2 - t * .30 + f * 2.)) * .30 + vec2(sin(q.y * 6.3 - q.x * 2. + t * .5), cos(q.x * 5.6 + t * .4)) * .09;
          n *= min(1., .985 / max(length(n), .001));
          float z = sqrt(1. - dot(n, n)); vec3 r = vec3(2. * z * n, 2. * z * z - 1.);
          metall = mix(metall, welt(r) * smoothstep(-20., 60., d), smoothstep(0., .62, m) * .90);
        }
        float gruen = clamp((metall.g - metall.b) * 2.2, 0., 1.);
        metall *= 1. + gruen * (.55 * kick + min(an, 1.) - 1.) * .8;
        c = mix(c, metall * (.42 + .58 * min(light, 1.)) * 1.06, deckt * smoothstep(.35, 1., auf));
      }
    }
    // calm where the text stands
    float still = max(smoothstep(-.15, .95, seite * (uv.x - .5) * 2.) * .72, unten * smoothstep(.62, .30, uv.y) * .80);
    c *= 1. - still;
    c *= 1. - .34 * smoothstep(.45, 1.25, length((uv - .5) * vec2(1.35, 1.2)) * 1.25);
    c = c / (1. + .10 * c);
    gl_FragColor = vec4(c * smoothstep(0., .5, auf) + (hash(gl_FragCoord.xy + fract(t) * 91.) - .5) * .020, 1.);
  }`;

  const loc = {}, tex = {};
  const lade = (name, klein) => new Promise((ok, nein) => {
    const img = new Image(); img.onerror = nein;
    img.onload = () => {
      const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (klein) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, klein ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      tex[name] = x; ok();
    };
    img.src = `film/${name}.webp`;
  });
  function ersatz() { cv.style.background = 'center/cover url(film/leer.webp)'; } // no 3D: the hall stays, only the chrome is missing
  if (gl) {
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, make(gl.VERTEX_SHADER, 'attribute vec2 v; void main() { gl_Position = vec4(v, 0., 1.); }'));
    gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const v = gl.getAttribLocation(pr, 'v'); gl.enableVertexAttribArray(v); gl.vertexAttribPointer(v, 2, gl.FLOAT, false, 0, 0);
    for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(pr, i).name; loc[u] = gl.getUniformLocation(pr, u); }
    ['hall', 'form', 'ta', 'tb'].forEach((n, i) => gl.uniform1i(loc[n], i));
    Promise.all([lade('leer'), lade('form'), lade('oben', true)]).then(() => { ready = true; if (still.matches) { auf = 1; draw(0); } return Promise.all(BILDER.slice(1).map(n => lade(n, true))); }).catch(() => ready || ersatz());
  } else ersatz();

  const sanft = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function draw(dt) {
    if (!ready || !keys.length) return;
    const scale = Math.min(devicePixelRatio, 2, 2560 / cv.clientWidth) * quality, w = Math.round(cv.clientWidth * scale), h = Math.round(cv.clientHeight * scale);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    clock += dt; auf = Math.min(1, auf + dt / 2.2);
    stelle = still.matches ? ziel : stelle + (ziel - stelle) * (1 - Math.exp(-dt * 5));
    maus.x += (maus.zx - maus.x) * (1 - Math.exp(-dt * 3)); maus.y += (maus.zy - maus.y) * (1 - Math.exp(-dt * 3));
    const i = Math.min(keys.length - 2, Math.floor(stelle)), g = stelle - i, f = sanft(.18, .82, g), a = keys[i], b = keys[i + 1], z = {};
    for (const n in a) z[n] = a[n] + (b[n] - a[n]) * f;
    const asp = w / h, hoch = asp < .9;
    if (hoch) { z.px *= .22; z.py = .40 + (extra.schub || 0); z.size *= Math.min(1, asp * 1.4); z.seite = 0; z.unten = 1; } // phone: above the text, and it leaves with the sequencer's headline
    else { z.size *= Math.min(1, asp / 1.5); z.unten = 0; }
    Object.assign(z, extra);
    const da = n => tex[BILDER[n]] ? n : 0;
    const eins = { t: clock, ph: still.matches ? .3 : api.phase(), hit: clock - hitAt, live: z.live, light: z.light, size: z.size * (1 - .10 * Math.sin(Math.PI * f)), ia: da(a.bild), ib: da(b.bild), f,
      seite: z.seite, unten: z.unten, gleich: sanft(1.72, 2.06, stelle), dreh: sanft(2.55, 3.18, stelle), weg: stelle / (keys.length - 1), auf: 1 - Math.pow(1 - auf, 2) };
    for (const n in eins) gl.uniform1f(loc[n], eins[n]);
    gl.uniform2f(loc.R, w, h); gl.uniform2f(loc.at, z.px * asp, z.py); gl.uniform2f(loc.maus, maus.x, maus.y);
    [tex.leer, tex.form, tex[BILDER[eins.ia]], tex[BILDER[eins.ib]]].forEach((x, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(ms) {
    const gap = ms - last; last = ms;
    if (!still.matches) {
      slow = gap > 40 && gap < 400 ? slow + 1 : Math.max(0, slow - .25); // weak graphics: fewer pixels instead of stutter
      if (slow > 14 && quality > .45) { quality *= .78; slow = 0; }
      draw(Math.min(gap / 1000, .1));
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { maus.zx = e.clientX / innerWidth * 2 - 1; maus.zy = 1 - e.clientY / innerHeight * 2; }, { passive: true });
  const api = {
    phase: () => (clock * BPM / 60) % 1, hit() { hitAt = clock; }, draw,
    set(k, wo, mehr = {}) { keys = k; ziel = wo; extra = mehr; if (still.matches) draw(0); },
  };
  addEventListener('resize', () => still.matches && draw(0));
  return api;
})();
