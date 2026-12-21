# Qedline Labs: tallyd site

[![Website](https://img.shields.io/badge/website-qedlinelabs.cfd-2563EB)](https://qedlinelabs.cfd)
[![X](https://img.shields.io/badge/X-@QedlineLabs-090C12)](https://x.com/QedlineLabs)

Marketing site for **tallyd**, a Lean 4 verification engine that checks what an AI coding agent actually did and writes a plain-English receipt.

- Website: [qedlinelabs.cfd](https://qedlinelabs.cfd)
- X: [@QedlineLabs](https://x.com/QedlineLabs)

## Stack

Static HTML, one stylesheet, and one vanilla JavaScript file. No framework, no build step.

- `index.html`: home page (hero, metrics, links to each section)
- `architecture.html`, `benchmarks.html`, `status.html`, `open-core.html`: one page per nav item
- `styles.css`: design system (Inter + JetBrains Mono, slate + cobalt palette)
- `app.js`: interactions (isometric SVG plates, pipeline simulator, live rule compiler, multi-host bus, odometer counters, TL;DR drain)
- `assets/`: logo / favicon

## Run locally

Open `index.html` in a browser, or serve the folder:

```
npx serve .
```

## Before launch

- The metrics, benchmarks and roadmap figures are placeholders. Replace them with real numbers.
- Footer links for Privacy, Security Policy, License, Beta Access, Release Notes and Bug Bounties still point to `#`.
