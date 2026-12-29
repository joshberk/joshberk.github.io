# 2027 redesign: implementation report

Branch `redesign/2027-intelligence-observatory`, from `main` at
`00c851635c64e7f9bffdae76d3182a43a2f0601a` (the baseline). Not merged, not deployed.
Measured on 2026-12-29 in a cloud container with Chromium only.

## Visual comparison with the prototype

Full-page screenshots, prototype against Jekyll build, dark and light.

| Compared | Result |
|---|---|
| 9 templates at 1440 and 390, both themes | same page height; 0.00% of pixels differ except below |
| 4 further reports at 1440 and 390, both themes | 0.00% |
| Home, Research, Solvi at 768, 1024, 1920, 2560, dark | at most 0.14% |
| 20 interaction states (scroll, topics, menu, explorer, cases, report) | at most 0.47% |

The remaining differences are the newer Study 2 figures and slight network
rendering differences (cached images instead of redrawing each frame).

## Content

- Every original text block is present. On the homepage, three case links show the
  same words in a different order, as in the prototype.
- Titles, descriptions, canonical URLs, Open Graph, structured data, feed and
  sitemap URLs are unchanged. No link or image was lost.
- `_investigations/`, `_posts/`, `_data/projects.yml` and workflows are untouched.
- New text is limited to the prototype's own labels and the disclaimer already used
  on the site.

### Homepage metrics

| Metric | `main` | Redesign | Prototype (stale) |
|---|---|---|---|
| IEEE papers accepted in 2026 | 2 | 2 | 2 |
| Eepsites crawled (Study 1) | 1,400 | 1,400 | 1,400 |
| Hyperlinks mapped into a graph (Study 1) | 366,304 | 366,304 | 366,304 |
| Validation dataset | Open data | Open data | Open data |
| Study 2 eepsites tracked | 35,360 | 35,360 | 35,330 |
| Study 2 pages fetched | 87,555 | 87,555 | 86,761 |
| Study 2 hyperlinks mapped | 2,342,736 | 2,342,736 | 2,291,213 |
| Study 2 network observations | 3,207,855 | 3,207,855 | 3,178,348 |
| Updated | Dec 2026 | Dec 2026 | Dec 2026 |
| Statuses | In progress, Writing, Studying | same | same |

A mock refresh commit on `main` merged into this branch without conflict.

## Functional checks

729 passed, 0 failed: 13 pages at 10 widths, links, anchors, images, redirects,
no-JavaScript reading, navigation and report details, print, theme, keyboard, menu, network,
explorers, filters, resizing across the desktop breakpoint, report tools and their focus, script errors, policy violations, and whether each
relationship's sentence is on the page it cites.

## Accessibility

axe-core with WCAG 2.2 A/AA and best-practice rules: no violations on 13 pages in
both themes at 1440 and 390 (52 runs). axe could not decide the contrast of some
text; the palette's lowest text contrast is 6.99:1 dark and 5.51:1 light.
Automated checks do not certify conformance. No screen reader was used.

## Performance (lab, not field data)

| Page | Device | LCP ms | CLS | Slowest interaction ms | Longest scroll frame ms | KB |
|---|---|---|---|---|---|---|
| Home, `main` | desktop | 80 | 0 | 24 | 17 | 2187 |
| Home, prototype | desktop | 144 | 0 | 72 | 33 | 2737 |
| Home, redesign | desktop | 108 | 0 | 72 | 17 | 517 |
| Home, redesign | phone* | 992 | 0 | 16 | 17 | 462 |
| Research | phone* | 1000 | 0.02 | 32 | 17 | 387 |
| Solvi report | phone* | 1064 | 0.003 | 40 | 17 | 339 |

\* emulated: 4x slower CPU and a requested slow-4G profile. The prototype and `main`
were measured once, the homepage three times, other pages twice. Interaction is the
slowest scripted click, not field INP. The opening animation on a phone still causes
about 350 ms of blocking time (prototype 770 ms, `main` 24 ms). Analytics was blocked.

## Security

- Content Security Policy is tighter: Google Fonts hosts removed, nothing added.
  Fonts are served locally with their licences.
- No inline scripts, `eval` or `innerHTML`. Dynamic text is set as text.
- Defanged indicators are never links. Analytics is unchanged.

## Remaining differences and gaps

- Dark is now the default for visitors without a saved choice, as in the prototype.
  The current site defaults to light.
- Reduced motion shows still drawings that scroll with the page.
- The page works without JavaScript; the prototype did not.
- Firefox and WebKit are not installed here, so neither was tested.
- The live site could not be opened from here. The figures were compared with
  `main`, which GitHub reports as the deployed commit.

## Deployment checklist

1. Fetch `main`; merge it into this branch and check the "Now" line.
2. Run `npm run check`, also with `BROWSER=firefox` and `BROWSER=webkit`.
3. Review on a real phone and with a screen reader.
4. Decide on `content-corrections.md`.
5. Open and merge a pull request; wait for the Pages build.
6. On the live site check: figures, both themes, one redirect, `/feed.xml`,
   analytics, and no policy errors in the console.
7. After the next Study 2 refresh, confirm that the figures change.

## Rollback

After merging, revert the merge commit; Pages rebuilds the old site:

```sh
git revert -m 1 <merge commit>
```

Before merging, `main` is unchanged at the baseline and nothing is needed.
