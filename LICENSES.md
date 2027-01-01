# Licensing

The first-party Logseq Lecturer desktop app and plugin are licensed under the
GNU General Public License, version 3 only (`GPL-3.0-only`). See the
[app license](apps/lecturer-app/LICENSE) and [plugin license](apps/lecturer-plugin/LICENSE).
Both products are provided without warranty. The matching
`corresponding-source.tar.xz` accompanies each release. Third-party resources
retain their original licenses, including the MIT notice for Tabler Icons.

## Reuse templates and exported files

The project-owned files in [Suite Default](template-modules/templates/suite-default/template/LICENSE),
the [default theme](template-modules/themes/default/LICENSE) and the
[renderer resources](apps/lecturer-app/app/renderer/resources/LECTURER-LICENSE.txt)
use the MIT License. This also covers the original scripts and styles in the
[Lecturer demo](template-modules/apps/lecturer-demo/app/LICENSE) and the presentation
plugins [laserpointer](template-modules/plugins/laserpointer/LICENSE),
[rectdraw](template-modules/plugins/rectdraw/LICENSE) and
[scalemenu](template-modules/plugins/scalemenu/LICENSE).

Keep the component notices when sharing or adapting these files. The template
notice includes the Reveal white theme and Tabler icon attributions. Fonts,
reveal.js, highlight.js and Three.js keep their own terms. These grants do
not assign a license to your slides, media or other lesson content.

## Edit project source

Changes to original Lecturer code under the same terms preserve the dependency
approval. Leave `licenses/review.json` and `licenses/approval.json` unchanged
for these edits. This applies to additions, renames and removals as well.

For packaged renderer and built-in resources, maintain the exact paths in
[the project source list](licenses/project-sources.json). Use the existing
template and export group for original HTML, Typst, CSS and JavaScript. Use
the build group for the generated catalog index, original runtime examples
and host launch settings. The code-server and Vite manifests describe how to
launch programs supplied by the presenter. Keep the public catalog inventory
current. The package check compares the listed files with the checkout.

Run `python3 scripts/license_inputs.py` to find missing or conflicting paths.
Each new file needs an ownership check. Keep vendored libraries, upstream
assets, dependency declarations and notices in the dependency inventory.
An external library copied into a project file, a changed distribution scope
or a new use of an external component requires the review below. File paths
alone cannot establish authorship.

## Review a dependency change

Before adding, updating, replacing or removing a dependency, identify where its
bytes go. Include separately installed transitive packages, native code, fonts,
icons, JavaScript, WebAssembly, generated bundles, templates and files copied
into exported work.
A test or build dependency needs a fresh review when its output includes upstream
code. Keep host prerequisites and optional extras separate.

Review Typst, Jogs, Pillow and CPython at the upstream package level. Check the
pinned package, its license, supplied notices, shipped bytes and local changes.
Keep available transitive information in the SBOM. Internal libraries need no
separate sign-off or reconstruction of the static link graph. Preserve known
third-party obligations. Review separately installed packages, vendored code
and the official AppImage launcher independently. Check the launcher against
the pinned upstream binary and revision. Keep known library notices, SBOM
entries and the libfuse replacement materials. The original Alpine package
revisions and distribution patches do not require separate approval.

1. Run `python3 scripts/license_inputs.py --show-inputs` and compare the affected
   fingerprints with [the inventory](licenses/review.json). Check the upstream
   release and license files against the actual package. Check build recipes
   for local modifications and the launcher.
2. Record the version or revision, URL, input digests, scopes, upstream notices,
   modifications, selected terms, compatibility assessment and obligations.
   Identify the reviewer and describe how each obligation is met in `evidence`.
   Keep the exact license and attribution texts locally. For code bundled into
   the plugin, include the required notices in its ZIP. For exports, verify the
   copy after moving it away from the installation. Update the collector and
   tests when introducing a new manifest, package format or vendoring route.
3. Run `npm run check`. To compare with the target branch, pass its full commit
   hash to `python3 scripts/license_inputs.py --base`. Updating hashes alone
   cannot establish redistribution permission. Resolve unknown or conflicting
   terms before accepting the change.
4. Follow the [release procedure](user-doc/releases.md) to inspect the built
   files and review the source archive. Remove obsolete entries when the last
   distributed use disappears. Never rewrite historical release evidence.

For example, if a Requests update adds a new Python dependency, follow the
dependency chain in uv.lock, verify which extra installs it, add its own record
and check the AppImage's package metadata and notice. A copied script needs the
same review even when no package manager sees it. The bundled Three.js subset
uses demo/tools/build-three.mjs and its local MIT notice.

For Mermaid and Bermaid, compare the wheel and source distribution's
`app/media/pele.global.js` and notices with the pinned Pele npm package.
Only the AppImage supplies QuickJS-NG. Compare the upstream download with
`scripts/diagram-converters.json` and the stripped executable and its permissions
with `licenses/texts/diagram-files.json`. Review the QuickJS-NG and static
library notices described in [the provenance record](licenses/provenance.md).
Draw.io Desktop and FFmpeg are host prerequisites for their respective formats.
Neither program belongs in the AppImage or its source companion.

## Release review

Keep `approved` set to `false` in [the approval record](licenses/approval.json)
while reviewing package evidence, the pinned launcher, notices,
exported resources and the app and plugin grants. The `pending` list tracks
unresolved checks. Remove each item only after documenting its resolution.

Record a reference to the reviewed build evidence in `nativeEvidence` and the
SHA-256 of `licenses/review.json` in `reviewSha256`. Once `pending` is empty,
set `approved` to `true` to grant release approval. No maintainer name is
required. Keep reviewer details in the individual dependency records.
A change to the dependency inventory invalidates the decision. Reset
`approved` to `false` while reviewing that change. Changes confined to
[project source](#edit-project-source) preserve the decision. The scripts check
consistency. They cannot establish legal authority.

The [MPL](https://www.mozilla.org/en-US/MPL/2.0/) applies to covered certifi
files. Preserve their notices and ship their matching source, including changes.
The AppImage launcher statically links [libfuse](https://github.com/libfuse/libfuse).
Keep its LGPL 2.1 text and test the delivered rebuild procedure with a modified
library. Distribute `corresponding-source.tar.xz` alongside the products. Its
root `BUILD.md` covers the application and plugin. The launcher sources and
replacement procedure are under `appimage-runtime/`.
