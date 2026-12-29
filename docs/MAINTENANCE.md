# Maintaining the site

`docs/` is excluded from the published site.

## Preview

```sh
bundle install
bundle exec jekyll serve      # http://localhost:4000
```

GitHub Pages builds the site itself on push to `main`; there is no extra build step.

## Study 2 figures (homepage "Now")

The refresh replaces one line in `index.md`: the `<li>` containing
"Collecting now, so far:". That line and the "Updated" line above it are
byte-for-byte what they were before the redesign, so the same replacement works.
Keep their form; `_sass/_site.scss` styles them as they are.
Study 1 figures (1,400 and 366,304) are in the `stats` list higher up and are
never touched by the refresh.

## Add an investigation

1. Copy `_templates/investigation-template.md` to `_investigations/<slug>.md`.
2. Add an entry to `_data/cases.yml`. Filter counts update themselves. Set
   `preview: true` to show the report's techniques and timeline.
3. Put screenshots under `assets/images/posts/` and run
   `ruby scripts/image-dimensions.rb`, so pages do not jump while images load.
4. The interactive summary appears by itself when the report has these headings:
   "Incident Timeline" (list items `**[time]** ── event`), "MITRE ATT&CK Matrix
   Mapping" and "Consolidated Indicators of Compromise" (tables). Without them
   the report gets the plain reading layout.
5. Optional: add a diagram to `_data/evidence_diagrams.yml`. Draw a line only
   where a sentence in the report documents the connection, and quote it.
6. A homepage case link is edited by hand in `index.md`.

## Add research or a publication

Edit `research.md` or `publications.md`; copy an existing `<li class="cite">`.
The Resume has its own list in `resume.md`.

## Add a relationship

Edit `_data/relationships.yml`: a node, then a link with the page and the exact
sentence that documents it. The check below fails if the sentence is not there.

## Network illustration

`assets/js/network-data.js` is fixed, decorative data. It must never be described
as measurements, and the caption saying so must stay. On the homepage only,
`assets/js/network-matrix.js` computes a proportional 20x20 block-density matrix
directly from `JB.graph` (zero duplicated data, density mode only) for the
user-initiated Graph / Matrix view control.

## Checks

```sh
npm install                                     # playwright, axe-core
npx playwright install chromium firefox webkit  # first time only
bundle exec jekyll serve                        # in another terminal
npm run check                                   # or check:pages, check:behaviour, ...
BROWSER=firefox npm run check:behaviour
node test/compare-content.js <old build url> <new build url>
node test/performance.js http://localhost:4000
```

## Styles and scripts

`assets/css/style.scss` imports `_sass/*`, one file per part of the site. Colours
are tokens in `_sass/_theme.scss`. Keep partials ASCII and avoid bare `min()`,
`max()` and `rgb(0 0 0 / .5)`: GitHub Pages uses an old Sass version that rejects
them. Scripts are listed in a page's `scripts:` front matter. The Content Security
Policy in `_layouts/default.html` and `_headers` allows no inline scripts.
