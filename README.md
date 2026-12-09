# FIELD CUT / INTERACTION TEST LAB

An isolated browser lab for testing scene reordering and node-map interaction. This repository does not contain production user media or production application state.

## Current horizontal test build

- Full-width Director Node Map panel directly below the main lab toolbar.
- One horizontal scene lane rather than a 2D grid.
- Scene-count test presets: 4, 8, 20, 50 and 100 nodes.
- D3 is the default adapter: `d3-drag`, `d3-selection` and `d3-quadtree`.
- D3 Quadtree indexes horizontal target slots; the application model remains responsible for the actual scene order and transaction.
- `FIT ALL / 50–100` frames the complete horizontal sequence, including 100 nodes.
- Individual nodes can expand into a full-width detail card with a compact shot list.
- A synthetic media pool, media bins and an active-scene shot track reproduce the workflow shape of FIELD CUT without using real project data.
- Alternative adapters remain available for comparison.

## Test URL

https://javer-jvr.github.io/FIELD-CUT-TEST/

## Files in the deployed bundle

The static app is stored as a checksummed compressed archive, split into `source/site-v2-part-*.b64`. GitHub Actions reconstructs the archive, verifies SHA-256, and deploys `index.html`, `app.js` and `styles.css` to Pages.

## Verification notes

Static checks cover JavaScript syntax, unique HTML IDs, direct DOM selectors, scene-count presets, default D3 selection and the horizontal 100-slot model. Real browser interaction, external CDN availability and Safari behavior still need hands-on testing on the deployed page.
