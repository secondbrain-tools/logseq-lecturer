# Tasks for the product website

## 1. Refresh the example

- [x] 1.1 Preserve existing dirty work and snapshot all protected paths before edits or generation. Confirm the selected CLI report and short-tour inputs against the design and review the planned dependency inputs under LICENSES.md.
- [x] 1.2 Start with the selection and failure recovery tests in the design. Implement Suite foundation’s refreshExample and its filesystem bindings so the root update command produces one verified pair and retains the previous pair on errors.
- [x] 1.3 Run the local generation and refresh procedure twice on identical export inputs. Review the browser files, printable example, screenshots, provenance and notices. Include the reviewed example and inventory in the site sources and verify the relocated copy.

## 2. Build the product website

- [x] 2.1 Write the static delivery tests and implement buildWebsite, the isolated package, renderer, template, assets and root command. Verify a clean build using only website dependencies.
- [x] 2.2 Deliver the English landing page and installation path from the documentation plan. Test the actual browser and PDF journey at the public paths and inspect both viewport layouts. Resolve whole-page navigation, accessibility and content findings.
- [x] 2.3 Extend the suite module checks to both entry points with the design’s negative controls. Wire website:check into Suite CI and run the production wiring checks without a graphical demo build.

## 3. Documentation and evidence

- [x] 3.1 Deliver the README link and website operating guide. Rehearse the mapped procedures locally, verify installation guidance and record exceptions or untested steps. Prepare and check the change-local implementation map against the actual code and the handbook inclusion.
- [x] 3.2 Compare protected paths including additions and deletions. Record actual revisions, commands, results, review findings and limitations in verification.md. Prepare integration.json with pending integration states and the design mappings.

- [x] 3.3 Apply the selected shared icon through the suite distribution tooling and verify the native toolbar, tray and packaged assets. Show the complete Logseq window in the first workflow screenshot and verify expandable previews.

## 4. Explain and demonstrate App Components

- [x] 4.1 Generalize the author workflow and update the website, guide and both tours. Refresh the verified example.
- [x] 4.2 Serve the standalone host and check its actual module, shared samples, source and single-row phone navigation. Review the rendered pages and record results and protected path comparison.

## 5. Show the editor on the home page

- [x] 5.1 Link to Logseq and show the Slide ribbon in the foreground of the home page. Verify the layered preview and keyboard controls.

## Integration handoff

Under separate authorization reconcile the current baseline, integrate the product-website requirements and purpose, explicitly publish the implementation map companion and reconcile supporting sections and dependent references, language mappings, CLI and settings references and any applicable catalog. Use design.md, domain-model-changes.md and architectural-decisions.md for scope. Verify handbook source, links and configured book rendering after publication. Outstanding required publication or acceptance blocks closure. Follow the installed archive guidance and run closure.py before the archive move. Cloudflare deployment and release publication remain separate.
