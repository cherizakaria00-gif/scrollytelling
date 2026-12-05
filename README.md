# scrollytelling

A Claude Code **skill** that builds premium *scrollytelling* hero pages for any brand. The style is the dark, minimal SaaS look of sites like Linear and Vercel.

![Scrollytelling demo: seven scenes of the Nimbo demo page](docs/images/demo.gif)

**[▶ Live demo](https://cherizakaria00-gif.github.io/scrollytelling/demo/)**: scroll through it in your browser.

<sub>Demo page built with the skill for **Nimbo**, a fictional brand: [`demo/index.html`](demo/index.html).</sub>

What the skill builds:

- a **pinned full-screen stage**: the page scrolls, the screen stays,
- a **playhead with a speed cap**: every scene plays in order, even if you jump to the bottom,
- a **WebGL particle cloud** (three.js) that **morphs** into a new shape for each scene,
- **word-by-word** blurred text reveals,
- a horizontal **"how it works"** track with counting figures,
- a **live panel** with a clock and a streaming activity feed,
- a **flash finale**, a glass pill header and pill buttons,
- a reduced-motion fallback: the scenes stack as normal sections.

It works for plain HTML pages and inside existing React / Next / Vite projects.

> 🇫🇷 Un skill Claude Code qui crée des pages d'accueil en *scrollytelling* (écran fixe, particules 3D qui changent de forme, textes révélés mot par mot) aux couleurs de n'importe quelle marque.

## Scenes

| | |
|---|---|
| ![Hero: headline inside a ring of particles](docs/images/0-hero.jpg) **0 · Hero.** Promise, two calls to action, a ring of particles. | ![Turn: one sentence above concentric ripples](docs/images/1-turn.jpg) **1 · Turn.** One sentence that starts the story. |
| ![Step 1: globe of particles beside the text](docs/images/2-phase-1.jpg) **2 · Step 1.** The steps slide sideways; the figure counts up. | ![Step 2: four streams converging](docs/images/3-phase-2.jpg) **3 · Step 2.** A new particle shape for each step, with a UI chip. |
| ![Step 3: funnel of particles](docs/images/4-phase-3.jpg) **4 · Step 3.** A funnel for qualification. | ![Live panel: clock and activity feed](docs/images/5-live.jpg) **5 · Live.** A real clock and a streaming demo feed. |
| ![Finale: closing line inside a ring](docs/images/6-finale.jpg) **6 · Finale.** A flash on entry, then the closing call to action. | |

## Try the demo

Online: <https://cherizakaria00-gif.github.io/scrollytelling/demo/>

```bash
git clone https://github.com/cherizakaria00-gif/scrollytelling.git
cd scrollytelling
python3 -m http.server 8000
```

Or run it locally: open <http://localhost:8000/demo/> and scroll. To open a single scene directly, add `?beat=3`.

## Install

Copy the skill folder into your Claude Code skills directory:

```bash
git clone https://github.com/cherizakaria00-gif/scrollytelling.git
cp -R scrollytelling/scrollytelling-hero ~/.claude/skills/
```

Then ask Claude Code things like:

- "Make an animated main page with particles for my project"
- "Add a scrollytelling hero to this React site"
- "Fais une main page animée style Pentasio pour mon site"

You can also call it directly with `/scrollytelling-hero`.

## What's inside

```
demo/index.html                 # working demo (fictional brand "Nimbo")
docs/images/                    # screenshots and GIF used in this README
scrollytelling-hero/
├── SKILL.md                    # workflow Claude follows
├── assets/
│   ├── voyage-engine.js        # framework-free engine: mountVoyage(el, options)
│   ├── particles.js            # three.js morphing point cloud + shape library
│   ├── voyage.css              # styles, branded with CSS variables
│   └── template.html           # complete starter page with [placeholders]
└── references/
    ├── react.md                # React / Next / Vite integration + gotchas
    └── story-recipes.md        # 7-beat story arc, copy rules, shapes by industry
```

### Use the engine without Claude

1. Copy `assets/*` next to your page and start from `template.html`.
2. Serve the folder over HTTP, because ES modules don't load from `file://`. For example: `python3 -m http.server`.
3. Brand it by setting these variables on `.voyage-page`:

```css
.voyage-page {
  --vg-bg: #030807;
  --vg-accent: #68d391;
  --vg-accent-ink: #04110b;
  --vg-font-accent: "Instrument Serif", serif;
  --vg-accent-style: italic;
}
```

```js
import { mountVoyage } from "./voyage-engine.js";
mountVoyage(document.querySelector("[data-voyage]"), {
  shapes: ["ring", "ripples", "globe", "streams", "funnel", "wave", "ring-final"], // one per scene
  colors: { base: "#dcd9d1", accent: "#68d391" },
  liveScene: 5,
  feed: [["EMAIL", "sequence sent"], ["MEETING", "booked · Tue 14:00", true]],
});
```

**Shapes:** `ring`, `ring-final`, `ripples`, `globe`, `streams`, `funnel`, `helix`, `grid`, `gear`, `cloud`, `wave`, `text:WORD`.

## Notes

- The engine reads scroll progress with `getBoundingClientRect()`, so it also works when `<body>` or a wrapper is the scroll container.
- The skill reproduces a **style and mechanics**. When the request is to imitate another site, it uses your brand and your copy, never another company's name, logo or text.

## License

[MIT](LICENSE)
