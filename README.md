# Aurum Cordis

*Aurum Cordis* (“The Gold of the Heart”) is a static website that reads the alchemical **Opus Magnum** through three lenses at once: classical alchemy, orthodox Christian theology, and Jungian depth psychology.

![Aurum Cordis emblem](assets/diagrams/aurum-cordis.png)

## Why this project exists

Most modern summaries flatten alchemy into either chemistry history or esoteric mysticism. This project instead treats alchemy as a symbolic grammar for transformation and puts it in structured dialogue with:

- Patristic and classical Christian theology,
- Scriptural exegesis,
- Jung’s account of individuation and the unconscious.

The result is a long-form, chaptered reading experience designed for careful study rather than quick reference.

## What’s in the site

### Core sequence (the Great Work)

- **Foundations:** Prima Materia, Four Elements, Tria Prima, Seven Metals
- **Stages:** Nigredo, Albedo, Citrinitas, Rubedo
- **Synthesis:** Philosopher’s Stone, Opus Magnum
- **Context:** Jung & Alchemy, Sophia · Wisdom at the Table
- **Epilogue:** The Multiplication of Gold · From Theosis to Hospitality

### Reference appendices

- **Cross-Reference Index** (`pages/cross-reference.html`): filterable theological/Jungian/scriptural index driven by JSON data.

![Opus Magnum diagram](assets/diagrams/opus-magnum.png)

## Design and implementation

This is a **no-build** web project:

- HTML pages in `/` and `/pages`
- Shared styling in `css/base.css`, `css/components.css`, `css/animations.css`
- Per-page styling in `css/pages/`
- Lightweight vanilla JavaScript in `js/main.js`
- Content/data assets in `assets/` and `data/`

### Front-end behavior

The JavaScript layer provides:

- scroll-triggered reveal animations,
- smooth anchor scrolling,
- active nav highlighting,
- dropdown and mobile nav behavior,
- lazy background and image loading,
- optional page-specific interactions.

## The reading edition

Use **Contents** for chapters and local headings, **Search** for the complete text including notes, **Saved** for bookmarks and **Aa** to adjust the reading surface. Bookmarks, progress and preferences stay in browser storage. The [editorial register](sources.md) records what has been checked, what has been recast as meditation and which print references remain open.

Serve over HTTPS or localhost to enable installation. After the first successful offline preparation, chapters, fonts, search, the cross-reference index and the smaller plates work without a connection. The EPUB, external sources and original-resolution illustrations are fetched on demand. Previously installed editions update after the old tabs close. Use the browser’s installation menu if no install button is available.

### Maintaining the edition

Edit the HTML chapters and index JSON first. The browser and the book share the same prose. The EPUB uses reflowable entries for wide tables, the written explanations of interactive diagrams, static chapter links, and compressed plates. The original engraving files remain in the project.

From the repository root, with Python 3, beautifulsoup4, lxml, playwright, Chromium and ImageMagick available, run the following commands. Regenerate web plates only when artwork changes. Set CHROMIUM to override the Playwright executable and EPUBCHECK_JAR to the path of EPUBCheck.

```sh
sh scripts/illustrations.sh
python scripts/book.py
java -jar "$EPUBCHECK_JAR" aurum-cordis.epub
python scripts/offline.py
python scripts/check.py
```

Keep the regenerated worker in the same release as changed pages. Its cache version includes the contents of each offline file. The existing front matter carries the book’s original author name, Mark Oriel. The web edition retains the existing website credit.

## Project structure

```text
aurum-cordis/
├── index.html
├── pages/
│   ├── prima-materia.html
│   ├── four-elements.html
│   ├── sulphur-mercury-salt.html
│   ├── seven-metals.html
│   ├── nigredo.html
│   ├── albedo.html
│   ├── citrinitas.html
│   ├── rubedo.html
│   ├── philosophers-stone.html
│   ├── opus-magnum.html
│   ├── jung.html
│   ├── bibliography.html
│   └── cross-reference.html
├── css/
│   ├── base.css
│   ├── components.css
│   ├── animations.css
│   └── pages/
├── js/
│   ├── main.js
│   ├── diagrams.js
│   └── search.js
├── data/
│   └── cross-reference.json
└── assets/
    ├── icons/
    └── diagrams/
```

## Run locally

Because there is no build step, you can serve the project with any static file server.

### Python

```bash
python3 -m http.server 8000
```

Then open: <http://localhost:8000>

### Node (optional)

```bash
npx serve .
```

## Deploy

The repository is structured for straightforward GitHub Pages deployment:

1. Push to your GitHub repository.
2. Enable **Pages** in repo settings.
3. Set source to the default branch root.

## Using diagrams in documentation and pages

The `/assets/diagrams/` directory contains reusable thematic artwork suitable for:

- hero figures,
- chapter headers,
- README/documentation visuals,
- teaching materials.

Suggested highlights:

- `assets/diagrams/prima-materia.png`
- `assets/diagrams/nigredo.png`
- `assets/diagrams/albedo.png`
- `assets/diagrams/citrinitas.png`
- `assets/diagrams/rubedo-phoenix.png`
- `assets/diagrams/philosophers-stone.png`

![Philosopher's Stone diagram](assets/diagrams/philosophers-stone.png)

## Editorial posture

This project is explicitly confessional and interpretive.

- It does **not** present all alchemical traditions as equivalent.
- It does **not** reduce theology to psychology.
- It does **not** claim historical alchemy was “secretly modern chemistry.”

Instead, it offers a comparative reading framework for symbolic theology, spiritual formation, and historical alchemical language.

## License

See [LICENSE](LICENSE).

---

*Ora et Labora et Lege*
