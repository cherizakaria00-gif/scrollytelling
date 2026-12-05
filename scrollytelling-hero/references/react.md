# Using the engine in React / Next / Vite

The engine is framework-free. In React, render the same markup as `assets/template.html` in JSX and mount the engine in an effect.

## Files
Copy into the project, e.g. `src/components/voyage/`:
- `voyage-engine.js`, `particles.js`, `voyage.css` from `assets/`
- install three: `npm i three` (add `@types/three` for TS; the engine files are JS so TS needs `allowJs` or a `// @ts-ignore` on the import, or rename to `.ts` and add loose types)

## Component skeleton

```tsx
import { useEffect, useRef } from "react";
import { mountVoyage } from "./voyage-engine.js";
import "./voyage.css";

export function Voyage({ lang }: { lang?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    return mountVoyage(ref.current, {
      shapes: ["ring", "ripples", "globe", "streams", "funnel", "wave", "ring-final"],
      colors: { base: "#dcd9d1", accent: "#68d391" },
      liveScene: 5,
      feed: [["EMAIL", "sequence sent · 240 prospects"], ["MEETING", "booked · Tue 14:00", true]],
      three: () => import("three"),                        // bundle it instead of the CDN
      particlesModule: new URL("./particles.js", import.meta.url).href,
    });
  }, [lang]);                                              // re-mount when texts change
  return (
    <div className="voyage-page" ref={ref}>
      <section className="voyage">
        <div className="voyage__stage">
          <canvas className="voyage__canvas" aria-hidden="true" />
          {/* scenes exactly as in template.html, with className instead of class */}
          <div className="voyage__flash" aria-hidden="true" />
        </div>
      </section>
    </div>
  );
}
```

### Word splitting in React
`mountVoyage` splits `[data-split]` headings by mutating the DOM. React does not like foreign DOM mutations on nodes it re-renders. Two safe options:
1. Render the words yourself (preferred):
   ```tsx
   // keep a real space between words: inline-block spans need whitespace to wrap onto new lines
   const Words = ({ text, i0 = 0, accent = false }) => <>{text.split(/\s+/).filter(Boolean).map((w, k) =>
     <span key={k}>{k > 0 && " "}<span className={`vw${accent ? " vw--accent" : ""}`} style={{ "--i": i0 + k } as any} aria-hidden="true">{w}</span></span>)}</>;
   <h1 className="vdisplay" aria-label={full}><Words text={pre} /> <Words text={acc} i0={count(pre)} accent /></h1>
   ```
   and do not put `data-split` on those headings.
2. Or keep `data-split` but give the heading a `key` that changes with the text so React replaces the node.

### i18n
Put all copy in the project's translation files (e.g. `home.voyage.*`) instead of hard-coding it; arrays (phases, callouts, feed) read well with a `tm<T>(key)` style helper. Add at least the default language + the ones the user asked for; missing languages usually fall back to the default.

### Buttons that open modals
Keep the site's existing CTA behavior (booking modal, router links). Use `<button onClick={openModal} className="vbtn vbtn--primary">`.

### Replacing the existing hero
Swap `<Hero />` for `<Voyage />` in the home page and keep the old Hero file so it can be restored. The fixed site navbar keeps working on top (z-index above the stage).

## Gotchas seen in real projects
- **`<body>` is the scroller**: `html, body { height: 100% }` + `overflow-x: hidden` makes body scroll and `window.scrollY` stays 0. The engine reads `getBoundingClientRect()` so it still works, but any custom scroll code must too.
- **StrictMode** mounts effects twice in dev: the cleanup returned by `mountVoyage` handles it.
- **Global animated backgrounds** (canvas networks, gradients) behind the page are fine; the stage adds its own vignette.
