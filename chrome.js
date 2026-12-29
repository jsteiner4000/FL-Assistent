// The hall and the liquid chrome. One full-window shader; the page only sets Chrome.mood and calls Chrome.hit().
const Chrome = (() => {
  const BPM = 155; // Schranz. The light follows the kick (2.6 per second), never the sixteenths: below 3 flashes per second.
  // targets: four moods 0..1, then where the chrome floats (px, py), how big it is and how dark the text side is
  const mood = { live: 0, work: 0, fail: 0, light: 0, px: .47, py: .02, size: 1, veil: 1 };
  const now = { ...mood };
  const cv = document.getElementById('hall'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  let hitAt = -9, clock = 0, spin = 0, last = 0, ready = false, quality = 1, slow = 0;

  const FS = `precision highp float;
  uniform vec2 R; uniform float t, spin, ph, hit, live, work, fail, light, px, py, size, veil; uniform sampler2D hall;
  const vec3 ACID = vec3(.80, 1., .10);
  float kick, six, amp, rad;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

  // Standing waves on a sphere: big dents from the kick, fine ripples from the sixteenths, one shock ring per finished step.
  float map(vec3 p) {
    float r = length(p);
    vec3 n = p / max(r, 1e-3);
    vec3 q = n; q.xz *= rot(spin); q.xy *= rot(spin * .6);
    vec3 w = q * 5.6;
    float big = sin(w.x + t * .55) * sin(w.y - t * .4) + sin(w.y + 1.7) * sin(w.z + t * .5) + sin(w.z + .6) * sin(w.x - t * .35);
    big += .35 * sin(w.x * 1.7 + 1.) * sin(w.y * 1.7 + t * .6) * sin(w.z * 1.7);
    float fine = sin(q.x * 13. + t * 2.) * sin(q.y * 13.) * sin(q.z * 13. - t * 2.);
    float shock = sin(acos(clamp(n.y, -1., 1.)) * 9. - hit * 15.) * exp(-hit * 2.4);
    float sag = fail * .16 * (n.y * n.y - .35);
    return (r - rad - big * amp - fine * six - shock * .05 + sag) * .62;
  }
  vec3 normal(vec3 p) { vec2 e = vec2(1, -1) * .0022;
    return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)); }
  // What the chrome mirrors: the hall photo wrapped around it, the skylight and two cold tubes.
  vec3 world(vec3 d) {
    vec2 uv = vec2(.5 + atan(d.x, abs(d.z) + .15) * .34, .5 - asin(clamp(d.y, -1., 1.)) * .33);
    vec3 c = texture2D(hall, uv).rgb;
    c = pow(c, vec3(1.1)) * 2.0;
    // studio light on top of the photo: silver sky, black horizon, grey floor. This contrast is what reads as chrome.
    float up = smoothstep(.04, .62, d.y), down = smoothstep(-.06, -.75, d.y);
    c += vec3(.60, .655, .67) * up * (.72 + .28 * sin(d.x * 7. + d.z * 3.)) + vec3(.23, .25, .25) * down;
    float sky = smoothstep(.86, .91, dot(d, normalize(vec3(.25, .92, .30))));
    float side = smoothstep(.93, .97, dot(d, normalize(vec3(-.75, .35, .55))));
    float tube = smoothstep(.035, .012, abs(d.x - .62)) * smoothstep(.75, .4, abs(d.y)) + smoothstep(.03, .01, abs(d.x + .5)) * smoothstep(.6, .3, abs(d.y - .1));
    vec3 glow = mix(ACID, vec3(1., .42, .10), fail);
    c += glow * (sky * (1.0 + .9 * kick) + side * .9) * (.25 + 1.15 * light);
    return c + vec3(.80, .90, .95) * tube * (.75 + .35 * live);
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / R, p = (gl_FragCoord.xy * 2. - R) / R.y;
    float asp = R.x / R.y;
    kick = exp(-6.5 * ph) * live;
    float s16 = fract(ph * 4.), idx = floor(ph * 4.);
    float accent = idx < .5 ? .35 : idx < 1.5 ? .55 : idx < 2.5 ? 1. : .7;
    six = (.004 + .022 * accent * exp(-3.2 * s16)) * live + .014 * work;
    amp = .030 + .014 * live + .034 * kick + .020 * work - .018 * fail;
    rad = .555 + .035 * kick;

    // hall, 16:9 photo, covering the window; the bass nudges the camera
    vec2 h = (uv - .5) * (1. - .006 * kick) + .5;
    float k = asp / 1.7778; h = k > 1. ? vec2(h.x, (h.y - .5) / k + .5) : vec2((h.x - .5) * k + .5, h.y);
    vec3 photo = texture2D(hall, vec2(h.x, 1. - h.y)).rgb;
    vec3 c = photo * (.55 + .35 * light);

    // beam from the skylight to the pool of light on the floor
    vec2 a = vec2(.30 * asp, 1.12), b = vec2(-.14 * asp, -.46), ab = b - a, ap = p - a;
    float along = dot(ap, ab) / dot(ab, ab), off = abs(ap.x * ab.y - ap.y * ab.x) / length(ab);
    float wide = mix(.12, .40, clamp(along, 0., 1.2));
    float body = smoothstep(wide, wide * .35, off) * smoothstep(-.1, .1, along) * smoothstep(1.12, .7, along);
    float haze = .62 + .5 * noise(vec2(off * 7. - t * .05, along * 2.6 - t * .10)) * noise(p * 2.4 + t * .07);
    vec3 beam = mix(ACID, vec3(1., .45, .12), fail);
    float lamp = light * (1. + .28 * kick) * (.92 + .08 * noise(vec2(t * 1.7, 3.)));
    c += beam * body * haze * .34 * lamp * mix(1., .55, clamp(along, 0., 1.));
    vec2 pool = (p - vec2(-.14 * asp, -.45)) / vec2(.62, .15);
    c += beam * photo * exp(-dot(pool, pool) * 1.6) * 1.5 * lamp;

    // dust, only visible where the light is
    for (int i = 0; i < 2; i++) { float z = 9. + float(i) * 7.;
      vec2 g = p * z + vec2(t * .16, -t * (.22 + .1 * float(i))) + float(i) * 17., id = floor(g), f = fract(g) - .5;
      vec2 o = vec2(hash(id), hash(id + 7.)) - .5;
      c += beam * smoothstep(.055, .0, length(f - o * .7)) * step(.62, hash(id + 3.)) * body * lamp * (.4 + .4 * sin(t * 1.3 + hash(id) * 40.)) ; }

    // chrome
    vec2 at = vec2(px * asp, py + .02 * sin(t * .7) - .07 * fail);
    vec2 s = (p - at) / size;
    vec2 sh = (p - vec2(at.x - .05, -.78)) / (vec2(.62, .10) * size);
    c *= 1. - .62 * exp(-dot(sh, sh) * 1.3);
    c += beam * photo * exp(-dot(sh, sh) * .55) * .5 * kick;
    float edge = length(s);
    if (edge < .98) {
      vec3 ro = vec3(0., 0., 3.2), rd = normalize(vec3(s * .98, -3.2));
      float d = 2.1, m = 1.; bool on = false;
      for (int i = 0; i < 56; i++) { float e = map(ro + rd * d); m = min(m, e / d); if (e < .0012) { on = true; break; } d += e; if (d > 4.4) break; }
      if (on) {
        vec3 q = ro + rd * d, n = normal(q), r = reflect(rd, n);
        float f = pow(1. - max(dot(n, -rd), 0.), 4.);
        vec3 m1 = world(r), m2 = world(normalize(r + n * .35));
        vec3 metal = mix(m1, m2, .22) * mix(vec3(.90, .94, .95), vec3(1.), f);
        float hollow = clamp(.55 + 1.7 * (length(q) - rad) / max(amp * 2.2, .02), .38, 1.15);
        float spec = pow(max(dot(r, normalize(vec3(.25, .92, .30))), 0.), 60.);
        c = metal * hollow + spec * mix(vec3(1.), beam, .4) * (.5 + .8 * light) + .02;
      } else { c = mix(c, vec3(.34, .37, .37), .6 * smoothstep(.0028, .0012, m)); c += beam * smoothstep(.05, 0., m) * .10 * kick; } // soft edge
    }
    c = c / (1. + .22 * c); // soft shoulder for the highlights
    c *= 1. - .30 * smoothstep(.55, 1.25, length((uv - .5) * vec2(1.25, 1.1)) * 1.3);
    c *= mix(1., mix(.50, 1., smoothstep(.12, .58, uv.x)), veil); // calm, dark side for the text
    gl_FragColor = vec4(c + (hash(gl_FragCoord.xy + fract(t)) - .5) * .018, 1.);
  }`;
  const loc = {};
  if (gl) {
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, make(gl.VERTEX_SHADER, 'attribute vec2 v; void main() { gl_Position = vec4(v, 0., 1.); }'));
    gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const v = gl.getAttribLocation(pr, 'v'); gl.enableVertexAttribArray(v); gl.vertexAttribPointer(v, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['R', 't', 'spin', 'ph', 'hit', ...Object.keys(mood)]) loc[n] = gl.getUniformLocation(pr, n);
    const img = new Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      ready = true; draw(0);
    };
    img.src = 'hall.jpg';
  } else cv.style.background = 'center/cover url(hall.jpg)'; // no 3D: the hall stays, only the chrome is missing

  function draw(dt) {
    if (!ready) return;
    const scale = Math.min(devicePixelRatio, 1.25) * quality, w = Math.round(cv.clientWidth * scale), h = Math.round(cv.clientHeight * scale);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    clock += dt;
    const k = still.matches ? 1 : 1 - Math.exp(-dt * 3.2);
    for (const n in now) now[n] += (mood[n] - now[n]) * k;
    spin += dt * (.10 + .22 * now.live + 1.1 * now.work) * (1 - .85 * now.fail);
    gl.uniform2f(loc.R, w, h); gl.uniform1f(loc.t, clock); gl.uniform1f(loc.spin, spin + .6);
    gl.uniform1f(loc.ph, still.matches ? .3 : api.phase()); gl.uniform1f(loc.hit, clock - hitAt);
    for (const n in now) gl.uniform1f(loc[n], now[n]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // 30 frames a second, and none a few seconds after the window lost focus: the PC belongs to FL Studio.
  let left = 0;
  addEventListener('blur', () => left = performance.now());
  const awake = () => !still.matches && (document.hasFocus() || mood.work || performance.now() - left < 8000);
  function loop(ms) {
    const gap = ms - last;
    if (gap > 31) {
      last = ms;
      if (awake()) {
        slow = gap > 50 && gap < 400 ? slow + 1 : Math.max(0, slow - .25); // weak graphics: fewer pixels instead of stutter
        if (slow > 12 && quality > .5) { quality *= .75; slow = 0; }
        draw(Math.min(gap / 1000, .1));
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  const api = { phase: () => (clock * BPM / 60) % 1, draw, running: () => ready || !gl, set(m) { Object.assign(mood, m); if (!awake()) draw(1); }, hit() { hitAt = clock; } };
  return api;
})();
