# Website verification

## Current conclusion

The new specification and map cover refreshExample, exampleFiles and buildWebsite. Verified the CLI report spelling, matched outputs, standalone component mount, guide routes, notices, reviewed browser assets and local installation guidance. The site uses the verified example without the desktop session. Release approval and Cloudflare deployment remain separate.

The maintainer authorized local integration and archival on 2026-12-21. The accepted scope is the reviewed local change. No release, external deployment or platform qualification is implied.

## Integration checks on 2026-12-21

Checked the merged requirements and scenario inventory against the change, then reviewed the affected references, symbols, catalog and handbook navigation. The repository checks passed with npm run check and npm run test:architecture, including 103 script tests. Both configured books built and both docs-check.py modes passed. Strict OpenSpec validation passed for 39 items before the moves. The closure receipt records the final targets. The isolated Logseq 2.0.2 demo runner passed all three selected tests for strict generation, slide fitting and the interactive short tour. All four website tests passed with the dependency controls.

The plugin and demo suites passed 636 and 73 tests respectively. On the host display, test_closing_remembers_the_window_geometry received 780 by 764 instead of the requested 1000 by 820. It passed unchanged in a separate 1440 by 1100 Xephyr display.
The full npm test command stopped at this one display-dependent failure after 1,355 passing app tests and 145 passing subtests. The remaining script suite ran separately under npm run test:architecture and passed. No test or product code was changed to obtain these results.

## Historical Apply record

### Apply conclusion

The standalone host and the revised guide use the existing App Component interface. The landing page groups Layout and Tone with writing and treats interactive development as optional. The guide keeps the exact selection, fallback and navigation steps together, with the custom App and dice reference in separate sections. Existing chapter anchors remain available.

The home page links to Logseq and shows an expandable Slide ribbon in front of the linked dice slide and handout.

## Home page checks on 2026-12-21

- The fresh graph installation stopped during setup. The capture used the current plugin in Logseq 2.0.2 with an isolated copy of the existing Lecturer Demo graph. The reviewed window shows the Slide controls, toolbar and dice lesson without personal data.
- `npm run website:check` passed all four tests and the dependency controls. Chromium checked the Logseq destination without visiting the external site, decoded the images and verified Enter, Escape and focus return at seven widths from 320 to 1440 pixels. Desktop and phone review confirmed both background images remain visible after adjusting the overlap around the handout title. The book build retained the mdbook-mermaid version warning.
- Strict validation of add-product-website passed. Protected paths and hashes matched evidence/protected-before-home.sha256. The checkout already contained unrelated work. Deployment remains separate.

## Component example checks on 2026-12-18

- The checkout started clean at e1b05cc. The follow-up snapshot is evidence/protected-before-component-example.sha256. The earlier snapshot predates independent baseline work.
- npm run check and npx --no-install openspec validate --all --strict passed. ./scripts/book.sh build and the configured docs-check.py with and without --source-only passed. The book builder warned about the mdbook-mermaid build version. Source checks cover local links, not external availability.
- npm test passed 636 plugin and 72 Demo graph tests. The Python run passed 1,351 tests and failed one formula image check because the bundled pdftoppm requires GLIBC 2.38. With /usr/bin first for Poppler, the failed test and all 18 tests in tests/native/test_app_components.py passed, including the new guide example. Pytest warned about cleanup of old temporary directories. npm run test:architecture passed the dependency controls and all 91 script tests.
- A separate isolated export used the two quick-check listings from user-doc/app-components.md with the native App Component fixture. In Chromium, clicking the question revealed 42, a second placement still displayed the question and returning kept the answer. System pdftotext found “6 × 7 = 42” in the compiled handout. This exercised catalog discovery, export and browser interaction. It did not automate manual entry of a custom catalog through desktop Settings.
- Chromium inspection covered the landing page, the phone header and the actual controls and histogram. A width sweep of all three views between 320 and 1440 pixels found no horizontal overflow. A hover underline could resemble a second active selection, so only the selected view now has an underline.
- npm run demo:generate checked and generated four Lectures in isolated Logseq. After interrupted runs, one incremental export reused an older PDF snapshot. website:update-demo rejected it as intended. A clean generation succeeded after a local API disconnect and retry. Two runs of npm run website:update-demo produced the same inventory (SHA-256 7db6d4ddc1103da5359cb1f36d2460d12aa07af48967e374868b0e946b6df32b). Only the PDF and Presentation HTML digests changed. The PDF is marked binary in .gitattributes so Git preserves it and avoids treating its compressed data as text.
- The demo/tools/deck.mjs helpers visited all 124 Slides in the reference tour and all 18 in the final short tour in Chromium. Only the intentional content fitting example in the long tour scaled down. The final Slide names the standalone App alongside citation 3. Its destination is visible in the sources on Slide 17. System pdftotext confirmed the changed explanation in the six-page PDF. The full demo:check graph mutation suite was not run.
- npm run website:check passed all four tests and the dependency controls. Chromium exercised the single header row at 320, 375, 571, 768, 1024, 1280 and 1440 pixels. The standalone page loaded without a deck and preserved 100 rolls through Histogram, Summary and Controls. Checks cover its library introduction, heading, HTML before mounting, running JavaScript, local guide link, new slide text and citation destination. The Node-only build links to the guide source. The local site was verified over HTTP. The public route depends on a separate deployment.
- git diff --check passed. The protected path list and hashes match evidence/protected-before-component-example.sha256. Integration, acceptance and deployment remain separate.

The introduction explains how authors can develop web components to help students explore a concept on a slide. The workflow illustrates this with the relative likelihood of rolling seven and twelve. After npm --prefix website run build -- --with-guide, npm --prefix website test passed all four tests. Chromium previews at 375 and 1280 pixels showed the introduction and both actions without clipping.

## Earlier guide integration checks

On 2026-12-18, npm run website:check passed all four tests and the JavaScript dependency checks on Linux with Node.js 24.15.0. Chromium opened /docs/ by keyboard and checked the guide heading, footer link, installation links and HTTP responses for updates and releases. Layout checks covered 375, 768, 1024, 1280 and 1440 pixels. The isolated Node build retained its GitHub fallback. The book builder reported a Mermaid version warning and used cached tools. Cloudflare deployment and a cold tool download remain untested.

## Earlier verification

The local static build, refresh and browser checks passed on 2026-12-17 with Node.js 24.15.0 on Linux. The working tree began at 1bf0c86 with pending product, demo and licensing changes. The example uses the new short-tour export. The website, plugin and desktop app share the stacked slides and outline from variant C. The website preview shows the actual Logseq window.

### Integration status at Apply

The new requirement, implementation map and reconciliation remain pending in integration.json. No publication, archive, release or Cloudflare deployment took place. The website files are local working tree changes. Concurrent staging and licensing edits in the checkout were left intact.

## Evidence

- npm run demo:generate ran the isolated Logseq Setup, graph read-back, strict checking and generation of four Lectures. There were 46 informational document adaptations across the group. The short tour resolved to logseq-lecturer-in-18-slides_3 with fresh targets from one Snapshot. Running npm run website:update-demo twice on this report gave identical inventories, SHA-256 fc6ded526c0c4e6dbc74098c9ff43cf8d1b5a1cb7bf0b6ee5799e9140e025517.
- npm run website:check passed four tests. The standalone build ran twice with only the site package and its dependencies in a temporary directory. Changed and missing module cases failed as expected. The updater exercised mixed snapshots, unsafe links, traversal, digest failure and swap recovery. The static tree had 106 files. Its largest asset was 940009 bytes.
- Playwright Chromium served the actual site over local HTTP, exercised keyboard navigation and checked layout at 375, 768, 1024, 1280 and 1440 pixels. The linked presentation opened in a separate tab with 18 Slides and code highlighting. After Roll 100 the histogram showed 100 samples. Chromium reported no failed runtime requests or page errors. The downloaded six-page PDF contained the prepared sample of 300 rolls and matched the generated document, SHA-256 915cb159123d908c6afd3aa74a0f0089858d90ec0b0ece2cba87513edbe4348c. The system pdftotext extracted all pages. Local HTTP requests to the landing page, installation, presentation and handout returned 200.
- Reviewed the full landing and installation pages at desktop and mobile widths, including real outline, chart and handout images. The instructions separate initial setup from the existing upgrade procedure. Reviewed the local app and plugin instructions, existing screenshots and guide links. The illustrated hero is a preview composition. Each workflow image opens an enlarged preview.
- npm run setup and npm run build succeeded in an isolated source copy. Inspected the plugin ZIP layout and installed a local 0.10.0 wheel with uv into a temporary Python 3.13 environment. The installed logseq-lecturer --help ran. The native demo exercised plugin setup and a local API connection. The full manual desktop first-run procedure, public clone, external links, other browsers and deployment remain unverified. Suite npm setup reported two critical dependency findings outside the site package. No product dependency was changed here.
- npm ci --prefix website --ignore-scripts installed the independent dependencies. npm audit --prefix website found no known vulnerabilities after updating markdown-it to 14.3.4. The seven build packages retain their upstream integrity and license metadata in the site lockfile. Inspected their license files and checked that dependencies stay out of dist. The site test covers the dependency list and original notice copies separately from the product collector. python3 scripts/license_inputs.py checked 57 records at the time of review. Maintainer review of the final public distribution remains separate.
- npm run test:architecture passed the module checks and 91 script tests. The website graph covered both entry points and four source modules. The negative controls reject forbidden imports, re-exports, dynamic imports, unresolved paths and cross-tool imports. Suite CI includes the separate install and website checks. Hosted CI was not run.
- ./scripts/book.sh build and both forms of the configured docs-check.py (source-only and rendered) passed. mdbook-mermaid warned about its build version. Verified the handbook still includes the existing implementation map. The draft addition is pending separate publication.
- Compared SHA-256 inventories of openspec/specs, openspec/catalog.json and openspec/system-architecture including path sets with evidence/protected-snapshot-before.sha256. They matched.

## Shared icon and Logseq screenshot

- The maintainer selected variant C and requested it for both products. The existing suite-distribution logo and tray requirements still apply. The additional website copy was detected as stale by python3 scripts/brand_assets.py check before regeneration. The check and all six tests in scripts.tests.test_brand_assets passed after regeneration with Chromium. The plugin build and the isolated real Logseq toolbar-logo.spec.mjs passed, including the accessible label and inherited toolbar color.
- All 38 native tray icon and window tests passed after updating the expected ARGB pixel for the new teal. Pytest reported cleanup warnings for other temporary test directories. An isolated rebuild of the ZIP, wheel and AppImage passed. Compared the packaged SVG copies, plugin bundle, wheel assets and tray source with the working files. Verified the AppImage icon and .DirIcon link with unsquashfs. No installed copy or release was replaced.
- Captured the uncut dice-outline scene with the updated plugin in a separate copy of the isolated demo profile. Reviewed the Logseq sidebar, toolbar, chapter and slide. The four website checks passed again, including opening the enlarged screenshot and closing it with Escape at five widths.
- During the follow-up, concurrent changes appeared in the protected suite-distribution and suite-release-ci specs and the suite foundation map. Those edits were left untouched. A repeat inventory after their appearance matched. Reconcile against the latest versions during integration.

## Findings resolved during implementation

The initial browser test detected requests to the desktop Preview session endpoint. The updater now strips its identity attribute and script from verified HTML for static delivery. The older local PDF had five pages. Fresh generation produced the six pages checked by the browser test. The sandbox blocked local ports and tool downloads, so the affected checks were repeated with permission. The system Poppler tools were used because the alternate pdfinfo binary required a newer glibc.
