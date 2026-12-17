# Real Logseq DB acceptance harness

This development-only package implements M0-ENV, the M0-02 transport probe and M0-03 native fixture capture.
It starts the real official **Logseq 2.0.2** Linux x64 release (October 7, 2026),
verified against the SHA-256 published with its GitHub release. The current
non-prerelease DB desktop release was checked on November 4, 2026. The exact
source commit, asset URL and digest are pinned in `logseq-release.json`; tests
never silently update the host or accept the older 2.0.1 image.

## Run

Requirements: Node.js 20+, npm, Python 3, graphical Linux x64 (`DISPLAY`), and
FFmpeg for the native media-byte probe. Download/install needs network access
once. The extension checkout defaults to the sibling
`../../logseq-lecturer-extension` relative to the Lecturer root; override it
with `LOGSEQ_E2E_EXTENSION` if needed. Neither test framework nor Node is a
production Lecturer dependency.

From the Lecturer root, verify the activated input snapshot before the first run:

```bash
python3 scripts/migration/baseline.py --extension /path/to/logseq-lecturer-extension --manifest docs/design-authoring-inputs.current.json --verify-only
```

Then, from this directory:

```bash
npm ci --ignore-scripts
npm run prepare:host
npm run init
npm test
```

`init` automatically creates **Lecturer Migration Test** through the real
native graph UI. `npm test` can also bootstrap it directly. To prove a cold
bootstrap without deleting an existing test profile:

```bash
LOGSEQ_E2E_PROFILE=my-clean-run npm test
```

Use `npm run start` for an interactive isolated instance. Close its window or
press Ctrl-C to stop. `npm run probe` repeats the native transport proof. `npm run fixtures` authors and captures the complete native reference graph.
The Electron process needs access to the local display and process/network
facilities; a restricted process sandbox may require running these commands
outside that sandbox. CI can provide a virtual X display.

## Isolation and evidence

- `.cache/logseq-e2e/` holds the verified private host copy, plugin copy,
  independent child-process home/XDG/Electron profiles, and seeded identity
  records. The source binary, extension checkout and personal graph/profile
  are never modified by tests. Profiles include both host and activated input
  fingerprints to isolate revised authoring definitions.
- The default host comes from GitHub, independently of `logseq-doc-agent`.
  `LOGSEQ_APPIMAGE` may point to an already downloaded image only if its hash
  matches the pinned release. Changing host versions requires updating the
  release record and rerunning proofs.
- One worker and a filesystem lease prevent concurrent host use. Shutdown is
  bounded and any forced termination targets only the process launched by the
  harness and its descendants.
- The SDK connection and graph selection are insufficient readiness checks:
  the harness also requires a successful native Page-tag entity query before
  it writes test fixtures. No SQLite data is inserted or rewritten directly.
- The HTTP probe uses a temporary loopback port/token and the native host
  server-start action. It restores the test profile's previous server settings
  afterward. Credentials are excluded from evidence and redacted from logs.
- Logs, HTML, screenshots, traces and the Playwright report are written under
  `output/playwright/native/`. A controlled-failure test verifies diagnostics
  and lease cleanup.
- Proof reports and source media bytes are proof logs below
  `output/proof-logs/M0-ENV`, `M0-02` and `M0-03`; review them locally, they are not
  committed. Reports include the reviewed input fingerprint, actual host/compiler
  versions, harness hashes, identities, raw native responses and fixture hashes.
  The M0-01 input baseline is a tracked check input under `docs/migration/evidence/`.

## Proven boundary and remaining gates

The selected production transport is the authenticated native HTTP `/api`
endpoint. Real reads cover DB detection, graph identity, publication Pages and
Blocks, native tags/properties/choices, ordering, revisions, and references.
Actual image/video/Draw.io bytes are created through official SDK asset storage
and read back from the host-reported graph directory. These byte fixtures do
**not** claim native Asset-entity coverage, conversion/export feasibility,
watcher delivery, or a completed migration.

The graph DTO exposes URL/name/path, while the native DB metadata entity
`:logseq.kv/local-graph-uuid` supplies the durable graph identity. Restart
acceptance checks both. Canonical local paths remain byte-acquisition provenance;
production reconnect/session handling remains M2/M0-06 work. Local graph-owned
asset files must be snapshotted and hashed before any export. Remote hosts
without local asset access are not qualified by this proof.

Native `false` is preserved, and numeric zero is returned through a native value
node. Page and Block links use UUID node references. A stored empty `outputs`
multi-value is indistinguishable from an absent value on this host; M1-01 now proves the durable exclusive `none` choice for an explicit empty
enabled set. M1-07 freeze remains open.

M0-03 captures the complete reference graph and native Asset entities, including
real repeated/self/cyclic links and a separate labeled synthetic negative file.
The `e2e_source_*` native source-record fields remain a provisional M1-02
candidate. M0-04/05/06 and M1-07 remain open. The native production model/rendering
migration must not bypass those gates.

The current corrected input baseline omits the obsolete `public: true` property
creation option. Native 2.0.2 accepts that write but later rejects its `:public?`
metadata on plugin property definitions. Both the original inputs and corrected
source/bundle have recoverable M0-01 archives. No existing graph is repaired.
The official native import positive control exercises full host validation.

When authoring inputs intentionally change, use the baseline script's explicit
`--capture-current` mode, review its new archive/report and the explicitly activated `input-baseline.json`
selector. `LOGSEQ_INPUT_MANIFEST` can select another preserved manifest explicitly. Existing reviewed snapshots are never
overwritten. Detached DB workers are identified by exact private binary/script/profile
arguments and stopped during cleanup; user and Doc-Agent workers are untouched. Re-run every affected proof against the new input fingerprint.

The current schema-7 suite contains five tests: the four M0 cases plus M1-01
native output-presence persistence across restart. The exclusive `outputs/none`
choice encodes an explicit empty enabled set; a missing property uses defaults.
The M1-01 report is written below `output/proof-logs/M1-01/`; the draft is under `contracts/drafts/`.

The prepared schema-9 suite has seven cases. M1-02 adds the six native source
item types, contributor order, native/partial dates, collision and rename
checks. M1-06 checks opening all five retired fields without conversion and
roundtrips the text `[]` composition encoding. Run
`LOGSEQ_E2E_PROFILE=acceptance-m106 npm test`.

### Feasibility tools and suites (M0-04/05/06)

Core `npm test` runs the seven Electron/SDK tests without the additional media,
PDF or Chromium proof environment. From the Lecturer root, prepare the private
Linux x64 toolchain with `python3 scripts/migration/prepare_proofs.py` (requires
uv, FFmpeg, Poppler, Node/npm and initial network access). It pins Python 3.13.7,
Typst 0.15.0, Pillow 11.3.0, pypdf 6.1.3, PyYAML 6.0.1, Jinja 3.1.4 and
MarkupSafe 3.0.4. Draw.io 32.6.1 is verified against the archived release hash;
Typst packages are restored from the hash-verified supplementary input archive.
Playwright 1.58.2 installs its exact Chromium revision in a private cache.

Then in `tests/e2e` run `LOGSEQ_E2E_PROFILE=feasibility-final npm run test:feasibility`.
Only one worker/host lease is used. M0-04 uploads native assets and additionally
uses SDK-owned graph assets for same-address replacement (native Asset files
are checksum-bound). M0-05 captures actual native sources and compiles the grid
and canonical CSL examples. M0-06 opens independent Chromium and exercises real
graph switch, extension reload, HTTP reconnect and Logseq restart. Test-only
renderer failure, delay and cancellation are explicitly injected. All profiles,
owned processes and credentials are isolated; production Lecturer integration
is a later acceptance boundary.

From the Lecturer root, run the PDF review command
`.cache/migration-proof-venv/bin/python scripts/migration/proof_template_regressions.py`
and inspect all rendered contact sheets; compilation alone does not establish visual
acceptance. The command also rewrites the pinned Typst input files under
`docs/migration/evidence/M0-05/`; commit them only when the pinned packages change
intentionally.
