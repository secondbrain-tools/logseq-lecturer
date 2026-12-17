# Design: speed-up-the-plugin

## Approach and decisions

- **Graph checks (P1).** `LogseqGateway` wraps the SDK's `App`, `DB` and `Editor` so that it counts its calls. `confirmedGraph()` asks for the current graph only if the count changed since the last answer; `confirmGraph(token)` compares. `GraphSession.check`, `TagPropertyCompatibility.sameGraph` and `ChoiceRegistration.sameGraph` use them through `src/graph-check.js`; a gateway without them (the test doubles) is asked every time. The check before and after each write stays: the check after a write and the check before the next write are one when nothing happens in between.
- **Batched reads (P1).** `plan()` reads all reserved UUIDs that the inventory did not find with one `blocks()` call; phase 5 reads the stored choices once; phase 6 once per field. `ChoiceRegistration.register` reads the choices of a field in one call per stage (validate, after provenance, after registration) instead of per choice; the re-read directly after validation is dropped.
- **Fresh reads (P1).** `renameProperty` uses the installer's property catalogue, which the installer already updates after each rename; `setHideEmpty` uses the read-back of the rename. `TagPropertyCompatibility.change` takes the Tag definition that the previous link of the same Tag returned after verifying it.
- **Field links in one write (P1, added on 2026-12-14).** `TagPropertyCompatibility.attach(tag, properties)` reads the Tag and each field definition with the existing checks, computes the missing fields and, when there are any, checks the built-in relation and the graph, then calls `Editor.upsertBlockProperty(tag, logseq.property.class/properties, [linked…, missing…], {reset:true, entityId:true})`, reads the Tag back and requires every missing field and every field linked before. `LogseqGateway.addTagProperties` exposes it; phase 4 of the installer calls it once per Tag with missing fields. `change` (one field, `addTagProperty` first) stays for other callers and the removal of a retired field.
- **Styles (P7).** `taggedNodes(ids, {attributes})` pulls `[:db/id …attributes]`; each attribute passes the existing ident check. The style refresh asks for `block/uuid`, `block/tags` and the idents of the installed Lecturer fields.
- **Long page (P6).** A real-host test builds a Publication of 50 Slides with 13 Blocks each, compares the narrow read with a full read and measures the time until all visible blocks have controls after a load and after reopening.

## Hexagonal realization

### Plugin gateway (adapter to Logseq)

- `apps/lecturer-plugin/src/api.js` (`LogseqGateway`, `GraphSession`), new `src/graph-check.js`.

### Authoring application services

- `src/installer.js`, `src/choices.js`, `src/tag-properties.js`, `src/property-display.js`, `src/style-engine.js`; `dist` rebuilt.

## Delivery slices and risks

1. Tests first: the call count of an installation against the SDK fixture; the attributes of the style read.
2. Graph checks and batched reads; the narrow style read; `dist`.
3. Real-host test of a long page against the build without and with the change; records and checks.

Risk: an existing test that expects a per-choice read order. Mitigation: the full plugin suite and the Setup smokes run.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/authoring-setup/spec.md` | Add one requirement | `openspec/specs/authoring-setup/spec.md` | `openspec validate --all --strict` |
| `specs/authoring-ribbons/spec.md` | Add one requirement | `openspec/specs/authoring-ribbons/spec.md` | `openspec validate --all --strict` |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Fewer reads, same writes | `tests/install-round-trips.test.js`: the real `LogseqGateway` and `SchemaInstaller` against the SDK fixture, counting every SDK call of a first and a second installation | Fixture latency is not Logseq's; the count, not the time, is tested |
| Unchanged safety | `installer.test.js`, `choices.test.js`, `tag-properties.test.js`, the Setup smokes | — |
| Field links in one write | `tag-properties.test.js` (one write, nothing to write, a dropped link, a lost link); `install-round-trips.test.js` (no `addTagProperty`, at most one relation write per Tag); `tests/e2e/specs/tag-field-links.spec.mjs` in Logseq 2.0.2 (same stored Tag, unchanged field definitions, time of both ways) | The real-host test links the 109 fields of a Slide |
| Narrow style read | `tests/style-read.test.js` (requested attributes, query text, unsafe idents) | — |
| Narrow read equals full read | `tests/e2e/specs/long-page.spec.mjs` in Logseq 2.0.2 | One fixture page |
| Controls of a long page | Same spec: time until every visible block has controls, after a load and after reopening; run against the build without and with the change | Isolated Logseq; one machine |
| Blocks outside the window (P8) | Same spec: of the blocks in the document outside the window, every one whose content Logseq has rendered has its controls | One fixture page |
| Demo graph | `npm run demo:generate`: total time and schema installation | One run |

## arc42 views

No view changes.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Maintainer | `todo.md` P1, P6, P7, P8 | Add **Implemented** lines and table rows with the measured numbers | — |
| Author running the Demo graph | `demo/README.md` "about twelve minutes" | Replace with the measured time | `docs-check.py` |
