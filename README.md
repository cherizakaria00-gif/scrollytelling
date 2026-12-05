# scrollytelling

A Claude Code **skill** that builds premium *scrollytelling* hero pages for any brand. The style is the dark, minimal SaaS look of sites like Linear and Vercel:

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
