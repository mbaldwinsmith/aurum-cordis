<h1 align="center">Aurum Cordis</h1>

<p align="center"><em>The Gold of the Heart</em> · Illuminated Edition</p>

<p align="center">
  <a href="https://mbaldwinsmith.github.io/aurum-cordis/"><img alt="Great Work · 4 stages" src="https://img.shields.io/badge/Great%20Work-4%20stages-91621B"></a>
  <a href="https://mbaldwinsmith.github.io/aurum-cordis/pages/cross-reference.html"><img alt="Index · 29 entries" src="https://img.shields.io/badge/Index-29%20entries-35586B"></a>
  <a href="#reading-offline"><img alt="PWA · offline reading" src="https://img.shields.io/badge/PWA-offline%20reading-285A48"></a>
  <a href="https://mbaldwinsmith.github.io/aurum-cordis/aurum-cordis.epub"><img alt="EPUB · illustrated" src="https://img.shields.io/badge/EPUB-illustrated-882C44"></a>
</p>

<p align="center">
  <a href="https://mbaldwinsmith.github.io/aurum-cordis/"><img width="260" src="epub-build/OEBPS/images/cover.jpg" alt="Aurum Cordis — The Philosopher’s Stone and the Word Made Flesh, by Mark Oriel. A golden cross encircled by an ouroboros."></a>
</p>

<p align="center"><strong><a href="https://mbaldwinsmith.github.io/aurum-cordis/">Read online</a> &nbsp; ✦ &nbsp; <a href="https://mbaldwinsmith.github.io/aurum-cordis/aurum-cordis.epub">Download the EPUB</a></strong></p>

*What becomes of the alchemist when the work is done? He has given his attention to the metals in his furnace. Something has happened, meanwhile, to his heart.*

## The Great Work

*Aurum Cordis* is an illustrated Christian reading of the alchemical *Opus Magnum*. Scripture, the Church Fathers and the depth psychology of C. G. Jung meet in the strange company of a black sun, a white rose and a phoenix rising from the fire.

Begin with [Prima Materia](https://mbaldwinsmith.github.io/aurum-cordis/pages/prima-materia.html), the raw material of the Work, or enter through one of its four colours.

<p align="center">
  <a href="https://mbaldwinsmith.github.io/aurum-cordis/pages/nigredo.html"><img width="22%" src="assets/plates/nigredo.webp" alt="Nigredo · Blackening"></a>
  <a href="https://mbaldwinsmith.github.io/aurum-cordis/pages/albedo.html"><img width="22%" src="assets/plates/albedo.webp" alt="Albedo · Whitening"></a>
  <a href="https://mbaldwinsmith.github.io/aurum-cordis/pages/citrinitas.html"><img width="22%" src="assets/plates/citrinitas.webp" alt="Citrinitas · Yellowing"></a>
  <a href="https://mbaldwinsmith.github.io/aurum-cordis/pages/rubedo.html"><img width="22%" src="assets/plates/rubedo-phoenix.webp" alt="Rubedo · Reddening"></a>
</p>

<p align="center"><em>Nigredo &nbsp; ✦ &nbsp; Albedo &nbsp; ✦ &nbsp; Citrinitas &nbsp; ✦ &nbsp; Rubedo</em></p>

In [Sophia](https://mbaldwinsmith.github.io/aurum-cordis/pages/sophia.html), Wisdom lays her table and sends her servants into the streets. By the [epilogue](https://mbaldwinsmith.github.io/aurum-cordis/pages/epilogue.html), we find ourselves in an English pub at closing time, wondering what an hour of silent prayer might have to do with fetching somebody a chair.

For closer study, follow a symbol through the [cross-reference index](https://mbaldwinsmith.github.io/aurum-cordis/pages/cross-reference.html) or consult the [sources and editorial notes](sources.md). Four signs in the text distinguish doctrine, history, analogy and meditation.

## Reading offline

Install the web app from your browser or simply open the book and wait for **Ready to read offline**. Chapters, search, the index and illustrations travel with you. Full-resolution plates and external sources need a connection.

Use **Aa** to change the type, spacing or page colour. Bookmarks and reading position stay in your browser. For an e-reader, download the illustrated EPUB while online.

<details>
<summary><strong>Running and maintaining the edition</strong></summary>

The site uses HTML, CSS and vanilla JavaScript. Run `python3 -m http.server 8000` from the repository root and open [localhost:8000](http://localhost:8000). GitHub Pages serves the root of `main`.

Edit the chapters in `pages/` and the index in `data/cross-reference.json`. The EPUB draws its prose from the site. Regenerate the offline cache whenever a cached file changes, and commit the updated worker with the edition.

The scripts use Python 3, Beautiful Soup, lxml, Playwright, Chromium and ImageMagick. Set `EPUBCHECK_JAR` to the EPUBCheck JAR and optionally `CHROMIUM` to a browser executable.

```sh
sh scripts/illustrations.sh  # Only when the original artwork changes
python3 scripts/book.py
java -jar "$EPUBCHECK_JAR" aurum-cordis.epub
python3 scripts/offline.py
python3 scripts/check.py
```

[Repository licence](LICENSE) · [EPUB imprint](epub-build/OEBPS/xhtml/copyright.xhtml)

</details>

<p align="center"><em>Ora et Labora et Lege</em></p>
