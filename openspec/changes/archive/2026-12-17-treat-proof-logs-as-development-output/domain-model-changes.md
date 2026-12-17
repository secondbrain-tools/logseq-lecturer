# Domain model and language changes: Treat proof logs as development output

## Assessment

| Scope | Disposition | Basis |
| --- | --- | --- |
| Authoring, Publishing and Shared model | Not affected | `openspec/specs/suite-foundation/domain-model.md` defines product concepts. Proof logs, qualification receipts, the frozen contract baseline and pinned proof inputs are development and release artifacts, not product concepts. |
| Technical terms of development and release | Change required: define in the owning specification | The glossary states that technical release metadata "is defined in the release procedure, not a speculative shared business kernel". The new requirement "Keep proof logs out of the repository" in `suite-foundation` defines the four terms. |

## Changed meaning and terminology

- **Proof log** (technical term, new): the report that a proof, qualification or live-test run writes, such as case results, capability tables, host versions, screenshots and command output. Before this change the repository used "evidence" for these reports and kept them as permanent records. After this change a proof log is development output: it is reviewed during development and is not committed. The established word "evidence" keeps its other meanings, for example digest evidence of output files in Publishing and change-local evidence of OpenSpec changes.
- **Qualification receipt** (technical term, now named): the sealed record in `apps/lecturer-app/app/qualifications/` that states which capability cases passed for which implementation hashes. The meaning does not change. Receipts sealed after this change no longer name a proof log.
- **Frozen contract baseline** (technical term, now named): the source snapshot and gate record that the contract check compares the frozen contracts with. It is a check input, not a proof log.
- **Pinned proof input** (technical term, now named): a pinned tool or package reference that proof tools read to set up their toolchain, such as the draw.io release hash and the Typst package archive. It is a tool input, not a proof log. Apply found these inputs; the plan had not named them.

## Consequences and open questions

- Code symbols keep their names. The option `--evidence-dir` of `proof_templates.py` and `vendor_qualifications.py` is a development interface; renaming it to `--log-dir` is optional, and the design keeps the old name as an accepted spelling.
- Receipts sealed before this change keep the field `sourceEvidence`. The field is historical; no code reads it.
- No public API, stored configuration or packaged contract changes meaning.
- Open question: none for the language. Where the tracked check inputs are stored is an open design question (`proposal.md`).

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/specs/suite-foundation/spec.md` | The requirement delta in `specs/suite-foundation/spec.md` defines the three terms | Same file, during integration |
| `openspec/system-architecture/glossary.md`, closing sentence on technical release metadata | No row: the glossary already sends technical release terms to their procedure | Unchanged |
