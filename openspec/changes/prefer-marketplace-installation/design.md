# Design for Marketplace installation guidance

## Approach and decisions

Keep the existing Installation links on the home page and in the header. Use the [proposed opening](proposal.md#proposed-opening-for-the-installation-page) after the graph prerequisite and upgrade warning. Explain the local API and success check on the page itself. End with two clearly titled alternatives. Leave the commands, screenshots and troubleshooting in the user guide.

For the Marketplace route, link to the [release list](https://github.com/secondbrain-tools/logseq-lecturer/releases). The latest release can differ from the installed plugin. If versions differ, look for the matching release before changing the graph. If no match exists, pause setup. A new user can instead choose a complete published pair or build both components together. Avoid loading a second copy over an installed plugin. Do not prescribe switching installation methods on an existing graph.

## Hexagonal realization

Reuse [Product website tooling](../../specs/suite-foundation/architecture/implementation-map.md#product-website-tooling) for Find the installation path. The root `npm run website:build` renders the user book and invokes `website/build.mjs` with `--with-guide`. It binds `readGuide`, `readInside`, `digest` and `replaceTree` from `website/src/files.mjs` and `renderPage` from `website/src/render.mjs` to `buildWebsite` in `website/src/site.mjs`. Invalid internal links fail before the site tree is replaced.

Use chapter URLs such as `/docs/install.html` in website Markdown. The standalone build rewrites chapter links to repository Markdown and does not rewrite fragment links. Use section anchors within the book. Keep external links ordinary reader actions. No Marketplace lookup, new adapter, generated import, model or configuration is needed.

## Publication and reconciliation mapping

| Basis | Action and target | Check |
| --- | --- | --- |
| [Website delta](specs/product-website/spec.md) | During authorized integration, merge only Find the installation path in `openspec/specs/product-website/spec.md`. | Compare all scenarios, the existing Purpose, adjacent requirements and `openspec/catalog.json` references against the current baseline. |
| [Deployment](../../system-architecture/deployment.md) and [ADR assessment](architectural-decisions.md) | During Apply, revise the opening paragraph in `openspec/system-architecture/deployment.md` to distinguish Marketplace delivery, manual ZIP loading and separate desktop installation. | Check rendered deployment text against the release sections and implementation map. Keep qualification and publication distinct. |
| [Language assessment](domain-model-changes.md) | Reuse the current glossary, implementation map and owned model, API and configuration definitions. | Check references and meaning during reconciliation. No protected companion is proposed. |

## User documentation plan

All edits below are descriptive Apply work. Keep the existing English books and navigation in `book-builder.toml`, `book.user-doc.toml` and `book.arc42.toml`. Check generated output in `build/books/user-doc`, `build/books/arc42` and `website/dist` without editing it.

| Reader and need | Inspected source and proposed action | Checks and review signals |
| --- | --- | --- |
| Visitors choosing an installation method | Reorder `website/content/installation.md` at `/installation/`. Replace the four numbered source steps with the short main route, including the HTTP API, private token and Refresh. Link manual and source alternatives to Install and connect. Keep the upgrade, release and guide links. | Reach installation from the header and home page. Check both site builds and ensure the main path ends before optional work. |
| Authors arriving from GitHub | Shorten Install Lecturer in `README.md` to Marketplace search, separate matching app and the guide link. | Verify local links, DB prerequisite and version wording. Avoid another copy of the procedure. |
| First-time users of Logseq 2.x | In `user-doc/install.md`, put the practice DB graph and backup advice before installation. Give Marketplace users the enabled check and toolbar image, then shared Prepare the graph, Start the desktop app and server and connection sections. Move Build both parts on Linux, Load the plugin in Logseq, `images/load-plugin.png` and wheel commands to clearly marked alternatives with links back to shared steps. | Preserve existing heading anchors including `#start-the-desktop-app` and `#connect-the-desktop-app`. Check links from `user-doc/{SUMMARY,README,command-line,first-lecture,troubleshooting,releases}.md`. Inspect captions, token warning, backup before Install now and the Up to date check. |
| Authors updating an existing graph | In the opening steps of `user-doc/updates.md`, keep backup first. Separate updating through Logseq from replacing an unpacked folder. Rejoin at version matching, graph review, schema reload and checking familiar outputs. | Follow the website upgrade link and review both branches against Read the Setup status and maintenance guidance. |
| Readers of the shipped plugin instructions and contributors | Revise Install or update in `apps/lecturer-plugin/README.md` and point the old suite documentation link under Development to the public guide. In `DEVELOPMENT.md` retain loading the checkout and refer release users to the guide. | Check that the packaged README works outside the repository, retains the source archive notice and clearly scopes folder replacement. |

In the mapped website and guide sections, include a conditional note about **Inline controls unavailable** and link to the existing inspector instructions in `user-doc/ribbons.md`, Save your edits. The [procedure review](verification.md#installation-procedures) explains when this occurred. Check the link in both site builds and the block context menu in Logseq. Record the user-facing guidance change in `.changeset/smooth-candles-add.md` and check its inclusion with `npm run release:status`.

Review the entire paths for duplicate instructions, warnings separated from actions, hidden prerequisites and misleading step numbering. Consolidate duplicate procedures in the guide. Retain short orientation at each entry point. Record reasons for any remaining overlap.

## Verification strategy

| Check | Method and limit |
| --- | --- |
| Site navigation and alternatives | Extend `website/tests/browser.test.mjs` under `npm run website:check`. At 375 and 1280 pixels use the keyboard to reach Installation and the rendered guide. Assert section order, enabled check, version-specific guidance, releases URL, API result, alternatives and both update branches. Scope exclusions for unpacking and build commands to the main path. Confirm the old ZIP-first content fails. |
| Standalone site and dependency direction | Extend `website/tests/site.test.mjs` to check rewritten install and upgrade destinations. Retain broken-input tests. The same wrapper runs `scripts/architecture-js.mjs` over production modules with forbidden file imports, re-exports and dynamic imports. No new application logic needs isolation tests. |
| Book sources and output | Run `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only`, `./scripts/book.sh build` and the same checker without `--source-only`. Inspect rendered navigation, screenshots and links separately. Verify external destinations manually without adding network-dependent CI checks. |
| Actual instructions | In a disposable Linux profile and practice DB graph, check the listing, exact UI labels, installed version, matching AppImage, Setup review, confirmation, API connection and graph name. Use a disposable token. Test the manual pair and source procedure separately in isolation. Verify update instructions on a disposable earlier installation when available. Record unavailable steps as pending and avoid claiming unobserved UI details. |
| Package and regression | In a disposable checkout of the proposed edits, run `npm run build` and compare the ZIP README and plugin identity to their sources. Run `npm run check`, `npm test` and `npx --no-install openspec validate --all --strict`. These checks do not qualify a release or prove Marketplace installation. |

## Delivery slices and risks

First verify the supported steps and cover the public route in tests. Then align the detailed guide, update path and shorter entry points. Keep the site static. If availability changes, revise the guidance and retest the alternatives without changing the product or publishing a candidate.
