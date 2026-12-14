# Development and verification

Use Node 24, then run these commands in the project root.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run dev
```

Stop the development server with Ctrl+C. For the production checks run the following. Playwright starts a local preview on 127.0.0.1 port 4191 or uses the existing one. Make sure that port serves this build.

```sh
npm run lint
npm test
npm run build
npm run e2e
npm audit
```

Use `npx prettier --write src tests` to format changes. Vitest covers schema validation, group geometry, clipboard IDs, deletion and undo. Playwright tests real browser interactions, persistence, files, theme, layout, stale tabs and offline sessions. See .engineering/evidence/update-browser.log for the measured run.

## Lessons from the tests

- The first node jumped to the centre because fit-to-view switched on as soon as the node count changed. Board.tsx captures that choice at project entry. A placement test checks the actual left edge.
- Chromium initially received cached HTML but missed JavaScript offline. The preview server sent Vary on Origin. The service worker matches only the known static URLs and ignores that variation. The offline test reloads twice and exports SVG.
- Ungrouping previously left invalid edges. The same cleanup now handles both deletion and ungrouping. The browser also waits for a confirmed project deletion to commit before displaying the next project.
- React Flow can finish selecting a node after a self-connection callback. connect.ts finalises the edge selection on the next animation frame. The test changes its direction and deletes it independently.

## Measurements and limits

Local Apple M4, Darwin 24.5 arm64, Node 24.21, production preview, 1440 × 900 headless Playwright browsers, three workers. One measured run per engine importing 300 nodes and 299 edges from a synthetic JSON file through two animation frames after all elements appeared took 109 ms in Chromium, 146 ms in WebKit and 220 ms in Firefox. All were under the proposed three-second target. These timings include test overhead. They do not measure sustained drag frame rates or bound larger workloads. All nodes render to support full-board export.

The editor targets laptops and desktops. Group nesting is one level. A reduced-width check and Chromium axe scan cover part of accessibility. Screen readers, physical touch devices and native installation prompts have not been verified. Offline tests use browser network simulation. No encryption, live sync or automatic merge. Asset bundling produces a size warning for the main JavaScript chunk and removes two dependency annotations during build.

## Static hosting and rollback

Run the build and serve the contents of dist together over HTTPS or localhost. Serve sw.js with revalidation enabled. Static hosting needs no API or environment secrets. Keep a previous build available, export JSON before upgrades and close existing tabs to activate a new worker. Restore the previous directory to roll back. Keep the same origin to retain local data. Never load these files with a file URL. Installation availability depends on browser support. No public deployment is configured.

Version 1.1 adds tests for malformed strokes, fenced data, offline preview rendering with network blocked, independent workspace import, sketch captions, erasure, persistence, custom paper and dark group export. A Chrome clipboard check matched the downloaded brief. Native OS share targets and downstream AI responses are unverified. Use synthetic data only for manual tests.

## Diagram research and V1 tests

[TextFlow, NAACL 2025](https://aclanthology.org/2025.naacl-long.180/) evaluated structured text between visual extraction and reasoning. [FlowVQA, ACL 2024](https://aclanthology.org/2024.findings-acl.78/) tests tasks including logical progression and decisions. [TRACE, EMNLP 2026](https://aclanthology.org/2026.emnlp-main.1704/) examines recovering directional relationships. We already have the graph and can skip extracting arrow directions from pixels. The image supplies the sketch and layout, while the text names both ends, branch labels, groups and directions. Those studies concern comprehension and do not establish improved coding accuracy in every agent.

A same-model reviewer independently traced both example outcomes from the generated brief and correctly identified that the retry note did not specify a loop. This is a single smoke test. We added a standalone-note check. Browser tests cover translations, anchored bends, undo, restoration, exported PNG and Markdown pairs, and retention of the chosen task when opening an issue. The ZIP can increase peak memory on very large boards. Fall back to Markdown when raster export is impractical.
