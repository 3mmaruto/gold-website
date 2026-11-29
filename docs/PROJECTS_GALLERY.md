# Projects gallery

## 2026-11-29 public release candidate

The bilingual portfolio now contains twelve installations. This update adds
Al-Bara in Idlib and another documented installation in Arbin; it does not
infer customer identity, commissioning dates, model or performance from the
photographs. Each of the twelve projects has a stable Arabic and English URL.
Both index pages, all 24 detail pages and the 67-URL sitemap are generated
from the public, validated dataset. Original source files are not published.
The global footer separates company links from products and solutions, while
preserving direct contact links and the product catalogue. The historical
implementation notes and counts below describe the earlier local build only.

## 2026-11-19 implementation baseline

Date: 2026-11-19. This change is a local release candidate, not a deployment.

## Delivered scope

- `/ar/projects/` and `/en/projects/`, plus a stable detail URL for each project.
- Ten reviewed projects with ten genuine photographs. Short source material stays
  short; no invented customer identities, completion dates or performance claims.
- Visible location, work type and summary; one details link per card. Search and
  type filtering retain their URL state when returning from a detail page.
- Three desktop columns, two tablet columns and one phone column. Photographs
  retain their full composition rather than being cropped to remove context.
- Accessible optional photo dialog, Escape/focus restoration, and a full-size
  image link. The photos and project content remain visible without JavaScript.
- Reciprocal AR/EN links, canonical URLs, localized metadata and image previews,
  CollectionPage/WebPage/ImageObject/BreadcrumbList data, and sitemap entries.

QIDMU UI Craft guided the restrained extension of the existing visual system,
permanently visible card information, readable RTL spacing, native filters and
focus handling. QIDMU SEO guided the crawlable bilingual route structure and
source-backed metadata. These checks do not guarantee search-engine indexing or
ranking.

## Public data contract

The public build input is `frontend-v2/app/data/projects.json`, validated by
`app/lib/project-contract.js`. It contains `schemaVersion: 1`, `mediaOrigin` and
`projects`.

Each project has a permanent `id` and `slug`, bilingual `title`, `location`,
`summary` and paragraph-array `description`, a `workType`, optional verified
`completedAt` (otherwise `null`), explicit `productSlugs`, and `images`.

Each image has content-addressed public asset paths, actual dimensions, ordered
responsive widths, bilingual alternative text, an optional bilingual caption,
and an explicit `cover` flag. Exactly one cover is required per project. Unknown
fields, duplicate identities, incomplete translations and unsafe asset paths
are rejected. Plain text is rendered as text, not source HTML.

An approved HTTPS `mediaOrigin` can prefix the stable media paths later. The
current value is empty, so all assets are served locally with the static site.
The schema is an integration boundary, not an implemented API or ERP editor.

## Private editorial import

Keep the original photographs, source URLs/text, review notes and editorial
manifest outside Git and outside `public/`. Only explicitly approved records
with rights/privacy review and source provenance enter the public manifest.
An approval flag records a human review; the importer cannot establish ownership
or publication rights itself.

From `frontend-v2/`:

```sh
node scripts/prepare-projects.mjs <private-editorial-json>
node scripts/generate-sitemap.mjs
```

The private input has `schemaVersion: 1` and a `projects` array. In addition to
the public text fields, each approved record requires `status: "approved"`,
`rightsReviewed: true`, `privacyReviewed: true`, an HTTPS Facebook `sourceUrl`
and nonempty `sourceText`. Image entries use a relative local `file`, bilingual
`alt`, optional `caption`, and a `cover` boolean.

The importer verifies that images stay inside the editorial directory, accepts
bounded static raster photographs, strips metadata, and generates JPEG fallbacks
plus responsive WebP/AVIF variants without enlarging the originals. It validates
all records before writing and replaces the public manifest only after assets
are prepared. It does not remove old files automatically.

For text-only corrections, `--metadata-only` reuses existing assets, checks their
presence and updates the public manifest without recompressing photographs.
Source URLs/text, social publication dates, local paths and review flags are not
part of the public allowlist. A post's publication date is not a completion date.

## Verification

Run from `frontend-v2/` after installing the lockfile dependencies:

```sh
npm run test:projects
node --test --test-concurrency=1 tests/*.test.mjs
npm run typecheck
npm run build
node scripts/generate-sitemap.mjs --check
node scripts/check-projects.mjs
node scripts/check-water-cylinders.mjs --built
```

The commit's reproducible unit/component tests total **68 passed**, including
**18 gallery tests**. Untracked Google-review experiments are not included in
this count or change. The local run selected the same test files explicitly to
exclude that unrelated work.

Final local type generation and React Router production build succeeded. Built
HTML checks passed for **22 gallery routes**, **64 project image assets**, and
the complete **63-route sitemap**. The existing cylinder integration checker
also passed across all 63 pages and 244 local image assets; its route count now
includes the gallery without dropping the existing pages.

Browser checks covered AR/EN, search/type combinations including rapid input,
empty/reset state, detail/back query retention, language equivalents, mobile
layout and native photo-dialog keyboard behavior. Final saved evidence includes
1440 px desktop, 768 px tablet and 390 px mobile/dialog views. Independent review
also checked 320 px. The final built preview had no captured console errors or
warnings during the inspected index/detail/dialog flow.

Local development and preview bind to loopback and send `X-Robots-Tag: noindex,
nofollow`. Public builds retain the intended canonical/indexable project pages;
query variants and missing projects are marked noindex by route metadata. A
missing project is rejected by both server and client loaders. Hosting-level
404 behavior remains part of the eventual deployment smoke test.

## Boundaries and remaining release work

- No push, merge, deployment, DNS, bucket/IAM or ERP changes in this work.
- No gallery CMS, employee upload flow, automatic translation or remote API yet.
- No Google-review widget or review claims included.
- The private source audit and QA screenshots remain local, outside the commit.
- Before publication: review the exact commit and media permissions, approve
  the normal release path, then verify real-host routes, headers, 404 handling,
  image delivery and the existing production intake configuration. This local
  gallery check did not send a visitor request or change intake settings.
