# Native Logseq 2 fixture captures

`manifest.json` selects one content-addressed capture from the real pinned
Logseq 2.0.2 desktop host. Each `2.0.2/<captureHash>/` directory contains:

- `native.json`: exact native HTTP DTOs and Datalog pulls, authored graph-role
  UUIDs, real native Asset records, native embed records, and observed native
  self/cycle imports with a successful benign import control.
- `synthetic-negative.json`: separately labeled, deliberately synthetic negative
  vectors using the observed native `block/link` shape. They are not claimed
  to be host responses.
- `sample.png`, `sample.mp4`, `sample.drawio`: source bytes read back from the
  graph's native `assets/<UUID>.<type>` files, with preserved checksums and sizes.

The example graph contains Publication Pages and Blocks, duplicate labels,
ordered batch members, chapters/slides, nested groups/tables, notes, quotes,
contents/bibliography blocks, code/math, and a DesignProfile using real type
default fields. Reference cases include ordinary Page/Block UUID links, targets
outside the publication, hidden ancestry, missing UUIDs, repeated native embeds,
and actual native self/cyclic `block/link` records. No unrelated or personal
graph contents are copied into the capture.

Source-record fields prefixed `e2e_source_` are a **provisional native fixture
schema**, not a shipped or frozen bibliography contract. They demonstrate
ordered author/editor children, organizational contributors and partial dates
without inventing missing date components. M1-02 still decides the final source
mapping and minimal shipped fields.

The host preserves `false` and a native numeric-value node containing zero.
An empty `outputs` collection becomes absent; the capture records that host
limitation explicitly. M1 must define durable disabled-output authoring before
contract freeze.

Reproduce with `npm run fixtures` from `tests/e2e`, or run the whole real-host
suite with `npm test`. `LOGSEQ_E2E_PROFILE=<new-label>` selects another isolated
profile. Profiles are also separated by host asset and input fingerprints, so
old experimental schema definitions are never silently repaired or reused
after an authoring-input change.

Offline verification from the Lecturer app root:

```bash
python3 scripts/verification/verify_fixtures.py
```

No API credentials are retained. The manifest records source/input fingerprints,
actual host versions, artifact hashes, provenance and coverage. Export and
contract-freeze gates remain independent of fixture capture.

`source-manifest.json` selects the qualified M1-02 source capture under
`sources/<sha256>/native.json`. Its 21 declared fields replace the earlier
fixture-only `e2e_source_*` candidate for migration proofs. The original M0-03
candidate remains labeled provisional and is not a compatibility input.

## Lecturer namespace

The captures were recorded with the former Publisher plugin. The selected
fixtures (`manifest.json`, `generated-manifest.json`, `source-manifest.json`) and
`derived/*.json` are one-time rewrites into the Lecturer namespace: plugin ID
`logseq-lecturer`, apiKeys `logseq_lecturer_*`, `ll*` classes and the Lecturer
UUIDs. `scripts/rename/lecturer_rename.py` performs the rewrite with the identity
map from `scripts/rename/identity-map.mjs`. `derived/` holds Lecturer copies of the
M0-02 and M1-01 evidence reports that the gateway and adapter tests read. The
evidence itself and the earlier capture directories stay unchanged as history.
