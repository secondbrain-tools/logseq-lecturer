# Tasks: ignore-irrelevant-watch-changes

Apply follows `design.md`. Write each test first and see it fail where the design names a behaviour change. Record results in `verification.md`. Snapshot the protected paths before the first edit.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.

## 2. Detection

- [x] 2.1 Leave timestamps out of the probe and add row hashes, with tests on the native fixture graph.
- [x] 2.2 Make the first check a baseline and count changes in the monitor, with tests; prove one run when Auto Generate is turned on.

## 3. Reasons

- [x] 3.1 Report each run's reason from the generator and show it in the Log, with tests.

## 4. Documentation and checks

- [x] 4.1 Update `user-doc/README.md` (design, "User documentation plan").
- [x] 4.2 Run the repository checks (`npm test`, `npm run test:architecture`, `npm run check`, `npm run docs:check`, `openspec validate --strict`), compare the protected snapshot, and record the conclusion in `verification.md` and `integration.json`.

## Integration handoff

Separately authorized, after Apply:
- Merge the added requirement into `openspec/specs/suite-foundation/spec.md`.

No model, glossary, ADR or contract companion is pending.
