# Tasks: refresh-suite-default-slides

Apply follows `design.md`. Write each browser test first and see it fail against the present template. Record results in `verification.md`. Two other changes are being applied in the same checkout: read the current state of a shared file before every edit and keep their work.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.
- [x] 1.2 Add a fixture script that renders a deck for the scenarios from `template-modules` with the real renderer, and an empty browser test file for it in `tests/e2e/production-specs/`; run the present template tests and record their state.

## 2. Frame and footer

- [x] 2.1 Paint the frame in the Slide's background; tests for the three scenarios of "Paint the presentation frame in the Slide's background".
- [x] 2.2 Scale and align the footer and the slide number through `layout.js`; tests for the two scenarios of "Scale the footer with the Slide", and one test that the footer stays hidden on a Title Slide, a bare Slide and a Slide with a hidden footer.

## 3. Standard Slide

- [x] 3.1 Set the Slide's padding, the default Theme spacing, and the distances of paragraphs and children relative to the text size; tests for the three scenarios of "Space the content of a Slide relative to its text size".
- [x] 3.2 Set the sizes, weights and capitalization of Slide title, chapter heading, figure caption and block titles; tests for the three scenarios of "Show a clear order of text sizes on a standard Slide".
- [x] 3.3 Draw Card, Callout, Statement and Hero and the tone labels as designed; derive the surface colour from the accent; set the accent of the Theme `default` to `#1b5f7a`; tests for the three scenarios of "Draw semantic surfaces and tone labels consistently".

## 4. Chapter-start slide and Title Slide

- [x] 4.1 Arrange the generated chapter-start slide for stacked and side-by-side lists; tests for the two scenarios of "Open a Chapter with its title as the headline" and for a roadmap of thirty Chapters.
- [x] 4.2 Set the sizes, weights and capitalization of the Title Slide styles Plain and Banner; tests for the two scenarios of "Order the texts of a Title Slide by importance" and for the contrast on the banner.

## 5. Bundled catalog and receipt

- [x] 5.1 Update the digests in `builtin-public-inventory.json`, derive `app/builtin_artifacts/`, and seal a new Suite Default receipt; `scripts/builtin_inventory.py` and `test_neutral_theme.py` pass.

## 6. Documentation and Demo graph

- [x] 6.1 Update the template's README and the four sections of `user-doc/themes.md` named in the design; read the page as a whole.
- [x] 6.2 Change the two Demo profiles and the title Slide's backdrop as designed; generate the Demo graph and read every Slide of the tour; turn a finding into a test where a ratio or a position can express it.
- [x] 6.3 Retake the three screenshots of the Presentation and `plugin-ribbon-profile-theme.png`; look at each changed picture; correct `user-doc/demo.md` and `demo/README.md` where they describe the profile.
- [x] 6.4 Add the two entries to `todo.md` (code without syntax colours; the settings left out of this change).

## 7. Checks

- [x] 7.1 Run `npm test`, the production browser suite, `npm run demo:check`, `npm run check`, `npm run test:architecture`, `npm run migration:check`, the documentation checks and `openspec validate --all --strict`; compare the protected snapshot; record the conclusion in `verification.md` and prepare `integration.json` with pending states.

## Integration handoff

Separately authorized, after Apply:
- Merge the seven added requirements into `openspec/specs/neutral-default-theme/spec.md`.
- No reconciliation: the implementation map names no test file, so the new browser test needs no entry (`integration.json`).

No model, glossary, ADR or contract companion is pending. The user checks the local Themes outside this repository against a generated Presentation before the change is closed (proposal, "Decisions and risks").
