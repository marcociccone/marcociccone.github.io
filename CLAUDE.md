# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal academic website for Marco Ciccone, built with Jekyll and deployed via GitHub Pages at `https://marcociccone.github.io`. The site displays research publications, talks, teaching materials, and biographical info.

## Development Commands

```bash
bundle install           # Install Ruby dependencies
bundle exec jekyll serve # Local dev server at http://localhost:4000
bundle exec jekyll build # Build static site to _site/
```

## Architecture

This is a **data-driven Jekyll site**. Content is stored as YAML data files and rendered via Liquid templates — avoid hardcoding publication data directly into HTML pages.

### Key Data Files (`_data/`)

| File | Purpose |
|------|---------|
| `conferences.yml` | Main list: conference papers and top-venue journal papers |
| `workshops.yml` | Workshop papers and extended abstracts |
| `preprints.yml` | Preprints / under-review papers |
| `journals.yml` | Other journal papers (IEEE Access, TETC), shown after the main list; TPAMI, TMLR and RA-L are in `conferences.yml` |
| `theses.yml` | PhD/MSc theses |
| `people.yml` | Author registry — maps short keys (e.g. `ciccone`) to full names and links |
| `news.yml` | Home-page news, newest first: `date` and Markdown `text` |

### Adding a New Publication

1. Add the author key to `_data/people.yml` if not already present.
2. Add a BibTeX HTML snippet in `bibtex/` (e.g. `bibtex/lastname2025title.html`).
3. Add an entry to the appropriate `_data/*.yml` file with fields:
   - `title`, `venue`, `year`, `link`, `bibtex` (path to BibTeX file)
   - `link` is the arXiv abstract page (`https://arxiv.org/abs/<id>`) whenever the paper is on arXiv; otherwise the publisher page
   - `authors`: list of keys from `people.yml`
   - Optional: `appendix`, `award` (plus optional `award_link` to the announcement, which makes the award tag a link), `first` (co-first author keys), `senior` (senior advisor keys), `early` (earlier workshop version), `talk`, `slides` and `poster` (URLs of a public recording, slide PDF and poster, shown as blue "Talk", "Slides" and "Poster" buttons next to the award), `press` (`label` and `url` of a media mention, shown as a button with that label)
   - Optional: `selected: true` plus a one-line `tldr` to feature the paper under "Selected publications" on the home page
   - Optional: `area` (`collaborative`, `modular` or `efficient`) plus a `short` name (e.g. the method name) to list the paper under "Key works" for that research direction on the home page (`_includes/key_works.html`)

### Paper Rendering

[`_includes/papers_list.html`](_includes/papers_list.html) is the core template — it loops over a passed `include.papers` list and:
- Links each paper title (blue, the accent colour, as are the tutorial titles on `talks.html`)
- Highlights `site.author.me` (set in `_config.yml` as `ciccone`) among the authors, bold and underlined (`.me` class)
- Appends `*` for co-first authors (`paper.first`) and `†` for senior advisors (`paper.senior`)
- Displays venue, year, optional award, and Appendix/BibTeX links (no separate Paper link: the title links to the paper)
- Shows `paper.tldr` when called with `tldr=true` (used for the home page's selected list)
- Adds `include.variant` as an extra class on the list; `variant="selected"` drops the Appendix/BibTeX links for the home page's selected list

Pages like `papers.html` invoke this include by passing filtered data (e.g. `include papers=site.data.conferences`).

### Layout and Navigation

- Single-column layout: `_layouts/default.html`, top nav in `_includes/header.html`, footer in `_includes/footer.html`, all styles in `stylesheets/styles.css` (the `--accent` variable sets the link colour).
- Fonts: the system sans-serif for text; self-hosted TeX Gyre Pagella (`assets/fonts/tex-gyre-pagella/`, the `--serif` variable) for the name, position, headings, research direction titles and paper summaries, matching the Palatino of the CV and research statement.
- The nav lists every page with a `title`; an optional `nav:` front-matter key overrides the label (the home page uses `nav: About`). The CV link is added in `header.html`.
- The CV and research statement are always `assets/cv-ciccone.pdf` and `assets/rs-ciccone.pdf`; replace the files, keep the names.

### `_config.yml` Site-Wide Settings

- `author.me: ciccone` — the key used to bold the site owner in author lists
- `title`, `tagline` and `description` — used by `_includes/head.html` for the page `<title>` (home: "title | tagline"; other pages: "page title | title"), the meta description and the link-preview (Open Graph/Twitter) tags; a page can override the description with a `description` front-matter key
- `defaults` sets `sitemap: false` on `bibtex/` so the BibTeX snippets stay out of the sitemap

### Search and Link Previews

`_includes/head.html` emits the title, meta description, canonical URL, Open Graph/Twitter tags (image: `images/portrait.jpg`) and, on the home page only, a schema.org `Person` JSON-LD block whose `sameAs` lists the Scholar, GitHub, X and LinkedIn profiles from `_config.yml`. The role and employer appear in four places that must be updated together: the hero in `index.html`, `tagline` and `description` in `_config.yml`, and `jobTitle`/`worksFor` in the JSON-LD in `head.html`. Google Analytics 4 (`analytics.google.tracking_id` in `_config.yml`) is loaded in `head.html` on the production hostname only (append `?ga_debug=1` for local dry-run logging or GA4 DebugView), with centralized click and email-copy event tracking in `javascripts/analytics.js`.
- Plugins: `jekyll-sitemap`, `jekyll-redirect-from`
- Math: MathJax enabled via kramdown config
