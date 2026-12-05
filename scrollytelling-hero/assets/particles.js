/* ============ PARTICLES — morphing point cloud for the Voyage engine ============
 * createParticles({ THREE, stage, canvas, shapes, colors }) → { render(h, t), dispose() }
 *
 * shapes: one name per beat. Built-ins (side-aware: on wide screens "side" shapes sit right of the text,
 * on phones they sit in the lower part of the screen):
 *   "ring"       dust torus around centered text (hero)
 *   "ring-final" slightly smaller torus (finale)
 *   "ripples"    concentric rings on the floor (a signal / first contact)
 *   "globe"      sphere with meridians + lit dots (markets, reach)          [side]
 *   "streams"    4 channels flowing into one core (multichannel, integration) [side]
 *   "funnel"     wide on top, few hot points at the bottom (qualification)  [side]
 *   "helix"      DNA-like double spiral (data, growth, process)             [side]
 *   "grid"       tilted lattice of points (structure, platform, dashboard)  [side]
 *   "gear"       toothed gear (industry, engineering)
 *   "cloud"      soft random nebula (transition / chaos)
 *   "wave"       undulating floor of points (live / urgency scene)
 *   "text:ABC"   any short word or monogram, sampled from a canvas         [side]
 * Each point also carries "heat" 0..1: 0 = base color, 1 = accent color.
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function createParticles({ THREE, stage, canvas, shapes: names, colors = {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  const small = window.matchMedia("(max-width: 768px)").matches;
  const N = small ? 6000 : 13000;
  const TAN = Math.tan((22.5 * Math.PI) / 180);
  const BEATS = names.length - 1;

  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const gauss = () => (rnd() + rnd() + rnd()) / 3 - 0.5;

  const pSeed = new Float32Array(N), pDir = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pSeed[i] = rnd();
    const a = rnd() * Math.PI * 2, b = Math.acos(rnd() * 2 - 1);
    pDir[i * 3] = Math.sin(b) * Math.cos(a); pDir[i * 3 + 1] = Math.sin(b) * Math.sin(a); pDir[i * 3 + 2] = Math.cos(b);
  }

  const make = (fn, opts = {}) => {
    const pos = new Float32Array(N * 3), heat = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const [x, y, z, h = 0] = fn(i);
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; heat[i] = h;
    }
    return { pos, heat, cx: 0, cy: 0, ...opts };
  };
  const warm = () => (rnd() < 0.22 ? 0.75 + rnd() * 0.25 : rnd() * 0.12);   // ~20 % accent points
  const dust = (R = 3) => [gauss() * R * 2, gauss() * R * 1.4, gauss() * R, rnd() < 0.15 ? 1 : 0];

  /* sample a word into 2D points */
  const textPoints = (word) => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    let size = 220; x.font = `800 ${size}px Inter, Arial, sans-serif`;
    while (x.measureText(word).width > 480 && size > 40) { size -= 10; x.font = `800 ${size}px Inter, Arial, sans-serif`; }
    x.fillText(word, 256, 128);
    const d = x.getImageData(0, 0, 512, 256).data, pts = [];
    for (let yy = 0; yy < 256; yy += 2) for (let xx = 0; xx < 512; xx += 2) if (d[(yy * 512 + xx) * 4 + 3] > 128) pts.push([(xx - 256) / 128, (128 - yy) / 128]);
    return pts.length ? pts : [[0, 0]];
  };

  const LIB = {
    ring: (L) => make(() => {
      const a = rnd() * Math.PI * 2, r = L.R * 1.02 + gauss() * 0.6 + (rnd() < 0.18 ? gauss() * 1.3 : 0);
      const ht = clamp(0.5 + Math.cos(a - 2.3) * 0.6) * (rnd() < 0.6 ? 1 : 0.2);
      return [Math.cos(a) * r, Math.sin(a) * r, gauss() * 0.5, ht];
    }, { spinZ: 0.05 }),
    "ring-final": (L) => make(() => {
      const a = rnd() * Math.PI * 2, r = L.R * 0.86 + gauss() * 0.5 + (rnd() < 0.2 ? gauss() * 1.1 : 0);
      return [Math.cos(a) * r, Math.sin(a) * r, gauss() * 0.5, warm()];
    }, { spinZ: -0.07 }),
    ripples: () => make(() => {
      if (rnd() < 0.08) return dust();
      const ring = Math.floor(rnd() * 6), r = 0.25 + ring * 0.62 + gauss() * 0.06, a = rnd() * Math.PI * 2;
      return [Math.cos(a) * r * 1.3, -1.25 + gauss() * 0.04, Math.sin(a) * r * 0.9 - 0.4, ring === 0 ? 1 : warm() * 0.5];
    }, { spinY: 0.08 }),
    globe: (L) => make(() => {
      if (rnd() < 0.06) return dust(2.5);
      const lat = Math.acos(rnd() * 2 - 1), lon = rnd() * Math.PI * 2, r = 1.35 * L.k;
      const la = rnd() < 0.35 ? Math.round(lat / 0.3) * 0.3 : lat;
      return [L.side + Math.sin(la) * Math.cos(lon) * r, L.oy + Math.cos(la) * r, Math.sin(la) * Math.sin(lon) * r, rnd() < 0.05 ? 1 : warm() * 0.5];
    }, { spinY: 0.25, cx: L.side, cy: L.oy }),
    streams: (L) => make((i) => {
      if (i < N * 0.55) return [0, 0, 0, 0.6];   // animated in live()
      if (rnd() < 0.25) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.28 * L.k; return [L.side + Math.cos(a) * r, L.oy + Math.sin(a) * r, gauss() * 0.2, 1]; }
      const c = Math.floor(rnd() * 4), a = c * Math.PI / 2 + Math.PI / 4, r = 1.9 * L.k, t = rnd() * Math.PI * 2, rr = 0.22 * L.k * Math.sqrt(rnd());
      return [L.side + Math.cos(a) * r + Math.cos(t) * rr, L.oy + Math.sin(a) * r + Math.sin(t) * rr, gauss() * 0.15, 0.25];
    }, { flowN: Math.floor(N * 0.55), cx: L.side, cy: L.oy, k: L.k }),
    funnel: (L) => make(() => {
      if (rnd() < 0.07) return dust(2.5);
      const t = Math.pow(rnd(), 0.7), y = 1.4 - t * 2.8, r = (1.5 - t * 1.25) * L.k, a = rnd() * Math.PI * 2;
      return [L.side + Math.cos(a) * r, L.oy + y * L.k, Math.sin(a) * r, t > 0.85 ? 1 : warm() * 0.6];
    }, { spinY: 0.35, cx: L.side, cy: L.oy }),
    helix: (L) => make(() => {
      if (rnd() < 0.06) return dust(2.5);
      const t = rnd() * 2 - 1, a = t * Math.PI * 3, strand = rnd() < 0.5 ? 0 : Math.PI, r = 0.7 * L.k;
      if (rnd() < 0.15) { const u = rnd(); return [L.side + Math.cos(a) * r * (1 - 2 * u), L.oy + t * 1.8 * L.k, Math.sin(a) * r * (1 - 2 * u), 0.3]; }
      return [L.side + Math.cos(a + strand) * r + gauss() * 0.05, L.oy + t * 1.8 * L.k, Math.sin(a + strand) * r + gauss() * 0.05, strand ? warm() : 0.9];
    }, { spinY: 0.4, cx: L.side, cy: L.oy }),
    grid: (L) => make(() => {
      const n = 14, gx = Math.floor(rnd() * n), gz = Math.floor(rnd() * n);
      const x = (gx / (n - 1) - 0.5) * 3 * L.k, z = (gz / (n - 1) - 0.5) * 3 * L.k;
      const lit = (gx * 7 + gz * 3) % 11 === 0;
      const y = lit ? rnd() * 0.9 * L.k : gauss() * 0.03;
      return [L.side + x + gauss() * 0.02, L.oy - 0.4 + y, z, lit ? 1 : warm() * 0.3];
    }, { spinY: 0.15, cx: L.side, cy: L.oy, tilt: 0.5 }),
    gear: (L) => make(() => {
      const r0 = rnd();
      if (r0 < 0.08) return dust();
      const a = rnd() * Math.PI * 2, f = ((a * 18) / (Math.PI * 2)) % 1;
      const tooth = clamp((0.5 - Math.abs(f - 0.5)) * 6 - 0.6), Ro = L.R * (1 + 0.11 * tooth);
      const r = r0 < 0.78 ? Ro - Math.pow(rnd(), 2.2) * L.R * 0.2 : r0 < 0.88 ? L.R * (0.78 + rnd() * 0.04) : L.R * (0.2 + rnd() * 0.06);
      return [Math.cos(a) * r, Math.sin(a) * r, gauss() * 0.35, warm()];
    }, { spinZ: 0.06 }),
    cloud: () => make(() => { const [x, y, z] = dust(2.6); return [x, y, z, warm()]; }),
    wave: () => make(() => [(rnd() * 2 - 1) * 5.5, -1.6, (rnd() * 2 - 1) * 3.4 - 1, warm() * 0.6], { wave: true }),
  };
  const textShape = (word, L) => {
    const pts = textPoints(word);
    return make(() => {
      if (rnd() < 0.08) return dust(2.5);
      const [px, py] = pts[Math.floor(rnd() * pts.length)];
      const z = rnd() < 0.7 ? (rnd() < 0.5 ? -0.18 : 0.18) : (rnd() * 2 - 1) * 0.18;
      return [L.side + px * 1.25 * L.k, L.oy + py * 1.25 * L.k, z, warm() * 0.5];
    }, { sway: true });
  };

  let shapes = [];
  const layout = () => {
    const w = stage.clientWidth, hh = stage.clientHeight, aspect = w / Math.max(1, hh);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(w, hh, false);
    camera.aspect = aspect;
    camera.position.set(0, 0, Math.max(6.2, 2.5 / (TAN * aspect)));
    camera.updateProjectionMatrix();
    const halfH = camera.position.z * TAN, halfW = halfH * aspect, wide = aspect > 1.05;
    const L = {
      R: Math.min(halfH * 0.8, halfW * 0.92),
      side: wide ? Math.min(halfW * 0.5, 2.8) : 0,     // right of the text on desktop
      oy: wide ? 0 : -halfH * 0.55,                     // bottom part of the screen on phones
      k: wide ? 1 : Math.min(0.8, halfW / 2.6),
    };
    seed = 11;
    shapes = names.map((n) => (n.startsWith("text:") ? textShape(n.slice(5), L) : (LIB[n] || LIB.cloud)(L)));
  };

  const base = new THREE.Color(colors.base || "#dcd9d1");
  const accent = new THREE.Color(colors.accent || "#68d391");
  const geo = new THREE.BufferGeometry();
  const posA = new Float32Array(N * 3), heatA = new Float32Array(N);
  geo.setAttribute("position", new THREE.BufferAttribute(posA, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("heat", new THREE.BufferAttribute(heatA, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("seed", new THREE.BufferAttribute(pSeed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uSize: { value: small ? 2.3 : 2.5 }, uPR: { value: 1 }, uBase: { value: base }, uAccent: { value: accent } },
    vertexShader: `
      attribute float heat; attribute float seed;
      uniform float uTime, uSize, uPR;
      varying float vHeat; varying float vTw;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        vTw = 0.6 + 0.4 * sin(uTime * (1.4 + seed * 2.0) + seed * 60.0);
        vHeat = heat;
        gl_PointSize = uSize * uPR * (1.0 + heat * 0.4) * (7.0 / -mv.z);
      }`,
    fragmentShader: `
      uniform vec3 uBase, uAccent;
      varying float vHeat; varying float vTw;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(mix(uBase, uAccent * 1.2, vHeat), a * vTw * (0.4 + vHeat * 0.45));
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const group = new THREE.Group();
  group.add(points);
  scene.add(group);

  let mx = 0, my = 0, tmx = 0, tmy = 0, rt = 0;
  const onMove = (e) => { tmx = e.clientX / window.innerWidth - 0.5; tmy = e.clientY / window.innerHeight - 0.5; };
  const onResize = () => { clearTimeout(rt); rt = setTimeout(layout, 150); };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("resize", onResize);
  layout();

  const live = (s, i, t, out) => {
    let x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2];
    if (s.flowN && i < s.flowN) {
      const c = i % 4, a = c * Math.PI / 2 + Math.PI / 4, ph = (t * (0.25 + pSeed[i] * 0.2) + pSeed[i] * 7) % 1;
      const r = 1.9 * s.k * (1 - ph), wob = Math.sin(ph * 9 + pSeed[i] * 20) * 0.12 * (1 - ph);
      x = s.cx + Math.cos(a) * r - Math.sin(a) * wob; y = s.cy + Math.sin(a) * r + Math.cos(a) * wob; z = (pSeed[i] - 0.5) * 0.08;
    }
    if (s.spinZ) { const a = t * s.spinZ, c = Math.cos(a), si = Math.sin(a); const x1 = x * c - y * si; y = x * si + y * c; x = x1; }
    if (s.spinY) { const a = t * s.spinY, c = Math.cos(a), si = Math.sin(a), lx = x - s.cx; x = s.cx + lx * c + z * si; z = -lx * si + z * c; }
    if (s.tilt) { const ly = y - s.cy, c = Math.cos(s.tilt), si = Math.sin(s.tilt); y = s.cy + ly * c - z * si; z = ly * si + z * c; }
    if (s.wave) y += Math.sin(x * 1.1 + t * 1.2) * 0.28 * Math.cos(z * 0.9 + t * 0.7) + Math.sin(x * 0.4 - t * 0.5) * 0.2;
    if (s.sway) x += Math.sin(t * 0.6 + y) * 0.03;
    out[0] = x; out[1] = y; out[2] = z;
  };

  const A = [0, 0, 0], B = [0, 0, 0];
  return {
    render(h, t) {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uPR.value = renderer.getPixelRatio();
      mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
      group.rotation.y = Math.sin(t * 0.22) * 0.14 + mx * 0.28;
      group.rotation.x = Math.cos(t * 0.17) * 0.05 + my * 0.16;
      const a = Math.max(0, Math.min(BEATS - 1, Math.floor(h))), f = clamp(h - a);
      const sA = shapes[a], sB = shapes[Math.min(BEATS, a + 1)];
      for (let i = 0; i < N; i++) {
        const l0 = clamp((f - pSeed[i] * 0.4) / 0.6), lf = l0 * l0 * (3 - 2 * l0), i3 = i * 3;
        if (lf <= 0) { live(sA, i, t, A); posA[i3] = A[0]; posA[i3 + 1] = A[1]; posA[i3 + 2] = A[2]; heatA[i] = sA.heat[i]; continue; }
        if (lf >= 1) { live(sB, i, t, B); posA[i3] = B[0]; posA[i3 + 1] = B[1]; posA[i3 + 2] = B[2]; heatA[i] = sB.heat[i]; continue; }
        live(sA, i, t, A); live(sB, i, t, B);
        const sw = Math.sin(lf * Math.PI) * (0.5 + pSeed[i] * 0.9);   // points drift out between shapes
        posA[i3] = A[0] + (B[0] - A[0]) * lf + pDir[i3] * sw;
        posA[i3 + 1] = A[1] + (B[1] - A[1]) * lf + pDir[i3 + 1] * sw;
        posA[i3 + 2] = A[2] + (B[2] - A[2]) * lf + pDir[i3 + 2] * sw;
        heatA[i] = sA.heat[i] + (sB.heat[i] - sA.heat[i]) * lf + sw * 0.12;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.heat.needsUpdate = true;
      renderer.render(scene, camera);
    },
    dispose() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      geo.dispose(); mat.dispose(); renderer.dispose();
    },
  };
}
