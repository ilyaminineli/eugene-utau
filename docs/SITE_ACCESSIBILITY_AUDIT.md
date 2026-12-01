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

| Text colour | On `#fffdf9` | On `#f3ece3` |
| --- | ---: | ---: |
| Accent `#99574e` | 5.40:1 | 4.68:1 |
| Blue `#4f6d8a` | 5.32:1 | 4.61:1 |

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

## Tests still required after deployment

This is a source-level audit, not a certification of WCAG conformance. The repository is static and the changes are on a working branch, so the following visual/manual checks remain necessary on the deployed pages:

1. Test at 320px, 375px, tablet and desktop widths, including long Japanese headings and tables.
2. Test 200% and 400% browser zoom/reflow and ensure no clipped or hidden content.
3. Navigate every page with keyboard only and verify focus visibility/order.
4. Test with at least one screen reader (NVDA or VoiceOver), especially skip navigation, specification tables and generation switchers.
5. Run axe/Lighthouse on the deployed site and verify social-card rendering with the target sharing platforms. SVG social-preview support varies by platform; convert the source artwork to PNG/JPEG if a platform does not display it.

No visual-browser, screen-reader or live crawler test is claimed in this report.
