# Story recipes: from a business to 7 scenes

The page works because it tells ONE story in beats. Write the story before touching code.

## The default 7-beat arc
| Beat | Scene | Job | Typical shape |
|---|---|---|---|
| 0 | hero | Promise in ≤ 8 words + who it's for + 2 CTAs | `ring` (or `gear` / `text:LOGO` for a strong mark) |
| 1 | turn | One sentence that names where everything starts (the trigger, the pain) | `ripples`, `cloud` |
| 2-4 | phases | 3 steps of how it works. Each: kicker, outcome title, 1-2 sentences, ONE big figure, mono tags | side shapes: `globe`, `streams`, `funnel`, `helix`, `grid`, `text:…` |
| 5 | live | Urgency: "while you read this…" + live clock + streaming activity feed | `wave` |
| 6 | finale | Closing line + CTA, flash on entry | `ring-final` |

Variants:
- 2 or 4 phases: change `data-span` and the number of `.vphase`/`.vcallout`; shapes list must have one entry per beat (BEATS = last scene index + its span − 1).
- No live scene: drop it, renumber the finale (`data-scene`), set `liveScene: -1`.
- Product with a strong logo/monogram: use `text:XY` in one phase or the finale.

## Writing rules
- Headlines: short, concrete, outcome-first. Light display weight (300) in large sizes is the look; the accent part (`<span class="accent">`) is the last 2-4 words.
- Figures: use only numbers the client already claims (their site, deck, case studies) or that the user gives you. Never invent stats. If none exist, use a neutral figure (step number "01", a duration they state) or drop the figure line.
- Live panel: a "time since you arrived" clock is always honest. A countdown or a cost counter needs a real, cited source (put it in `.vclock__src`). The feed is illustrative — label it "demo"/"example" in its heading.
- Callout chips: look like product UI ("New lead · Meta form", "Meeting booked · Thu 10:30"), one per phase.
- Language: write in the site's language(s); for i18n sites add keys to each translation file.

## Shape picks by industry (starting points)
- SaaS / B2B growth: ring → ripples → globe → streams → funnel → wave → ring-final
- Fintech / payments: ring → ripples → grid → streams → text:€ (or $) → wave → ring-final
- Industry / manufacturing: gear → cloud → helix → grid → text:MONOGRAM → wave → ring-final
- Agency / creative: ring → cloud → text:A → helix → grid → wave → ring-final
- Health / science: ring → ripples → helix → globe → funnel → wave → ring-final

## Example (Fluji, B2B AI outbound, green #68d391 on #030807, Inter + Instrument Serif italic accent)
- Hero: "L'Infrastructure *d'Acquisition* de Revenus" (existing site headline reused)
- Turn: "Chaque rendez-vous commence par un signal."
- Phases: Données (12 marchés) / Prospection multicanal (47 % de réponse) / Réunions (14 j) — figures from the client's own copy
- Live: "Pendant que vous lisez, *vos concurrents prospectent.*" — elapsed clock + 1h lead-response window (HBR 2011 cited) + demo feed [EMAIL]/[LINKEDIN]/[IA]/[RDV]
- Finale: "Votre prochaine réunion *vous attend déjà.*"
