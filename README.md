<div align="center">

# ardyn.ir

**Personal website and portfolio for Mahyar Dayani — live at [ardyn.ir](https://ardyn.ir/).**

[![Version v1.0.0](https://badgen.net/badge/Version/v1.0.0/ceb288)](https://github.com/mahyardyn/ardyn-ir/releases/tag/v1.0.0)
[![Astro SSG](https://badgen.net/badge/Astro/SSG/BC52EE)](https://astro.build/)
[![Tailwind CSS v4](https://badgen.net/badge/Tailwind%20CSS/v4/06B6D4)](https://tailwindcss.com/)
[![Node.js 24](https://badgen.net/badge/Node.js/24/339933)](https://nodejs.org/)
[![MIT License](https://badgen.net/badge/License/MIT/646B78)](LICENSE.txt)

<img width="100%" alt="Ardyn-ir Showcase" src="https://github.com/user-attachments/assets/84d53dc5-e78f-40ba-9d5c-9b66a664b494" />

</div>

---

## Highlights

- **Zero-Framework Runtime:** Static HTML built with Astro SSG (`inlineStylesheets: 'always'`) and post-build HTML/JS minification via `html-minifier-terser` and `terser`.
- **Interactive Canvas & WebGL:** Full-viewport WebGL fluid background (`#liquid-wave-canvas`) with a Pause/Play toggle, pointer click sparks (`ClickSparks.astro`), and a 3D Fibonacci particle sphere (`#sphere-canvas`).
- **Procedural Web Audio:** Gesture-gated `AudioContext` soundscape (`ambient-audio.js`) synthesizing ambient drone, smoke sweeps, and click FX with a header mute/unmute toggle.
- **Self-Hosted Typography:** Variable `Oxanium` (`woff2`, weights `300–700`) preloaded locally with metric-matched `Arial` fallback (`size-adjust`, `line-gap-override`).
- **Accessibility & Motion Safety:** Respects `prefers-reduced-motion` across all canvas/transform effects, hides the WebGL layer under `forced-colors: active`, and enforces `44px` touch targets on coarse pointers.
- **SEO & Metadata:** Includes Schema.org `Person` JSON-LD, `manifest.json`, `robots.txt`, `sitemap.xml`, and inline SVG icons (`viewBox="0 0 256 256"`).

---

## Scripts

Requires **Node.js 24+** (matches CI).

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Astro dev server |
| `npm run build` | Build static output to `dist/` and minify HTML and public JS assets |
| `npm run preview` | Preview the production `dist/` build locally |

---

## Project Structure

```text
.
├── .github/
│   └── workflows/
│       └── release.yml             # Tag-triggered dist archive & GitHub Release workflow
├── public/
│   ├── assets/
│   │   ├── ambient-audio.js        # Procedural Web Audio ambience, smoke & click FX
│   │   ├── liquid-wave.js          # WebGL fluid simulation
│   │   └── oxanium-variable.woff2  # Self-hosted Oxanium Variable font
│   ├── manifest.json               # Web app manifest
│   ├── robots.txt                  # Crawler directives
│   ├── sitemap.xml                 # Static sitemap
│   └── favicon*.png / .svg / .ico / apple-touch-icon.png
├── src/
│   ├── components/
│   │   ├── AmbientAudio.astro      # Module script loader for ambient-audio.js
│   │   ├── ClickSparks.astro       # Pointer spark & smoke burst FX
│   │   └── LiquidWave.astro        # Background canvas container
│   ├── pages/
│   │   └── index.astro             # Portfolio page, JSON-LD, sphere & UI scripts
│   └── styles/
│       └── global.css              # Tailwind v4 entry, design tokens & a11y rules
├── astro.config.mjs                # Site URL, Tailwind Vite plugin, inlineStylesheets
├── LICENSE.txt                     # MIT License
├── package.json                    # Dependencies, version (1.0.0) & npm scripts
└── tsconfig.json                   # Strict Astro TypeScript config
```

---

## License

MIT © Mahyar Dayani (see [LICENSE.txt](LICENSE.txt)).
