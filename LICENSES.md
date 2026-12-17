# Licensing

The first-party Logseq Lecturer desktop app and plugin are licensed under the
GNU General Public License, version 3 only (`GPL-3.0-only`). See the
[app license](apps/lecturer-app/LICENSE) and [plugin license](apps/lecturer-plugin/LICENSE).
Both products are provided without warranty. The matching
`corresponding-source.tar.xz` accompanies each release. Third-party resources
retain their original licenses, including the MIT notice for Tabler Icons.

## Review a dependency change

Before adding, updating, replacing or removing a dependency, identify where its
bytes go. Include transitive packages, native code, fonts, icons, JavaScript,
WebAssembly, generated bundles, templates and files copied into exported work.
A test or build dependency needs a fresh review when its output includes upstream
code. Keep host prerequisites and optional extras separate.

1. Run `python3 scripts/license_inputs.py --show-inputs` and compare the affected
   fingerprints with [the inventory](licenses/review.json). Check the upstream
   release, license files and build recipe. Inspect the actual package and its
   embedded libraries. A lockfile alone cannot reveal statically linked code.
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
   terms with the maintainer before accepting the change.
4. Follow the [release procedure](user-doc/releases.md) to inspect the built
   files and review the source archives. Remove obsolete entries when the last
   distributed use disappears. Never rewrite historical release evidence.

For example, if a Requests update adds a new Python dependency, follow the
dependency chain in uv.lock, verify which extra installs it, add its own record
and check the AppImage's package metadata and notice. A copied script needs the
same review even when no package manager sees it. The bundled Three.js subset
uses demo/tools/build-three.mjs and its local MIT notice.

## Release review

The inventory distinguishes technical inspection from maintainer approval.
[The approval record](licenses/approval.json) starts pending. Review native
build manifests, exact upstream revisions, notices, exported resources and the
app and plugin grants. Record the maintainer, a reference to the reviewed
native evidence and the SHA-256 of licenses/review.json. Clear each pending
item only after resolving it. An inventory change invalidates this decision.
The scripts check consistency. They cannot establish legal authority.

The [MPL](https://www.mozilla.org/en-US/MPL/2.0/) applies to covered certifi
files. Preserve their notices and ship their matching source, including changes.
The AppImage launcher statically links [libfuse](https://github.com/libfuse/libfuse).
Keep its LGPL 2.1 text and test the delivered rebuild procedure with a modified
library. The application source archive and launcher archive serve different
purposes. Keep both with the download.
