# FIELD CUT / INTERACTION LAB

An isolated browser lab for evaluating live scene reordering techniques before any integration into the production FIELD CUT application.

## Live site

https://javer-jvr.github.io/FIELD-CUT-TEST/

## What is being compared

- **Hybrid / dnd-kit + D3 Quadtree + WAAPI FLIP** — dnd-kit DOM sensor/lifecycle, application-owned transactional ordering, D3 spatial lookup, stable keyed DOM and FLIP motion.
- **SortableJS** — sortable-list mechanics and swap thresholds.
- **Atlassian Pragmatic Drag and Drop** — element adapter, drag handles, targets and monitors.
- **interact.js** — pointer-driven element movement.
- **D3 drag** — coordinate and subject/container model.
- **Native Pointer Events** — reference implementation and fallback.

The lab uses synthetic scenes only. It does not connect to production data or the production IndexedDB database.

## Publish with GitHub Pages

1. Open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/pages.yml` extracts the static site and deploys it.

## Source layout

The deploy workflow reconstructs `index.html`, `app.js` and `styles.css` from the compressed source parts under `source/`. This keeps the experiment payload as a simple, reproducible archive while allowing Pages to publish a normal static site.

The detailed generated source package and test notes are attached to the setup conversation. Update the source archive when changing the lab, then push to `main`.

## Test status

The Native Pointer Events baseline was exercised in headless Chromium, including long-distance reorder, 50 nodes, scroll/zoom, model/timeline consistency, stable DOM identity and cancel rollback. External CDN imports were unavailable in that test environment, so the third-party adapters and Safari have not yet been runtime-verified. Do not treat the availability of an adapter in the selector as proof that its browser integration has passed.

## Safety boundary

No production FIELD CUT files are imported or modified by this repository. Changes here are experimental until reviewed and explicitly ported to the production repository.
