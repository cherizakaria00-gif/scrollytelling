/* ============ VOYAGE ENGINE — scrollytelling hero ============
 * Framework-free ES module. Works in plain HTML and inside React/Vue/Svelte (call from an effect).
 *
 *   import { mountVoyage } from "./voyage-engine.js";
 *   const stop = mountVoyage(document.querySelector("[data-voyage]"), {
 *     shapes: ["ring", "ripples", "globe", "streams", "funnel", "wave", "ring"],   // one per beat
 *     colors: { base: "#dcd9d1", accent: "#68d391" },
 *     feed: [["EMAIL", "sequence sent"], ...],           // optional, for the live scene
 *     liveScene: 5,                                      // which scene streams the feed
 *     three: () => import("three"),                      // or a CDN URL string
 *   });
 *   // later: stop();
 *
 * How it works
 *  1. .voyage is a tall track; .voyage__stage is sticky full-screen inside it.
 *  2. Scroll position → TARGET in beats (0 … BEATS, one beat per scene).
 *  3. A PLAYHEAD follows the target with a capped speed, so even a jump to the bottom
 *     plays every scene in order (this is the "feel" of these sites).
 *  4. Each .vo scene gets --p (entry 0→1, animated in time once active) and --out (exit 0→1).
 *     CSS turns those into fades, word reveals, slides. JS never touches individual words.
 *  5. The phases scene gets --q (0 … span-1) for its horizontal track.
 *  6. A particle cloud morphs between one shape per beat (see particles.js).
 */

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function mountVoyage(page, opts = {}) {
  if (!page) return () => {};
  const {
    maxSpeed = 2.1,          // beats per second, max
    shapes = [],
    colors = {},
    feed = [],
    liveScene = -1,
    feedMax = 7,
    three = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js",
    particlesModule = new URL("./particles.js", import.meta.url).href,
    debug = false,
  } = opts;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cleanups = [];

  /* ---- word splitting for [data-split] headings (skip if your framework already renders .vw spans) ---- */
  page.querySelectorAll("[data-split]").forEach(splitWords);

  /* ---- live feed + clocks ---- */
  const feedEl = page.querySelector("[data-feed]");
  let feedN = 0;
  const pushFeed = () => {
    if (!feedEl || !feed.length) return;
    const [tag, txt, hot] = feed[feedN++ % feed.length];
    const li = document.createElement("li");
    const b = document.createElement("b");
    b.textContent = `[${tag}]`;
    if (hot) b.className = "hot";
    li.append(b, ` ${txt}`);
    feedEl.appendChild(li);
    while (feedEl.children.length > feedMax) feedEl.firstChild.remove();
  };
  if (feedEl) feedEl.innerHTML = "";
  const t0 = Date.now();
  const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const elapsed = page.querySelectorAll("[data-elapsed]");
  const countdown = page.querySelectorAll("[data-countdown]");   // data-countdown="3600" (seconds)
  const clock = setInterval(() => {
    const s = Math.floor((Date.now() - t0) / 1000);
    elapsed.forEach((e) => (e.textContent = mmss(s)));
    countdown.forEach((e) => (e.textContent = mmss(Math.max(0, +e.dataset.countdown - s))));
  }, 1000);
  cleanups.push(() => clearInterval(clock));

  if (reduce) {
    for (let k = 0; k < 6; k++) pushFeed();
    return () => cleanups.forEach((f) => f());
  }

  page.dataset.mode = "live";
  cleanups.push(() => delete page.dataset.mode);
  const track = page.querySelector(".voyage");
  const stage = page.querySelector(".voyage__stage");
  const canvas = page.querySelector(".voyage__canvas");
  const flashEl = page.querySelector(".voyage__flash");
  const progEl = page.querySelector(".voyage__progress");
  const counters = [...page.querySelectorAll("[data-figure]")];
  const scenes = [...page.querySelectorAll(".vo")].map((el) => ({
    el, s: +el.dataset.scene, n: +(el.dataset.span || 1), p: 0, out: 0, active: false,
  }));
  const last = scenes[scenes.length - 1];
  const BEATS = last.s + last.n - 1;
  const phaseScene = scenes.find((sc) => sc.n > 1);
  page.style.setProperty("--beats", BEATS);

  /* Scroll progress comes from the track's on-screen position, NOT window.scrollY:
     many sites make <body> (or a wrapper) the scroll container (html/body height:100% + overflow),
     and then window.scrollY stays 0 forever. getBoundingClientRect works with any scroller. */
  const range = () => Math.max(1, track.offsetHeight - window.innerHeight);
  let held = null;   // debug: freeze the story on a beat without scrolling
  const target = () => (held != null ? held : clamp(-track.getBoundingClientRect().top / range()) * BEATS);
  const scroller = () => {
    for (let el = track.parentElement; el; el = el.parentElement) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) return el;
    }
    return window;
  };
  const goTo = (beat) => scroller().scrollBy({ top: track.getBoundingClientRect().top + range() * (beat / BEATS) + 2, behavior: "smooth" });
  page.querySelectorAll("[data-voyage-go]").forEach((a) => {
    const fn = (e) => { e.preventDefault(); goTo(+a.dataset.voyageGo); };
    a.addEventListener("click", fn);
    cleanups.push(() => a.removeEventListener("click", fn));
  });

  let h = target();
  const startedAtTop = h < 0.05;
  let flash = 0, lastT = performance.now(), feedT = 0, finaleWas = false, visible = true, raf = 0;
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { rootMargin: "200px" });
  io.observe(track);
  cleanups.push(() => io.disconnect());

  /* particles: loaded after first paint; text works even if WebGL / CDN fails */
  let gl = null, disposed = false;
  if (canvas && shapes.length) {
    Promise.all([import(/* @vite-ignore */ particlesModule), typeof three === "function" ? three() : import(/* @vite-ignore */ three)])
      .then(([m, THREE]) => { if (!disposed) gl = m.createParticles({ THREE, stage, canvas, shapes, colors }); })
      .catch((e) => { console.warn("[voyage] particles disabled:", e); canvas.style.display = "none"; });
  }

  const frame = (now) => {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    // 1. playhead follows target with capped speed
    const tg = target(), d = tg - h;
    let step = d * (1 - Math.exp(-dt * 5));
    const max = maxSpeed * dt;
    if (Math.abs(step) > max) step = Math.sign(d) * max;
    h = Math.abs(d) < 1e-4 ? tg : h + step;

    // 2. per-scene state
    for (const sc of scenes) {
      const from = sc.s - 0.5, to = sc.s + sc.n - 0.5, isLast = sc === last;
      const active = (sc.s === 0 ? h < to : h >= from) && (isLast || h < to);
      if (active) sc.p = Math.min(1, sc.p + dt / (sc.s === 0 && startedAtTop ? 1.3 : 1));
      else if (h < from) sc.p = Math.max(0, sc.p - dt * 3);
      sc.out = isLast || h < from ? 0 : clamp((h - (sc.s + sc.n - 1) - 0.18) / 0.3);
      sc.active = active;
      sc.el.style.setProperty("--p", sc.p.toFixed(3));
      sc.el.style.setProperty("--out", sc.out.toFixed(3));
      sc.el.dataset.active = String(active && sc.out < 0.5);
      sc.el.dataset.shown = String(sc.p > 0.001 && sc.out < 0.999);
      sc.el.dataset.done = String(sc.p >= 1);
    }
    if (phaseScene) {
      const q = clamp(h - phaseScene.s, 0, phaseScene.n - 1);
      phaseScene.el.style.setProperty("--q", q.toFixed(3));
      // big figures count up when their phase arrives: <b data-figure="47%">
      counters.forEach((c, i) => {
        const k = clamp(1 - Math.abs(i - q) * 1.4), raw = c.dataset.figure, num = parseFloat(raw.replace(",", "."));
        c.textContent = isNaN(num) ? raw : raw.replace(/[\d.,]+/, String(Math.round(num * (1 - Math.pow(1 - k, 3)))));
      });
    }

    // 3. flash when entering the finale
    const inFinale = h >= BEATS - 0.5;
    if (inFinale && !finaleWas && d > 0) flash = 0.85;
    finaleWas = inFinale;
    flash = Math.max(0, flash - dt * 1.6);
    flashEl?.style.setProperty("--f", (flash * flash).toFixed(3));
    progEl?.style.setProperty("--prog", (h / BEATS).toFixed(3));

    // 4. live feed while its scene is active
    if (scenes.find((s) => s.s === liveScene)?.active) {
      feedT -= dt;
      if (feedT <= 0) { pushFeed(); feedT = 0.8 + Math.random() * 0.6; }
    }
    if (gl && visible && !document.hidden) gl.render(h, now / 1000);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  cleanups.push(() => { disposed = true; cancelAnimationFrame(raf); gl?.dispose(); });

  if (debug) {
    // console: __voyage.go(3) → scroll to beat 3 and show it immediately (useful when the browser
    // throttles rAF, e.g. a hidden preview pane, and screenshots lag behind)
    window.__voyage = {
      go(b) { scroller().scrollBy({ top: track.getBoundingClientRect().top + range() * (b / BEATS), behavior: "instant" }); h = b; scenes.forEach((sc) => (sc.p = h >= sc.s - 0.5 ? 1 : 0)); },
      // hold(3): show beat 3 without scrolling (headless screenshots capture the page as if unscrolled,
      // so a scrolled sticky stage would be off-frame); hold(null) gives control back to the scroll
      fillFeed(n = 5) { for (let k = 0; k < n; k++) pushFeed(); },
      hold(b) { held = b; if (b != null) { h = b; scenes.forEach((sc) => (sc.p = h >= sc.s - 0.5 ? 1 : 0)); } },
      get h() { return h; },
    };
  }
  return () => cleanups.forEach((f) => f());
}

/* Split a heading into <span class="vw" style="--i:n">word</span>. Words inside an element with
   class "accent" (or data-accent) get class "vw--accent". The heading keeps an aria-label with the full text. */
export function splitWords(el) {
  if (el.dataset.splitDone) return;
  let i = 0;
  const walk = (node, accent) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
          const s = document.createElement("span");
          s.className = "vw" + (accent ? " vw--accent" : "");
          s.style.setProperty("--i", i++);
          s.setAttribute("aria-hidden", "true");
          s.textContent = part;
          frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== "BR") {
        walk(n, accent || n.classList.contains("accent") || n.hasAttribute("data-accent"));
      }
    });
  };
  el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
  walk(el, false);
  el.dataset.splitDone = "1";
}
