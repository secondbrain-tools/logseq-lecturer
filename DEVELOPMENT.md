# Development

Requires Node.js 24.15.0, npm, uv and Python 3.13 (managed by uv).

```sh
npm run setup
npm run dev:plugin
npm run dev:app
npm run check
npm test
npm run build
npm run build:appimage
```

On Linux x86-64, `npm run dev:app` prepares the same QuickJS-NG executable as the AppImage. Pele 1.6.0 ships with the app and runs under QuickJS-NG for both Mermaid and Bermaid. The first launch needs network access and GNU binutils. The launcher caches the runtime under `.cache/` for offline use. Restart the command after pulling converter changes. There is no need to change `PATH` for the launcher.

On Linux x86-64, `npm test` downloads the pinned QuickJS-NG executable once into the development toolchain cache and reuses it for the Mermaid publication tests. For direct Python runs, including direct pytest runs, put [QuickJS-NG 0.19.0 on `PATH` as `qjs`](user-doc/supported-content.md#mermaid-and-bermaid). To export Draw.io diagrams, [configure a separate Draw.io Desktop installation](user-doc/troubleshooting.md#set-up-drawio-ffmpeg-and-chromium), including when using the launcher. Use `npm run dev:app -- settings set` in place of `logseq-lecturer settings set` in the examples.

The development launcher checks converter bytes. Run `npm run check` to verify the dependency inventory and the built-in catalog in the checkout.

`npm run build` refreshes the desktop Help notices and writes the plugin ZIP, wheel and source archive to `dist/`. You can leave earlier versions there. CI and release qualification verify the packaged catalog separately. Before running `npm run build:appimage`, move older wheels out of `dist/` so only the current wheel remains.

Load apps/lecturer-plugin as an unpacked Logseq plugin after building. For a released version, follow [Install and connect](user-doc/install.md) instead. Enable the Logseq HTTP API and configure its token in the Lecturer app. Runtime identity, typed fields and existing user configuration remain stable.

## Demo graph

See [the product website guide](website/README.md) to preview the site or refresh its dice presentation and printable handout.

`demo/graph/` holds the source of a Logseq graph whose Lectures explain Logseq Lecturer and use nearly every setting. The commands build it in a Logseq of their own, separate from your graphs; they need a graphical session.

```sh
npm run demo:generate      # build the graph and generate its Lectures into output/demo/
npm run demo:open          # look at the graph in Logseq
npm run demo:screenshots   # take the pictures of the plugin and the app again
npm run demo:check         # native checks of the build, the generation and the demonstration App
```

Read [the demo walkthrough](demo/lessons.md) and [demo/README.md](demo/README.md).

## Review Slide reference impact

Changes to Lecture Outputs, Visibility, Slide eligibility, Chapter-start mode, or Contents placement and suppression require a **Slide reference impact** section in the change's `impact.md`. The pull-request check uses the [reviewed path registry](scripts/slide-reference-impact-paths.json) and checks that every affected path has an assessment.

An edit to `.github/workflows/ci.yml` alone needs no assessment. If the same pull request changes registered paths, assess those paths as usual.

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

Add a [Changesets entry](.changeset/README.md) for user-facing changes.
After building all four packages, inspect the license preview and confirm
that the current inventory is approved before running `npm run release:candidate`.
The workflow builds once and qualifies the downloaded files. Both mounted
Ubuntu runs and the native tests must pass before assembly. A verified tag
push creates an unpublished GitHub draft. See [the release procedure](user-doc/releases.md)
for version preparation, manual qualification and publication.

## Documentation

[Suite Default template](template-modules/templates/suite-default/) provides the Reveal and Typst structure. [Default theme](template-modules/themes/default/) provides the shared neutral appearance. The repository-root [template-modules catalog](template-modules/) contains the approved source files for the built-in catalog, including plugins and runtimes. The app-local catalog contains the remaining development artifacts.

Read [the user guide](user-doc/README.md), [architecture](openspec/system-architecture/README.md), [verification inputs](apps/lecturer-app/tests/verification-inputs/README.md), and [licenses](LICENSES.md). Build books with sh scripts/book.sh build.

The foundation uses two business ownership scopes and explicit legacy dependency exceptions. Full hexagonal conformance is not claimed. Historical source/feature receipts retain their original meaning; new package/native results do not silently rewrite them. Local integration closure is enforced by npm run openspec:close -- CHANGE before the already-synced archive move.
