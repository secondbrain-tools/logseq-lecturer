# Design for the Logseq Lecturer website

## Approach and decisions

Build the English site with Node.js 24.15.0, markdown-it, semantic HTML and local CSS. Give website/ its own package.json and package-lock.json outside the root npm workspaces. This keeps Pages installation independent of the product toolchain. Serve website/dist/ from a Pages project rooted at the repository. The root build renders the configured user-doc book and passes --with-guide to the site package. The standalone package links to GitHub when built without the book. Keep the public routes independent of disk layout. The root npm scripts delegate to the site package.

The opening line is “Turn your Logseq notes into slides and handouts.” Introduce both outputs and how authors can build their own web components to illustrate a concept on a slide. Follow the introduction with “View example presentation” and “Download handout (PDF)”. Mark the new tab accessibly and use the same-origin download attribute for the PDF. Link Logseq in the introduction to its homepage. Layer an expandable screenshot of the Slide ribbon in Logseq over the linked example slide and the handout. Check the link destination, image loading, keyboard activation and dismissal at phone and desktop sizes. Use the question “Which sum would you bet on?” to connect the outline screenshot, the interactive distribution and the worked handout. Show how to write and style the outline, optionally add a separately developed web component, then present and share. Keep the four navigation links on one line on phones with an accessible GitHub icon. Keep navigation to Installation, GitHub and the guide concise. Use legible type, generous space, a single accent, descriptive image alternatives, visible focus and a layout that stacks on small screens. No placeholder playground, embedded deck, external fonts or client framework is needed.

### Shared product icon and screenshot preview

The selected stacked-slide outline uses the existing suite-distribution logo contract. The source drawings in docs/brand/ feed scripts/brand_assets.py, including the new website/assets/mark.svg copy. The plugin toolbar uses the single-color mark. Desktop PNGs include a reduced 16-pixel drawing. The tray adapter preserves status badges over a simplified outline. Verify drift detection, native toolbar and tray behavior and packaged copies. The three workflow images use native HTML popovers. Capture the full Logseq window for the first image as described in website/README.md and verify keyboard dismissal in Chromium.

## Hexagonal realization

### Refresh the example / suite foundation

The proposed root command npm run website:update-demo drives website/update-demo.mjs. It binds src/example.mjs refreshExample to readReport, readVerifiedFile and replaceExample in src/files.mjs, all relative to website/. These functions implement the filesystem needs of the Refresh the example requirement. The application selects entries and plans public names in memory. The adapter owns real paths, hashing and replacement.

Use output/demo/report.json written by demo/tools/generate.mjs after npm run demo:generate succeeds. Read logseq-lecturer/cli-v1 generate with status ok and exactly one committed result.publications entry named “Logseq Lecturer in 18 slides”. Check fresh presentation and document targets with equal nonempty snapshotId values. Direct mode can have a null generationId. Use the reported directory under output/demo/builds, never glob by recency. Verify the entrypoints and selected dependencies against byte lengths and SHA-256 values as they are staged. Reject absolute resource paths, traversal, links, duplicate destinations and unlisted references. Keep the Presentation's relative layout under examples/dice/presentation/ and rename only the document entrypoint to examples/dice/handout.pdf.

Use a reviewed list of browser files covering HTML, scripts and module imports, styles and their resources, fonts, media and the dice App. Check the actual export for required notices and supply reviewed notices alongside the example. Exclude Typst sources, provider configuration, settings, reports and unrelated Lectures. Record relative paths and hashes in a private reproducible inventory outside the served tree. Review changes in the selected resources and notices under LICENSES.md. Stop on unknown dependencies. Stage the pair and inventory together on the same filesystem, validate first, then swap with backup and restore on failure. Detect an interrupted swap on retry. Do not retain local paths or credential values. Version the reviewed example with the site sources. An older reviewed pair can be restored as a unit from Git.

### Build the product website / suite foundation

The proposed npm run website:build drives website/build.mjs. It wires src/site.mjs buildWebsite to the src/files.mjs source reader and staged output writer and src/render.mjs renderPage. The application owns the route and input plan. The renderer injects trusted HTML from Markdown with inline HTML disabled into templates/page.html, escaping metadata separately. Use content/index.md and content/installation.md for copy. Copy declared site assets, verified example files and the rendered guide under /docs/. Exclude the Markdown export, .nojekyll and the book-specific error page. Validate local guide links before replacing the output. Start from an empty staging directory, verify routes and local dependencies, then install dist/. Missing or modified inputs fail the command. No implicit demo refresh occurs. Serve the result from the domain root. Provide a real 404.html so that missing resources do not silently return landing HTML.

The composition scripts import the application and adapters. Application modules receive functions and depend only on pure local rules. No imports run between site code and product or graph tooling. CLI data crosses the boundary as files. The standalone HTML host and the generated browser payload run separately from the Node module graph. Site sources are plain ECMAScript modules without type compilation or alias configuration.

### Explore the dice App

Serve website/templates/dice.html at /examples/dice/ beside the checked outputs. Keep it outside the refresh destination. Its browser module calls the captured lecturer-demo entry directly and displays its own mounting code. Initialize once, hide and dispose the previous view on a switch and mount the selected ID into one host. The App owns the sample. This page needs no deck and does not emulate general deck services. Exercise all three real views, return navigation, mobile widths and source access in the existing Chromium test.

## Delivery slices and risks

First verify the export boundary with real files, then build the pages and test them with the stored pair. Review repository growth and changes to vendor files at each refresh. A stale report can be internally valid, so the maintainer runs generation successfully immediately before refresh and reviews the resulting lesson. No new freshness claim about the current product follows from a valid stored example. A previous site revision can be rebuilt without changing product data.

## Publication and reconciliation mapping

| Source or basis | Action or draft | Maintained target | Check |
| --- | --- | --- | --- |
| specs/product-website/spec.md | Integrate the new purpose and requirements separately after Apply. | openspec/specs/product-website/spec.md | Review all scenarios against the latest baseline and run strict validation. |
| Suite foundation map at 1bf0c86 and pending demo tooling | Prepare companions/implementation-map.md from the realization above using actual symbols during Apply. Publish separately. | openspec/specs/suite-foundation/architecture/implementation-map.md, Product website tooling | Check the module graph, CLI v1 mapping and rendered handbook inclusion. |
| Model and decision assessments | Reuse existing definitions and decisions. | openspec/system-architecture/glossary.md and existing ADR entries | Check Lecture wording against the pending rename and preserve external spellings. |
| LICENSES.md and licenses/review.json | Review the new dependency path and public files. Reconcile inventory coverage with review-distributed-dependencies. | scripts/license_inputs.py and associated review tests where the new inputs are otherwise missed, plus website notices | Inspect the actual relocated browser payload and match required notices to its files. |

There is no new desktop configuration, API, model or ADR to publish. Deliver the descriptive sources in the documentation plan during Apply. Reconcile dependent references and any catalog entries at integration only.

## Verification strategy

| Behavior or risk | Automated check | Scope and limitation |
| --- | --- | --- |
| Selection and failure recovery | website/tests/example.test.mjs exercises duplicate titles, suffixed directories, null generationId, mixed snapshots, incorrect hashes, traversal, symlinks, interrupted replacement and identical retries with temporary files. | Include a real local report refresh and repeat it. CI uses portable fixtures and the stored pair. |
| Static delivery | website/tests/site.test.mjs builds twice from isolated site sources, checks the file inventory, local links, anchors, 404 handling, absent private files, notice links, file sizes and missing module failure. | Run npm ci and npm run build from website/ alone. Enforce the Pages limit of 25 MiB per file. |
| Runtime and reader path | website/tests/browser.test.mjs serves dist/ over HTTP and uses the existing suite Playwright and Chromium. Navigate by keyboard at 375 and 1280 pixels, check overflow, images, the new tab, 18 Slides, Roll 100 and the next histogram. Check browser errors and failed requests. Verify the downloaded PDF digest, parse its six pages and inspect the prepared example. | Exercise the nested URL including trailing slash. The existing withDeck helper serves the deck at the root and alone cannot establish this. Use the suite Poppler tools for PDF inspection. |
| Source dependencies | Extend scripts/architecture-js.mjs with a dedicated website scan using its TypeScript resolver. Require both entry points and all application and adapter modules. Reject unresolved, outward and cross-product imports including re-exports and dynamic imports. Include passing and deliberately illegal fixtures, including an indirect filesystem import. | Exclude tests and the generated browser payload from the production source scan. Validate the latter in Chromium. |
| Production wiring | Root npm run website:check runs build, tests and boundary checks. Run it in .github/workflows/ci.yml after isolated website dependency installation and Chromium setup. Run npm run test:architecture with existing controls. | CI runs without Logseq for this job step. It neither generates a graph nor deploys. |

## arc42 views

Retain the existing system-context and deployment pages. At integration verify the implementation-map.md inclusion through the configured arc42 book. The standalone site is outside book-builder.toml.

## User documentation plan

| Audience and need | Basis | Maintained source and navigation | Checks and review |
| --- | --- | --- | --- |
| Visitors evaluating the product | demo/graph/short-tour.yaml, the generated pair and reviewed screenshot assets | Create website/content/index.md, website/assets/ and website/templates/page.html for / with accessible output links and navigation. | Review desktop and phone layouts, image legibility, focus order, terminology and whether repeated calls to action obscure the lesson. |
| Authors installing both components | user-doc/install.md, user-doc/updates.md, user-doc/releases.md and actual Setup labels | Create website/content/installation.md for /installation/. Cover Logseq 2.x DB graphs, backup before upgrades, developer mode and extracted plugin, reviewed setup, the desktop wheel with Python 3.13 and local API settings. Link the maintained guide for upgrades and troubleshooting. | Check the source-build route against actual package names and isolated setup. Verify the connection status and recovery with a disposable graph where available. Keep tokens local. Remove unverified download claims. |
| Maintainers updating the example and preparing Pages | demo/README.md, LICENSES.md and Cloudflare [build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/), [build image](https://developers.cloudflare.com/pages/configuration/build-image/) and [limits](https://developers.cloudflare.com/pages/platform/limits/) | Link README.md, Demo graph, to a new website/README.md. Document install, generation, refresh, review, local HTTP preview, recovery and Pages Git settings. Use the repository root, Node.js 24.15.0 and the combined build documented in website/README.md. | Rehearse locally from clean site inputs. Review full navigation and avoid copying the native build guide. Keep account setup and deployment separate. |
| Authors and component developers | Publishing’s App Component browser interface, the built-in manifest and the interactive-app-components baseline | Lead user-doc/app-components.md with the general workflow. Link the standalone example from the home page, demo/lessons.md and the short tour. Update demo/graph/short-tour.yaml and tour/10-interactive.yaml, then refresh both website outputs. | Check the actual site route, sample continuity, exact IDs, guide anchors, both generated tours and printed fallback. Document the route and preview in website/README.md. |

Treat broken destinations, missing assets and authoring placeholders as failures. Review overlapping instructions and small-screen usability in whole pages and record dispositions. Keep the configured user guide intact. Record actual automated results, inspection and unavailable procedures separately in verification.md.
