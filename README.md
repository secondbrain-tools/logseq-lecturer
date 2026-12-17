# Logseq Lecturer

The **Logseq Lecturer** combines **Lecturer**, the Logseq authoring plugin, with **Logseq Lecturer**, the desktop app for immutable HTML presentations and Typst PDFs. Product version: **0.9.0**. The user accepted the delivered implementation and repaired desktop startup on 2026-11-19. Final release promotion still requires current exact-byte platform/native evidence, including mounted AppImage checks on FUSE-capable hosts.

## Development

Requires Node.js 24.15.0, npm, uv and Python 3.13 (managed by uv).

```sh
npm run setup
npm run dev:plugin
npm run dev:publisher
npm run check
npm run migration:check
npm test
npm run build
npm run build:appimage
```

Load apps/lecturer-plugin as an unpacked Logseq plugin after building. Release users load the extracted plugin ZIP. Enable the Logseq HTTP API and configure its token in the Lecturer app. Runtime identity, typed fields and existing user configuration remain stable.

### Demo graph

See [the product website guide](website/README.md) to preview the site or refresh its dice presentation and printable handout.

`demo/graph/` holds the source of a Logseq graph whose Lectures explain Logseq Lecturer and use nearly every setting. The commands build it in a Logseq of their own, separate from your graphs; they need a graphical session.

```sh
npm run demo:generate      # build the graph and generate its Lectures into output/demo/
npm run demo:open          # look at the graph in Logseq
npm run demo:screenshots   # take the pictures of the plugin and the app again
npm run demo:check         # native checks of the build, the generation and the demonstration App
```

Read [the Demo graph page of the user guide](user-doc/demo.md) and [demo/README.md](demo/README.md).

### Review Slide reference impact

Changes to Lecture Outputs, Visibility, Slide eligibility, Chapter-start mode, or Contents placement and suppression require a **Slide reference impact** section in the change's `impact.md`. The pull-request check uses the [reviewed path registry](scripts/slide-reference-impact-paths.json) and checks that every affected path has an assessment.

Use one bullet per touched path or registered pattern. A `changed` disposition links the applicable shared scenario by ID using `slide-reference-vectors.json#scenario-id`, plus implementation and test evidence. A `no-impact` disposition gives the reason the presentation projection stays the same. [OpenSpec review requirement](openspec/specs/suite-foundation/spec.md#requirement-review-slide-references-when-presentation-visibility-changes)

An active change can use the following entries in `impact.md`.

```markdown
## Slide reference impact

- `apps/lecturer-app/app/authoring/planner.py` changed — [Ancestor exclusion](../../../contracts/slide-reference-vectors.json#hidden-ancestor), [implementation](../../../apps/lecturer-app/app/authoring/planner.py), and [test](../../../apps/lecturer-app/tests/native/test_slide_reference.py).
- `apps/lecturer-app/app/authoring/resolver.py` no-impact — The change applies to the PDF only and preserves presentation eligibility.
```

Run the same diff check locally with committed base and head revisions. `npm test` runs the [Authoring vectors](apps/lecturer-plugin/tests/slide-reference.test.js) and [Publishing vectors](apps/lecturer-app/tests/native/test_slide_reference.py).

```sh
python3 scripts/check-slide-reference-impact.py --base origin/main --head HEAD
npm test
```

## Review third-party code and assets

Follow the [dependency review](LICENSES.md#review-a-dependency-change) whenever libraries, fonts, scripts, icons or other third-party inputs change. Run the package inspection after both builds.

## Release candidates

After building all four packages, inspect the license preview and obtain maintainer review before running npm run release:candidate. The release workflow builds once and qualifies downloaded bytes; it never creates or publishes a GitHub Release. See [the release procedure](user-doc/releases.md). Local installed/native receipts cover the actual built files; missing mounted evidence blocks release:assemble and release:check.

## Documentation

[Suite Default template](template-modules/templates/suite-default/) provides the Reveal and Typst structure. [Default theme](template-modules/themes/default/) provides the shared neutral appearance. The repository-root [template-modules catalog](template-modules/) contains the approved source files for the built-in catalog, including plugins and runtimes. The app-local catalog contains the remaining development artifacts.

Read [the user guide](user-doc/README.md), [architecture](openspec/system-architecture/README.md), [migration provenance](docs/migration/import-manifest.json), [verification](docs/migration/verification.md), and [licenses](LICENSES.md). Build books with sh scripts/book.sh build.

The foundation uses two business ownership scopes and explicit legacy dependency exceptions. Full hexagonal conformance is not claimed. Historical source/feature receipts retain their original meaning; new package/native results do not silently rewrite them. Local integration closure is enforced by npm run openspec:close -- CHANGE before the already-synced archive move.
