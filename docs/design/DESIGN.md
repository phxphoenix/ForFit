# Design System Contract v2: ForFit — Forma i Światło (Architectural Light Pavilion)

- **Slug / Scope**: `ForFit` (`calm-editorial-ui-redesign`)
- **Archetype**: `custom` *(`architectural-light-pavilion` — Bofill / Turrell / Zumthor / Scarpa monoliths & natural light)*
- **Spatial Paradigm**: `editorial-atelier-canvas` *(paired with responsive `thumb-native-flow` mobile PWA ergonomics and `kinetic-showcase-stage` light-reactive hero surfaces)*
- **Motion Profile**: `editorial-grace`
- **Theme Mode**: `toggle` *(user-persisted via `userSettings.theme`: `"light" | "dark"` — `Jasny · Wapienny Dzień` / `Ciemny · Nocny Skyspace`)*
- **Primary Polarity**: `light`
- **Target WCAG Level**: `WCAG 2.1 AA` (`>= 4.5:1` body/muted/CTA/status text, `>= 3.0:1` interactive borders & focus rings)
- **Version / Revision**: `2.1.0`
- **Interactive Exhibition Prototype**: `.sdlc/runs/calm-editorial-ui-redesign/mockups/forma-i-swiatlo-prototyp.html` *(full-application clickable prototype powered by 5 Nano Banana 3 Hasselblad architectural photographs)*

> **Governance**: This file (`docs/design/DESIGN.md`) is the **durable, Git-tracked Art Direction & Design Token contract** validated by `validate-design-contract.mjs`. Ephemeral prototypes under `.sdlc/runs/calm-editorial-ui-redesign/mockups/` (`forma-i-swiatlo-prototyp.html`, `_design-tokens.md`, `<module-id>.html`, `index.html`) and Wave 1 Design System Foundation (`S1` -> `src/app/globals.css`, `src/app/layout.tsx`, `src/components/ui/*`) consume these rules and tokens 1:1.

---

## Layer 1: Machine-Readable Design Tokens

### 1.1 Semantic Color Palette (OKLCH + Hex, Light & Dark)

Every neutral is harmonized directly to sun-washed lime plaster and honed travertine (`82..85deg` OKLCH) in **Wapienny Dzień** (Light) and deep nocturnal skyspace basalt (`263..267deg` OKLCH) in **Nocny Skyspace** (Dark). Primary identity draws from the monumental **Prussian-cobalt shadow wall** (`#1E3A63` / `#84B4F5`), accented by the **sunlit terracotta-ochre plane** (`#A54B1F` / `#E89B54`) and **brushed Carlo Scarpa brass** (`#8F6C28` / `#D4AE5F`). All hex fallbacks are mathematically verified to satisfy WCAG 2.1 AA.

```css
:root,
[data-theme="light"] {
  --ui-bg: oklch(94.8% 0.016 83);            /* #F3EDE2 — sun-washed lime plaster canvas */
  --ui-surface: oklch(97.4% 0.011 85);       /* #FAF6EE — honed travertine slab */
  --ui-surface-muted: oklch(90.1% 0.026 82); /* #E7DDCB — recessed warm limestone inset */
  --ui-border: oklch(52.6% 0.025 76);        /* #73695B — carved stone hairline (>= 3.0:1) */
  --ui-text: oklch(24.3% 0.025 264);         /* #1A202C — deep basalt charcoal ink (>= 4.5:1) */
  --ui-text-muted: oklch(43.0% 0.031 263);   /* #475061 — slate shadow metadata (>= 4.5:1) */
  --ui-primary: oklch(34.9% 0.080 258);      /* #1E3A63 — architectural Prussian-cobalt CTA */
  --ui-primary-hover: oklch(28.5% 0.065 258);/* #142A4A — deep zenith cobalt hover */
  --ui-primary-fg: oklch(97.4% 0.011 85);    /* #FAF6EE — travertine ivory ink on CTA */
  --ui-primary-tint: oklch(91.9% 0.020 257); /* #DCE5F2 — morning sky active wash */
  --ui-accent-warm: oklch(52.1% 0.131 44);   /* #A54B1F — sunlit terracotta-ochre plane */
  --ui-accent-warm-bg: oklch(92.5% 0.027 57);/* #F5E2D5 — warm plaster-terracotta wash */
  --ui-brass: oklch(55.3% 0.095 81);         /* #8F6C28 — brushed Scarpa brass joint */
  --ui-success: oklch(44.2% 0.064 202);      /* #1F6169 — pale sea-patina / mineral verdigris ink */
  --ui-success-bg: oklch(92.4% 0.022 198);   /* #DCECEB — calm pale sea-mist status surface */
  --ui-warning: oklch(47.0% 0.115 53);       /* #8B4507 — amber wall-slit reminder */
  --ui-warning-bg: oklch(95.0% 0.036 78);    /* #FCECD4 — warm ochre reminder fill */
  --ui-danger: oklch(44.8% 0.162 27);        /* #9B1C1C — oxide crimson alert ink */
  --ui-danger-bg: oklch(94.0% 0.024 18);     /* #FBE5E5 — soft clay alert surface */
  --ui-focus-ring: oklch(52.1% 0.131 44);    /* #A54B1F — terracotta focus outline (>= 3.0:1) */
}

[data-theme="dark"] {
  --ui-bg: oklch(18.8% 0.026 267);           /* #0E131F — nocturnal skyspace canvas */
  --ui-surface: oklch(23.5% 0.033 264);      /* #161E2E — honed dark basalt slab */
  --ui-surface-muted: oklch(28.5% 0.042 263);/* #1F2A3F — shadowed slate alcove */
  --ui-border: oklch(55.8% 0.043 264);       /* #67748E — moonlit stone edge (>= 3.0:1) */
  --ui-text: oklch(95.3% 0.011 85);          /* #F3EFE7 — warm parchment moonlight ink */
  --ui-text-muted: oklch(80.6% 0.031 263);   /* #B5C0D4 — soft sky mist metadata */
  --ui-primary: oklch(76.1% 0.107 256);      /* #84B4F5 — zenith sky-cobalt CTA */
  --ui-primary-hover: oklch(82.4% 0.078 256);/* #A4C8F8 — bright zenith hover */
  --ui-primary-fg: oklch(18.7% 0.029 262);   /* #0C1320 — deep nocturnal basalt ink on CTA */
  --ui-primary-tint: oklch(30.0% 0.056 259); /* #1C2E4A — cobalt alcove active tint */
  --ui-accent-warm: oklch(75.3% 0.127 62);   /* #E89B54 — amber oculus glow */
  --ui-accent-warm-bg: oklch(27.3% 0.034 58);/* #342316 — warm recessed amber niche */
  --ui-brass: oklch(76.9% 0.107 84);         /* #D4AE5F — lit brushed brass joint */
  --ui-success: oklch(81.5% 0.068 198);      /* #8DD0D3 — moonlit pale sea-glass ink */
  --ui-success-bg: oklch(24.8% 0.032 204);   /* #142B30 — deep sea-slate status surface */
  --ui-warning: oklch(85.8% 0.132 85);       /* #F8C962 — luminous amber shimmer */
  --ui-warning-bg: oklch(25.9% 0.040 84);    /* #2D220B — dark ochre badge surface */
  --ui-danger: oklch(79.6% 0.108 20);        /* #FAA0A0 — warm terracotta-rose alert */
  --ui-danger-bg: oklch(24.7% 0.053 16);     /* #361518 — dark oxide alert fill */
  --ui-focus-ring: oklch(75.3% 0.127 62);    /* #E89B54 — luminous amber outline (>= 3.0:1) */
}
```

#### Canonical PWA & Metadata Hex Lock (`src/components/ui/theme-constants.ts`)

| Key (`BrandPaletteHex`) | Hex | Consumer Surfaces (Synchronized in Wave 1 `S1`) |
| :--- | :---: | :--- |
| `lightCanvas` | `#F3EDE2` | `manifest.ts` `background_color`, light `viewport.themeColor`, `sw-and-pwa.test.ts`, `e2e/auth-and-pwa.spec.ts` |
| `darkCanvas` | `#0E131F` | dark `viewport.themeColor` |
| `primaryAccent` | `#1E3A63` | `manifest.ts` `theme_color`, `icon.tsx` / `apple-icon.tsx` Prussian-cobalt ground |
| `warmAccent` | `#A54B1F` | `icon.tsx` / `apple-icon.tsx` sunlit terracotta arc/beam |
| `iconGlyph` | `#FAF6EE` | `icon.tsx` / `apple-icon.tsx` minimal vaulted arch glyph |

### 1.2 Expressive Typography, Polish `latin-ext` Font Loading & Numeric Discipline

```css
:root {
  --ui-font-display: "Bricolage Grotesque", "Space Grotesk", ui-sans-serif, system-ui, sans-serif;
  --ui-font-sans: "Plus Jakarta Sans", "DM Sans", ui-sans-serif, system-ui, -apple-system, sans-serif;
  --ui-font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
}
```

- **Polish Diacritics (`ą, ć, ę, ł, ń, ó, ś, ź, ż`) Requirement**:
  - Production (`src/app/layout.tsx`, Wave 1 `S1`): Self-host via `next/font/google` with `subsets: ["latin", "latin-ext"]` and `display: "swap"` — zero runtime external requests. `Bricolage Grotesque` (optical size `12..96`, weights `400, 500, 600, 700, 800`), `Plus Jakarta Sans` (weights `400, 500, 600, 700`), and `IBM Plex Mono` (weights `400, 500, 600`) natively support full `latin-ext` Polish glyphs. *Fallback*: Commit WOFF2 files under `src/app/fonts/` and switch to `next/font/local` keeping identical CSS variables (`--font-display`, `--font-sans`, `--font-mono`).
  - Prototypes (`.sdlc/runs/calm-editorial-ui-redesign/mockups/*.html`): Use the Google Fonts CSP profile (`style-src 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com;`) with complete offline fallback stacks.
- **Scale & Architectural Tension**:
  - **Chamber Hero Display (`h1` on `#dzisiaj`, `#brama`, `#ratunkowe`)**: `clamp(2.25rem, 4.8vw, 4rem)`, `line-height: 1.02`, `letter-spacing: -0.03em`, `font-weight: 700–800`.
  - **Chamber Title (`h1` on `#trening`, `#plan`, `#cwiczenia`, `#postepy`, `#zywienie`, `#ustawienia`)**: `clamp(1.875rem, 3.6vw, 2.75rem)`, `line-height: 1.06`, `letter-spacing: -0.025em`.
  - **Section Heading (`h2`)**: `1.375rem–1.75rem` (`Bricolage Grotesque`), `letter-spacing: -0.02em`.
  - **Body & Form Controls (`input`, `select`, `textarea`, `button`)**: Minimum `1rem` (`16px`) on all form controls (`text-base`) to prevent iOS Safari focus zoom; comfortable prose measure `55–68ch` (`line-height: 1.55`).
  - **Monolith Eyebrows / Architectural Indices**: `0.75rem` (`IBM Plex Mono`), `font-weight: 500`, `text-transform: uppercase`, `letter-spacing: 0.1em`.
  - **Turrell Oculus Rest Timer Dial (`#trening`, `#ratunkowe`)**: `clamp(2.25rem, 6vw, 3.5rem)`, `font-family: var(--ui-font-mono)`, `font-variant-numeric: tabular-nums`, `letter-spacing: -0.03em`.
- **Numeric Discipline**: Mandatory `font-variant-numeric: tabular-nums` (`tabular-nums`) on every timer, weight (`kg`), repetition count, duration, e1RM, hydration volume (`ml`), protein target (`g`), Heliostat solar angle (`deg`), date, and colonnade index.

### 1.3 Surface Materiality, Spacing, Radius, Heliostat Light Physics & Motion (`editorial-grace`)

```css
:root {
  --ui-space-1: 0.25rem;
  --ui-space-2: 0.5rem;
  --ui-space-3: 0.75rem;
  --ui-space-4: 1rem;
  --ui-space-5: 1.25rem;
  --ui-space-6: 1.5rem;
  --ui-space-8: 2rem;
  --ui-space-10: 2.5rem;
  --ui-space-12: 3rem;
  --ui-radius-sm: 0.25rem;
  --ui-radius-md: 0.5rem;
  --ui-radius-lg: 0.875rem;
  --ui-radius-arch: 9999px 9999px 0.25rem 0.25rem;
  --ui-radius-pill: 9999px;
  --ui-sun-deg: 118;
  --ui-shadow-x: -6px;
  --ui-shadow-y: 12px;
  --ui-shadow-sm: var(--ui-shadow-x) var(--ui-shadow-y) 24px -10px rgb(26 32 44 / 0.12);
  --ui-shadow-lg: calc(var(--ui-shadow-x) * 1.8) calc(var(--ui-shadow-y) * 1.8) 44px -16px rgb(26 32 44 / 0.22);
  --ui-duration-fast: 160ms;
  --ui-duration-base: 320ms;
  --ui-ease-standard: cubic-bezier(0.22, 1, 0.36, 1);
}

[data-theme="dark"] {
  --ui-shadow-sm: var(--ui-shadow-x) var(--ui-shadow-y) 28px -10px rgb(0 0 0 / 0.42);
  --ui-shadow-lg: calc(var(--ui-shadow-x) * 1.8) calc(var(--ui-shadow-y) * 1.8) 52px -14px rgb(0 0 0 / 0.65);
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

- **Troweled Lime-Plaster Grain**: Lightweight fixed `body::before` pseudo-element (`pointer-events: none; z-index: 0; opacity: 0.028` Light / `0.036` Dark) using an inline SVG `<feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="2" stitchTiles="stitch"/>` data URI. Zero continuous scroll-linked `backdrop-filter` blur over long lists so iOS Safari stays locked at `60fps`.
- **Architectural Sharpness & Brass Joints**: Unlike bubbly consumer apps (`rounded-3xl` everywhere), monoliths use taut travertine radii (`0.25rem–0.5rem`), circular Turrell apertures (`50%`), vaulted Bofill arch frames (`border-radius: 9999px 9999px 0.25rem 0.25rem`), and crisp `1px–2px` Scarpa brushed-brass divider joints (`--ui-brass`).
- **Heliostat Dynamic Light Physics**: Slider `0°..180°` (and 3 solar presets: `07:30 · Brzask Gotowości`, `16:40 · Złoty Zenit`, `20:15 · Zmierzch Skyspace`) updates numeric CSS custom properties inside `<style id="heliostat-dynamic">` (zero inline `style="..."` HTML attributes, strict CSP preserved) shifting directional shadows, light-beam angle, and colonnade pier shadow skews across every chamber.
- **Motion Choreography (`editorial-grace`)**: Unhurried architectural deceleration (`cubic-bezier(0.22, 1, 0.36, 1)`), subtle `scale(1.015)` photography hover, breathing amber slit cadence (`4 s / 2 s / 6 s`), rising water level inside Scarpa's stepped cistern, and instant collapse under `@media (prefers-reduced-motion: reduce)`.

### 1.4 Colorblind-Safe Data-Viz Palette (`--ui-viz-1..6`)

Used by the topographic `TrendSvgChart` (`#postepy`), 7-pillar colonnade (`#dzisiaj`, `#plan`), Scarpa hydration cistern (`#dzisiaj`, `#zywienie`), and protein brass bar. Always pair hue with stroke style (solid vs. dashed), marker geometry (circle vs. diamond), and explicit `+` / `-` sign prefixes.

| Series Token | Light Mode (OKLCH / Hex) | Dark Mode (OKLCH / Hex) | Role in ForFit |
| :--- | :--- | :--- | :--- |
| `--ui-viz-1` | `oklch(34.9% 0.080 258)` / `#1E3A63` | `oklch(76.1% 0.107 256)` / `#84B4F5` | Primary series (`e1RM`, PR curve, strength pillars, water level) |
| `--ui-viz-2` | `oklch(52.1% 0.131 44)` / `#A54B1F` | `oklch(75.3% 0.127 62)` / `#E89B54` | Secondary trend (7-day rolling weight, rescue sessions, golden sun arc) |
| `--ui-viz-3` | `oklch(47.0% 0.115 53)` / `#8B4507` | `oklch(85.8% 0.132 85)` / `#F8C962` | Amber slit breathing cue & warm milestone markers |
| `--ui-viz-4` | `oklch(44.2% 0.064 202)` / `#1F6169` | `oklch(81.5% 0.068 198)` / `#8DD0D3` | Recovery days, rolling average & pale sea-patina confirmation |
| `--ui-viz-5` | `oklch(46.2% 0.077 82)` / `#6E5420` | `oklch(76.9% 0.107 84)` / `#D4AE5F` | Scarpa brass targets & protein bar divisions |
| `--ui-viz-6` | `oklch(43.0% 0.031 263)` / `#475061` | `oklch(80.6% 0.031 263)` / `#B5C0D4` | Architectural gridlines, raw daily dots, neutral reference |

---

## Layer 2: Art Direction, Anti-Cliché Guardrails, Copy Guardian & Asset Manifest

### 2.1 Concept Thesis, Spatial Paradigm & 3-Second Rule

- **Concept Thesis**: *A monumental, sunlit architectural movement pavilion inspired by Ricardo Bofill's vaulted lime-plaster courts, James Turrell's Skyspace sky apertures, Peter Zumthor's twilight stone sanctuaries, and Carlo Scarpa's stepped travertine-and-brass detailing — replacing loud neon gym clichés and predictable card stacks with serene geometry, living daylight shadows, and tactile calm.*
- **Three Signature One-of-a-Kind Mechanics**:
  1. **HELIOSTAT — Żywy Zegar Światła i Cienia**: Interactive solar arc (`0°..180°` + `Brzask Gotowości` / `Złoty Zenit` / `Zmierzch Skyspace`) casting real directional stone shadows, rotating diagonal beams, and highlighting the low-energy `12-min Komnata Oddechu` when evening falls.
  2. **ŚWIETLIK TURRELLA (SKYSPACE OCULUS) — Żywy Zegar Przerw**: Concentric stepped terracotta-and-plaster ceiling aperture framing a pure Prussian-cobalt sky disc (`forma-oculus-timer.jpg`) fused with a precision SVG Solar-Crescent countdown ring and crisp `tabular-nums` (`01:30`).
  3. **KOLUMNADA 7 FILARÓW & CYSTERNA WODY CARLO SCARPY & SZCZELINA ODDECHU**: Mon–Sun weekly rhythm embodied as 7 sculptural travertine piers (`forma-colonnade-rhythm.jpg`) casting Heliostat-reactive shadows; interactive stepped travertine water cistern with brushed-brass notches and animated cobalt waterline; recessed horizontal amber wall-slit pulsing smoothly with the guided breathing cadence (`4 s / 2 s / 6 s`).
- **Dual-Posture Spatial Architecture** *(Single-DOM Accessible Landmarks)*:
  - **Desktop (`>= 1024px`, `1440x900`)**: Monumental Prussian-cobalt monolith left rail (`17rem`) inspired by Bofill's shadow wall housing the single `<nav aria-label="Nawigacja główna">`, ruled `<nav aria-label="Szybkie skróty">`, and live Heliostat readout, opening onto an expansive sunlit plaster gallery canvas (`max-width: 74rem`).
  - **Mobile PWA (`< 1024px`, `390x844` — `thumb-native-flow`)**: Calm minimal editorial masthead with compact scrollable utility row (`<nav aria-label="Szybkie skróty">`), vertical architectural flow, and fixed safe-area thumb-zone bottom bar (`<nav aria-label="Nawigacja główna">`, `padding-bottom: env(safe-area-inset-bottom)`).
- **3-Second Rule Focal Anchor**:
  - **`/` ("Dzisiaj")**: Sunlit Bofill archway hero (`forma-chamber-dzisiaj.jpg`) framing today's calm focus (*"Siła spokojnego ciała — Góra A"*) on the clean left plaster wall, single Prussian-cobalt CTA (`"Rozpocznij trening"`), secondary `"Przesuń trening"`, and live **Heliostat** light control immediately beneath.
  - **`/trening`**: Hairline-ruled set ledger with Scarpa amber light-slit completion joints paired alongside the square deep-basalt **Świetlik Turrella** rest aperture.
- **Non-Negotiable iOS PWA & Ergonomic Invariants**: `min-height: 100dvh` (never `100vh`), `env(safe-area-inset-*)` clearance, `>= 44px` (`min-h-11`) hit targets, `>= 16px` (`text-base`) inputs/selects/textareas, zero horizontal overflow across `390x844`, `768x1024`, and `1440x900`, and visible `3px` `:focus-visible` outlines (`--ui-focus-ring`).

### 2.2 Domain Anti-Cliché Ban List (Avoid Generic Slop — 8 Rules)

1. **No Aggressive "Bro-Gym" Neon Aesthetics**: Zero pitch-black neon lime/crimson palettes, lightning-bolt icons, flame streaks, screaming uppercase gym slogans, or punitive red "MISSED WORKOUT" alarms.
2. **No Generic Uncalibrated SaaS Templates**: Never default to un-tinted cool-slate canvas + royal-blue CTA button boilerplate or heavy muddy drop shadows.
3. **No Botanical / Spa Clip-Art Leftovers**: Maintain pure architectural **Forma i Światło** geometry (arches, oculus circles, colonnade piers, Scarpa steps, brass joints, Modulor elevation lines) — zero fern/leaf clipart, eucalyptus motifs, or generic wellness stock photos.
4. **No "Card-in-Card" Tailwind Boilerplate**: Never nest rounded bordered boxes inside rounded bordered boxes or trap every icon in pastel rounded squares. Use taut travertine planes, brushed-brass divider joints, and crisp `1px` architectural hairlines.
5. **No Unadapted Narrow Column on Desktop**: Never float a `max-w-xl` mobile strip in empty desktop whitespace — compose full-bleed photographic chambers and asymmetric `7/5` architectural splits beside the cobalt monolith rail.
6. **No External 403 Image URLs or Inline Style Attributes**: Load ONLY local Nano Banana 3 assets (`./assets/forma-*.jpg` / `/assets/generated/forma-*.jpg`) and keep strict CSP with zero inline `style="..."` HTML attributes, zero `innerHTML`, and zero `on*=`.
7. **No Unstyled Native Form Widgets or Stripped Focus Rings**: Wrap every `<select>`, range slider, checkbox, toggle, input, and modal in tokenized travertine/cobalt styles with visible `3px` `--ui-focus-ring` (`outline-none` without `focus-visible:` replacement is strictly forbidden).
8. **No Cliché AI Copy or Punitive Streak Language**: Never use *"No pain no gain"*, *"Elevate your fitness"*, *"Crush your goals"*, *"Seamless experience"*, *"Lorem ipsum"*, or *"Streak lost!"*.

### 2.3 Voice & Domain Microcopy Lexicon (Copy Guardian — Polish `pl-PL`)

- **Brand Persona**: *Architektoniczny, Spokojny, Nieoceniający* (Measured, Luminous, Sculptural, Non-punitive — like a calm private movement pavilion guided by light and rhythm).
- **100% Polish (`pl-PL`) Diacritics**: Proper `ą, ć, ę, ł, ń, ó, ś, ź, ż` on every heading, button, badge, hint, ARIA label, and error message.

| Generic / Punitive Anti-Pattern | ForFit Forma i Światło Polish Copy Guardian Lexicon |
| :--- | :--- |
| *"Dashboard / Home"* | **"Dzisiaj"**, **"Dziedziniec Światła"**, **"Pawilon Ruchu"** |
| *"Rest Timer"* | **"Świetlik Przerw"**, **"Świetlik Turrella"** |
| *"Workout Streak Lost!"* | **"Cisza i regeneracja też budują filar tygodnia"**, **"Przesuń trening"** |
| *"Quick / Cheat Workout"* | **"Komnata Oddechu"**, **"Sesja Ratunkowa (10–15 min)"** |
| *"Exercise Library"* | **"Atelier Ruchu"** |
| *"Weekly Schedule / Achievements"* | **"Kolumnada Planu i Rytmu"**, **"Artefakty Równowagi"** |
| *"Water Tracker"* | **"Cysterna Wody"**, **"Nawodnienie"** |
| *"Analytics / Settings"* | **"Horyzont Postępów"**, **"Ustawienia Pawilonu"** |
| *"Swap Modal"* | **"Maszyna zajęta? Zamień ćwiczenie"** |
| *"No data / Empty"* | **"Komnata czeka na pierwszy ślad"** + wyraźna akcja (*"Rozpocznij pusty trening"* / *"Zapisz pierwszy pomiar"*) |
| *"Error occurred"* | **Konkretna przyczyna + zachowanie danych + przycisk ponowienia** (*"Nie udało się zapisać pomiaru. Wpisane wartości pozostały w formularzu."*) |

- **Synthetic Fixture Hygiene**: Prototypes use realistic Polish names (*Anna*, *Marek*, *Katarzyna*) and strictly RFC 2606 emails (`anna@pawilon.example.com`, `demo@forfit.example.com`).

### 2.4 Visual Asset Manifest (Nano Banana 3 — *Generate Visual Asset* & Google Flow Motion)

All bespoke Hasselblad architectural photographs and exercise motion keyframes are generated and visually QC-approved in `.sdlc/runs/calm-editorial-ui-redesign/mockups/assets/` (relative `./assets/*.jpg` & `./assets/*-flow.mp4`) and ready to copy to `public/assets/generated/` during Wave 1 `S1`:

| Asset ID | Filename | Aspect | Anchor Ref | Role & Architectural Framing Notes |
| :--- | :--- | :---: | :---: | :--- |
| `forma-chamber-dzisiaj` | `forma-chamber-dzisiaj.jpg` | `16:9` | `ANCHOR` | **Approved on disk.** Monumental sun-washed lime-plaster vaulted Bofill archway, clean left ~42% warm plaster wall (framing `#dzisiaj` editorial hero text with calibrated scrim), sunlit terracotta-ochre plane, deep Prussian-cobalt shadow wall cut diagonally by golden hour light, dark basalt reflecting pool & honed travertine steps. |
| `forma-oculus-timer` | `forma-oculus-timer.jpg` | `1:1` | `forma-chamber-dzisiaj` | **Approved on disk.** Symmetrical upward James Turrell concentric stepped terracotta-and-plaster circular ceiling oculus framing a pure deep Prussian-cobalt sky disc (`r ≈ 70` in `400x400` viewBox) kissed by a golden crescent; overlaid live with precision SVG Solar-Crescent countdown ring & `tabular-nums` in **Świetlik Przerw**. |
| `forma-sanctuary-rescue` | `forma-sanctuary-rescue.jpg` | `16:9` | `forma-chamber-dzisiaj` | **Approved on disk.** Peter Zumthor twilight sanctuary: clean deep cobalt-indigo plaster wall on left ~37% (ideal for parchment typography), mirror-still dark basalt water channel down center, stepped honed travertine plinth with rounded carved stone bolster, warm amber recessed horizontal wall-slit synchronized visually with the breathing cadence. |
| `forma-colonnade-rhythm` | `forma-colonnade-rhythm.jpg` | `16:9` | `forma-chamber-dzisiaj` | **Approved on disk.** Oblique modernist pavilion colonnade beside dark basalt pool featuring literally **7 honed travertine piers** casting 7 parallel diagonal shadows across the floor onto a terracotta-ochre inner wall leading to a deep cobalt alcove (`#plan` & `#dzisiaj` weekly rhythm colonnade). |
| `forma-scarpa-artifacts` | `forma-scarpa-artifacts.jpg` | `4:3` | `forma-chamber-dzisiaj` | **Approved on disk.** Carlo Scarpa interlocking stepped honed-travertine arch sculpture cradling a matte Prussian-cobalt stone sphere atop a brushed-brass bar inside the exact same sunlit pavilion archway (`#brama` split login/register hero & `#plan` Artefakty Równowagi gallery). |
| `scarpa-cistern-basin` | `scarpa-cistern-basin.jpg` | `16:9` | `forma-chamber-dzisiaj` | **Approved on disk (A1).** Straight-on orthographic dry honed-travertine Carlo Scarpa water cistern niche with 3 carved horizontal stone ledges (`550 / 1 100 / 1 650 ml`) and brushed brass goal inlay (`2 200 ml`) with upper overflow headroom; live translucent water (`mix-blend-mode: multiply` + specular meniscus) rises smoothly inside the recessed cavity on `#dzisiaj` & `#zywienie`. |
| `monolith-done` | `monolith-done.jpg` | `3:4` | `monolith-strength` | **Approved on disk (B1).** Sculptural pale mineral sea-patina verdigris monolith with Scarpa top step and brushed brass vertical inlay on a travertine plinth (`Ukończony` day role in `#dzisiaj` Colonnade & `#plan` weekly editor). |
| `monolith-strength` | `monolith-strength.jpg` | `3:4` | `forma-chamber-dzisiaj` | **Approved on disk (B1).** Deep matte Prussian-cobalt basalt monolith with carved Scarpa step and vertical brass inlay on honed travertine plinth (`Filar Siły` day role in `#dzisiaj` & `#plan`). |
| `monolith-recovery` | `monolith-recovery.jpg` | `3:4` | `forma-chamber-dzisiaj` | **Approved on disk (B1).** Warm terracotta-ochre sculptural Bofill arch stele resting on matching travertine plinth (`Regeneracja` day role in `#dzisiaj` & `#plan`). |
| `monolith-rest` | `monolith-rest.jpg` | `3:4` | `forma-chamber-dzisiaj` | **Approved on disk (B1).** Low quiet honed ivory-travertine block with recessed brass hairline resting on identical travertine plinth (`Cisza` day role in `#dzisiaj` & `#plan`). |
| `protein-stone-channel` | `protein-stone-channel.jpg` | `wide` | `scarpa-cistern-basin` | **Approved on disk (C1).** Carved honed-travertine horizontal groove strip hosting a sculptural brushed-brass & terracotta inlay progress bar (`#zywienie` Białko dzienne) with `0 / 65 / 130 g` architectural datum ticks and Pale Sea-Patina surplus badge. |
| `exercise-flow-media` | `01..08-*-keyframe.jpg` + `*-flow.mp4` | `16:9` | `forma-chamber-dzisiaj` | **Approved on disk (8/8 exercises).** Nano Banana 3 consistent athletic female figure keyframes paired with looping HD `1280x720` Google Flow `.mp4` demonstrations (`goblet-squat`, `pushup-pause`, `db-bench`, `bb-squat`, `plank-hold`, `ohp-db`, `db-row`, `cable-row`) wired across `#cwiczenia`, `#trening`, and Cinema Lightbox with discreet circular frosted Play/Pause & Zoom icon triggers. |
| `scarpa-emblems` | Inline SVG (`Artefakty`) | `44x44` | `CSS Tokens` | **Code/SVG-only (4 equilibrium seals).** Interlocking stepped travertine, brushed-brass bar, and cobalt sphere micro-emblems (`stroke-width="1.5"`). |

### 2.5 CSS & Tailwind v4 `@theme inline` Implementation Mapping (Wave 1 `S1`)

In `src/app/globals.css`, apply the **strangler-fig token bridge** (ADR-0004): declare hex fallbacks first, progressively enhance via `@supports (color: oklch(0 0 0))`, and preserve legacy CSS aliases (`--bg-canvas`, `--bg-surface`, `--bg-subtle`, `--text-primary`, `--text-muted`, `--accent-primary`, `--accent-warm`, `--border-subtle`, `--status-danger`) while exposing v2 Tailwind utilities:

```css
/* Wave 1 S1 Reference Mapping inside @theme inline { ... } */
--color-canvas: var(--ui-bg);
--color-surface: var(--ui-surface);
--color-surface-elevated: var(--ui-surface);
--color-surface-tinted: var(--ui-surface-muted);
--color-subtle: var(--ui-surface-muted);
--color-ink: var(--ui-text);
--color-muted: var(--ui-text-muted);
--color-primary: var(--ui-primary);
--color-primary-hover: var(--ui-primary-hover);
--color-primary-fg: var(--ui-primary-fg);
--color-accent-soft: var(--ui-primary-tint);
--color-terracotta: var(--ui-accent-warm);
--color-warm-soft: var(--ui-accent-warm-bg);
--color-brass: var(--ui-brass);
--color-border-subtle: var(--ui-border);
--color-focus-ring: var(--ui-focus-ring);
--color-status-ok: var(--ui-success);
--color-status-warn: var(--ui-warning);
--color-danger: var(--ui-danger);
--font-display: var(--font-display), "Bricolage Grotesque", ui-sans-serif, sans-serif;
--font-sans: var(--font-sans), "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
--font-mono: var(--font-mono), "IBM Plex Mono", ui-monospace, monospace;
```

### 2.6 Multi-Direction Exploration Summary (`_style-tiles.html` -> Locked Direction)

| Direction | Archetype / World | Spatial Structure & Surface Physics | Status |
| :--- | :--- | :--- | :--- |
| **Kierunek 3 — *Forma i Światło*** | `architectural-light-pavilion` | `Bricolage Grotesque` + `Plus Jakarta Sans` + `IBM Plex Mono`, lime plaster `#F3EDE2` / nocturnal skyspace `#0E131F`, Prussian cobalt `#1E3A63` / zenith `#84B4F5`, terracotta `#A54B1F` / amber `#E89B54`, brushed brass `#8F6C28`, 5 Nano Banana 3 architectural photographs, live Heliostat sun-shadow physics, Turrell Oculus rest timer & Scarpa stepped cistern | **Selected & Locked (v2.1.0)** |
| **Kierunek 1 — *Chronometr*** | Precision minimalist instrument | Explored in `concept-1-chronometr.html` | Archived reference |
| **Kierunek 2 — *Ruch i Tusz*** | Expressive kinetic ink study | Explored in `concept-2-ruch-i-tusz.html` | Archived reference |
