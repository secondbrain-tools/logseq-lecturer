# Verification of Marketplace installation guidance

## Current conclusion

The website and guide present the Marketplace path first. Installation, graph preparation and desktop connection worked on Linux x86-64 with Logseq 2.0.2 and Lecturer 0.10.0. Inline controls were unavailable in the Marketplace installation. The guide now explains how to open the inspector. Book and installation checks passed. The 2026-12-31 rerun of the full website checks passed, including the speaker preview. The full regression run had two failures. The PDF test passed with the system Poppler. A pre-existing desktop problem list test remains red. Integration and deployment remain separate.

## Checked basis

On 2026-12-30 the working tree at `85475d5` was checked with the [website delta](specs/product-website/spec.md), the [documentation map](design.md#user-documentation-plan) and the existing Authoring model. The site uses Node.js 24.15.0. The installed and source procedures used separate disposable homes, native DB graphs and loopback credentials.

## Installation procedures

### Marketplace search recovery

The cache guidance was checked at `eb944ee` on 2026-12-30. An isolated Logseq 2.0.2 profile received a simulated stale catalog with only Lecturer removed from the first `plugins.json` response. Search found no result. Selecting All and Refresh lists left the request count at one and Lecturer absent. After quitting and reopening Logseq, the second request received the unmodified catalog and the same search found one result. This demonstrates one cause of missing results. It does not establish what happened in a particular user's profile. Both installation pages explain the retry before manual installation. The source and rendered book checks and strict change validation passed. Two runs of `npm run website:check` passed the cache assertions at 375 and 1280 pixels before timing out on the unrelated upcoming slide in speaker view. The standalone checks passed. The application suite results below are from the original Apply run.

### Installation and connection

The temporary probes used the repository's `apps/lecturer-plugin/tests/e2e/runtime.mjs` and `host.mjs` with the pinned host. They checked profile isolation and loaded build identity. No personal graph, credentials or application settings were used.

- **Marketplace.** With no plugin preloaded, the probe opened Plugins, searched for Lecturer in Marketplace, selected Install and inspected Installed. The entry showed Logseq Lecturer contributors, ID `logseq-lecturer` and version v0.10.0. Its JavaScript matched the plugin ZIP from [the published release](https://github.com/secondbrain-tools/logseq-lecturer/releases/tag/v0.10.0). Both the ZIP and downloaded AppImage matched GitHub's published SHA-256 digests.
- **Setup and recovery.** The toolbar opened Setup on the Practice DB graph. The probe selected Review and install and Install now. A 220-second test timeout interrupted the first installation. Reopening the graph showed Installation stopped. Review changes and confirmation completed the installation and Setup reported Up to date. A second, uninterrupted run on a fresh Practice clean graph completed the whole installation and the desktop app connected to Practice clean. The guide now warns that setup can take several minutes.
- **After restart.** Setup retained Up to date and reported Inline controls unavailable. A tagged test Block had no inline controls. Right-clicking its bullet and choosing Lecturer: type and properties opened Selected node with the expected text. The guide links to the existing inspector instructions. This check covered opening the inspector. Inline editing remains a product limitation on this tested installation.
- **Updates.** Check update queried the current release and found no newer version. Only v0.10.0 was available through the public releases API. Upgrading between distinct versions remains untested. Folder replacement was reviewed for unpacked plugins only.
- **Manual and source alternatives.** The harness loaded each extracted plugin as an unpacked plugin in its own profile. The published plugin and source build identified themselves as `e028c4a841be5825` and `0de4f87646bd1e98` respectively. Both completed the Setup review and installation in fresh Practice graphs. The file chooser and Developer mode steps were checked against existing guidance and the screenshot only.
- **Connection.** In all three profiles the harness configured the HTTP API with an ephemeral token and supplied the matching settings to the desktop app. The probes started the real Tk application with the extracted AppImage's interpreter for the release paths and the installed wheel for the source path. Refresh reported a connected session and Graph: Practice. The tests did not mount the AppImage or enter the token manually.

## Automated checks and review

| Check | Result and scope |
| --- | --- |
| `npm run website:check` | All four tests and the architecture controls passed at `85475d5` and again on 2026-12-31 with the cache guidance at `eb944ee`. The new browser assertions failed on the original ZIP-first page. Chromium followed the keyboard paths at 375 and 1280 pixels, checked both installation routes and update guidance, and exercised layouts from 320 to 1440 pixels. The standalone build rewrote guide links to GitHub. |
| `npm run check` | Dependency, contract and source checks passed. The graphs covered 167 Python modules with 39 existing legacy edges, 81 plugin modules and six website modules. Website import, re-export and dynamic-import negative controls passed. |
| `./scripts/book.sh build` and `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py` | Both configured books built. The source-only check in the suite and the full rendered link and anchor check passed. The Mermaid preprocessor reported its mdBook 0.5.0 build against 0.5.4. No affected page changes a diagram. |
| `npm run setup`, `npm run build` and the guide's uv commands | A disposable source copy with the edited plugin README built the wheel and ZIP. The packaged README and package metadata matched the inputs byte for byte. The installed command reported Logseq Lecturer 0.10.0. |
| `npm run changeset` and `npm run release:status` | Changesets initially included the documentation patch alongside the existing minor change. On 2026-12-31 the preview at `eb944ee` listed only the documentation patch for 0.11.1. The preview changed no versions. |
| `npx --no-install openspec validate --all --strict` | All 30 items passed. |

The full `npm test` run passed 673 plugin and 73 demo tests. Desktop pytest reported 1,520 passed and two failed. Both failures also occurred in the separate copy with unchanged desktop sources.

- `tests/native/test_problem_list.py:84` calls `PresentationApp.generate()` without the required `on_main` argument. Running `python -m pytest -q tests/native/test_problem_list.py` in the disposable checkout reproduced the TypeError. Both the test and `app/gui.py` matched the checkout byte for byte. The unrelated desktop code and test remain unchanged.
- The bundled `pdftoppm` required GLIBC 2.38. With the system `/usr/bin/pdftoppm` first on PATH, `python -m pytest -q tests/native/test_typesetting.py::test_a_formula_in_the_pdf_has_the_size_of_its_text` passed. The wrapper stopped at pytest. Running `python3 -m unittest discover -s scripts/tests` separately passed all 109 tests.

A separate preview capture run reached the installation assertions but timed out later on the unrelated speaker preview. The full website wrapper passed before and after that run. No speaker behavior or timeout was changed.

## Semantic and documentation review

The Marketplace supplies the plugin. Install schema still requires a separate review and explicit confirmation. Setup status is local to the graph and device. The desktop connection is checked separately. No runtime, adapter, API or configuration changes were needed. The rendered deployment overview distinguishes the delivery paths while retaining the existing release model. The unchanged glossary groups and terms were checked for ordering and unique entries within each group. The book checks resolved the links to the model.

The website now gives a short route and the guide keeps the commands and screenshots. The additional guide text distinguishes installation methods and recovery. Repeated backup and token warnings stay with their respective actions. The manual loading screenshot appears only with the unpacked procedure. Existing setup, launch and connection anchors remain available to other chapters. The mobile and desktop previews showed readable headings and separate alternatives. Public guide, install, update and release URLs resolved over HTTP. Source examples inside Markdown fences were excluded from navigation review.

## Apply boundary and integration

The checkout began with only this untracked proposal. The [initial snapshot](evidence/protected-before.sha256) covers the catalog, all baseline specs, contracts and the handbook except the mapped descriptive deployment page. Regenerating the same sorted SHA-256 inventory after verification matched all 84 paths and hashes. Git status showed only the proposed change, mapped edits and release note. The [handoff](integration.json) keeps baseline integration, companion review and reconciliation pending. No baseline sync, acceptance, archive, publication or deployment was performed.
