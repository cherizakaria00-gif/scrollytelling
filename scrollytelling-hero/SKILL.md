---
name: scrollytelling-hero
description: Build a premium "scrollytelling" main page / hero for any brand — a pinned full-screen stage where scrolling plays scenes in order (playhead with capped speed), a WebGL particle cloud that morphs into a new shape per scene, word-by-word blurred text reveals, a horizontal "how it works" track with counting figures, a live clock + activity feed panel, a flash finale, glass pill header and pill buttons, dark minimal SaaS look (Linear / Vercel / Pentasio style). Use this whenever the user wants a landing page, homepage or hero "like that site with the particles", "scroll animation", "scrollytelling", "sticky scroll story", "animated main page", "clone the scrolling / animations of <site>", or asks to make a site feel more premium/animated — in plain HTML or inside an existing React/Next/Vite project — even if they don't use the word scrollytelling. Works in any language (French/Darija requests included).
---

# Scrollytelling hero

Builds a scroll-driven story hero in the brand of the user's project, using a tested engine (`assets/`). You write the story, markup and brand variables; the engine handles the motion.

## What the result is
- `.voyage` = tall scroll track; `.voyage__stage` = sticky 100dvh stage inside it.
- Scroll → **target** in beats; a **playhead** follows it with a max speed (~2 beats/s), so even a jump to the bottom plays every scene in order. This is what makes it feel like Pentasio-type sites rather than ordinary scroll-reveal.
- Each scene `.vo[data-scene]` gets `--p` (entry, animated in time once active) and `--out` (exit). CSS turns that into fades, staggered word reveals (`.vw`, blur → sharp), block reveals (`.rv` with `--o` offset).
- One multi-beat scene (`data-span="3"`) slides phases sideways with `--q`; `<b data-figure="47%">` counts up.
- A three.js point cloud (13k desktop / 6k mobile) morphs between one shape per beat; points drift out between shapes ("dust").
- Live scene: `[data-elapsed]` clock, `[data-countdown]`, and a `[data-feed]` list that streams lines.
- Finale: flash on entry. Reduced motion / no JS: scenes stack as plain sections, no canvas.

## Workflow

### 1. Understand the brand and the target
- Find the project (ask for the folder if unclear). Read its current hero, global CSS (background color, accent, fonts), nav, and copy/translation files. Reuse the brand: colors, fonts, logo, existing headline and CTAs (e.g. a booking modal).
- If the user points at a reference site to imitate, reproduce its **style and mechanics only**. Use the user's brand, name and copy — never another company's name, logo or text verbatim (that would be impersonation/copyright). Say so briefly if they ask for "the same content".
- Check for uncommitted work (`git status`) and back up files you will modify outside git.

### 2. Write the story (read `references/story-recipes.md`)
Pick the beats (default: hero → turn → 3 phases → live → finale), one shape per beat, and write the copy in the site's language(s). Only use figures the client already claims or the user gives; cite any external statistic in the panel; label the feed as a demo.

### 3. Build
- **Plain HTML site**: copy `assets/voyage-engine.js`, `assets/particles.js`, `assets/voyage.css` next to the page, start from `assets/template.html`, fill the `[…]` placeholders, set brand variables on `.voyage-page`.
- **React / Next / Vite**: read `references/react.md`. Render the words yourself in JSX, mount the engine in `useEffect` and return its cleanup, put copy in i18n files, install `three`, swap the old `<Hero />` for the new component and keep the old file.
- Branding knobs (on `.voyage-page`): `--vg-bg`, `--vg-accent`, `--vg-accent-ink`, `--vg-text`, `--vg-font`, `--vg-font-display`, `--vg-display-weight` (300 for the airy look), `--vg-font-accent` + `--vg-accent-style: italic` for a serif accent word, `--vg-per` (scroll length per beat). Particle colors: `mountVoyage(..., { colors: { base, accent } })`.
- Shapes available: `ring`, `ring-final`, `ripples`, `globe`, `streams`, `funnel`, `helix`, `grid`, `gear`, `cloud`, `wave`, `text:WORD`. Add a new one in `particles.js` `LIB` if the story needs it (return `[x, y, z, heat]` per point; use `L.side`/`L.oy`/`L.k` so it sits beside the text on desktop and below it on phones).
- The `shapes` array length must equal BEATS + 1 (BEATS = last scene's `data-scene` + its span − 1).

### 4. Verify in the browser (desktop AND phone)
Start the dev server, then check every beat. Useful facts:
- Pass `debug: true` to `mountVoyage` while testing: `__voyage.go(3)` scrolls to beat 3 and shows it immediately; `__voyage.hold(3)` shows beat 3 without scrolling (use this for headless Chrome screenshots, which capture the page as if unscrolled). Remove `debug` after.
- A hidden/background preview pane throttles requestAnimationFrame to ~2 fps: the playhead then crawls and screenshots lag one step behind. Read state with JS (`__voyage.h`, scene `--p`) instead of trusting a single screenshot, and don't mistake this for a performance bug (check long tasks: there should be none).
- Emulate a viewport that fits the pane (e.g. 1200×900), otherwise screenshots crop the right side. Screenshot-induced viewport changes alter the track height; fix the size first.
- Check: no horizontal overflow on a 375px phone (`document.documentElement.scrollWidth === innerWidth`, and panel widths), text not covered by particles on phones, the "see how it works" button lands on the first phase, and the hand-off from the finale to the next section is smooth.
- If the page has a different scroll container (body/wrapper), the engine already handles it; make sure your own scroll helpers do too.
- Run the project's type-check/build and compare the error count with before your change.

### 5. Report
Tell the user what each scene says, which files changed, what you could not verify (e.g. real frame rate when the pane was hidden), and offer the obvious next step (missing translations, real stats, tuning speeds).

## Tuning cheatsheet
- Slower / faster story: `--vg-per` (scroll per beat) and `maxSpeed` (playhead cap).
- Text reveal pace: `.vw` `--o` step (0.055 per word) and `--k` (sharpness); scene entry duration is ~1s (1.3s for the very first hero).
- Particle density: `N` in `particles.js`; size: `uSize`; accent ratio: `warm()`.
- Exit timing: `sc.out` formula in the engine (starts 0.18 beat after the scene's last beat).
