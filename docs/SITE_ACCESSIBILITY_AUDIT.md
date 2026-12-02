# Site Accessibility and Mobile-Reading Audit

**Review date:** 2 December 2026  
**Scope:** 28 static HTML routes (14 English and 14 Japanese), shared stylesheets, local navigation targets, media embeds, tables, metadata and the bilingual sitemap.

## Findings and changes made

### Navigation and structure

- Added a visible-on-focus skip link to all 28 pages and a matching `id="main-content"` on each main landmark.
- Added `aria-current="page"` to the active navigation and voice-generation links. Resource subpages identify Resources as the current section.
- Added a visually hidden second-level heading where timeline pages previously jumped from `h1` to `h3`.
- Retained labelled navigation landmarks and the existing single-`h1` page structure.

### Text alternatives and data tables

- Source review found no `img` element without an `alt` attribute.
- Embedded YouTube frames have descriptive `title` attributes and lazy loading.
- Added captions and explicit `scope="row"` / `scope="col"` associations to the 14 specification tables.
- Checked local page and asset references against the repository tree, plus page-local fragment links. No unresolved local targets were found in the reviewed pages.

### Keyboard and touch access

- Increased focus indicators to a 3px outline with a contrasting treatment for navigation on its darker background.
- Added a 44px minimum height to primary navigation and common link controls.
- Added a dedicated skip-link focus state.
- Preserved the existing reduced-motion preference support.

### Colour contrast

The shared text accent and section-heading blue were darkened while retaining the paper/teal palette. Calculated contrast ratios against the two principal paper surfaces are:

| Text colour      | On `#fffdf9` | On `#f3ece3` |
| ---------------- | -----------: | -----------: |
| Accent `#99574e` |       5.40:1 |       4.68:1 |
| Blue `#4f6d8a`   |       5.32:1 |       4.61:1 |

Both colours now exceed the WCAG AA 4.5:1 threshold for normal text against these surfaces.

### Japanese reading and typography

- Applied Japanese-specific strict line breaking to reduce punctuation at line starts and ends.
- Kept normal word-breaking, disabled hyphenation, and enabled proportional Japanese glyph spacing where the selected font supports it.
- Increased Japanese body line height and slightly reduced excess letter spacing in headings, navigation and labels.
- Added responsive table-cell wrapping and restored a more usable specification-table text size on narrow screens.
- Retained the existing BIZ UDMincho-led visual identity and font fallbacks.

### Search metadata

- Replaced generic Japanese descriptions with content-specific summaries for all 14 Japanese routes.
- Updated reciprocal English/Japanese sitemap alternates for all 14 page pairs.
- Added structured data for the creator, fictional character and both voicebank generations. The records use Schema.org `Person`, `WebSite` and `CreativeWork` types; the fictional character is linked to the voicebank works through `character`.
- Added the dedicated 1200×630 Eugene:RE social-card artwork. The SVG source is at `assets/social/eugene-re-og.svg`; the RE pages reference it in Open Graph and Twitter metadata.

## Validation performed

- Parsed the JSON-LD blocks as JSON.
- Checked the sitemap entries and reciprocal language alternates.
- Checked page-level canonical and hreflang declarations.
- Reviewed image alternative text, iframe titles, table captions/scopes, active-page semantics, local links and local fragments.
- Calculated contrast ratios for the revised accent and heading colours.

## Browser-based accessibility and visual QA — 2 December 2026

The source-level review was followed by a headless Chromium run against a local preview of the QA branch. The run tested the amended HTML and shared styles without deploying it to GitHub Pages.

### Coverage

- **28 routes:** all 14 English and 14 Japanese routes listed in the sitemap.
- **62 rendered states:** all routes at 1440×1000 and 390×844, plus six important English/Japanese routes at 320×740.
- **62 full-page screenshots** captured as workflow artifacts.
- **28 axe scans** at the 390px mobile viewport, using WCAG 2.0 A/AA, WCAG 2.1 A/AA and WCAG 2.2 AA rule tags.
- Automated checks covered HTTP status, page title and heading count, main landmark, document language, skip-link target and focus, horizontal overflow, local image loading, fragment targets, accessible names on links and buttons, iframe titles, internal resource errors, page errors and language-switch destinations.

### Findings and fixes

1. The baseline run found five English pages without the EN / 日本語 control: eugene-re.html, guidelines.html, changelog.html, terms.html and usage.html. Restored the existing language-switcher component and stylesheet on those pages, linking each to its corresponding Japanese route.
2. The axe scan found insufficient contrast on the lavender selected-state surfaces (#d5a5fd), where accent and muted text measured 2.77:1 and 3.34:1. Updated the affected selected-state text to the existing deep palette colour (#3f3150), which measures approximately 6.02:1 against the lavender surface.
3. The initial music-page axe scan reported ARIA and button-name findings inside the embedded YouTube player UI. These belong to the third-party iframe, not the website's own document. The final parent-page axe scan excludes iframe internals; the test separately verifies that every iframe has a descriptive title. This does not certify the accessibility of YouTube's internal controls.

### Final automated result

| Check                  | Result |
| ---------------------- | -----: |
| Routes                 |     28 |
| Page / viewport states |     62 |
| axe scans              |     28 |
| axe violations         |      0 |
| Failed assertions      |      0 |
| Warnings               |      0 |
| Screenshots            |     62 |

The run completed successfully. Screenshots and the JSON / Markdown reports are retained in the GitHub Actions artifact eugene-utau-browser-qa for 14 days.

### Remaining manual checks

This is a browser-based automated review, not a certification of WCAG conformance. The following still require manual testing:

- Full keyboard traversal and interaction flows, beyond the automated first-Tab skip-link check.
- 200% and 400% browser zoom / reflow.
- Screen-reader review with NVDA or VoiceOver, including the data tables and voice-generation switchers.
- Real-device checks in Safari and Firefox, plus touch interaction on physical hardware.
- Live production smoke test after the changes are merged and deployed.
- Social-preview rendering and performance / Core Web Vitals checks.

No changes were made to the production branch as part of this QA pass.
