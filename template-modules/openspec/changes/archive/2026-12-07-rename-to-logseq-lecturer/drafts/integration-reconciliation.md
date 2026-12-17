# Draft: integration reconciliation

Prepared in Apply for the separately authorized integration (tasks.md, Integration
handoff). Nothing here is published; the targets are protected during Apply.

## Glossary row

Target: `openspec/system-architecture/glossary.md`, Authoring group, alphabetical.

```markdown
| Migrate from Publisher | Process | [Authoring process](domain-model.md#migrate-from-publisher) |
```

The link target exists once `drafts/domain-model-migrate-from-publisher.md` is published.

## Implementation map

Target: `openspec/specs/suite-foundation/architecture/implementation-map.md`.

Path replacements (lines 31, 37, 129, 174 and 182 at base `382d1c1`):
`apps/logseq-plugin/` becomes `apps/lecturer-plugin/`, and `apps/publisher/` becomes
`apps/lecturer-app/`.

New rows for "Boundaries and composition":

```markdown
| Migrate from Publisher | Authoring (temporary transition) | `src/transition/publisher-migration-view.js`, composed in `src/main.js`, drives `src/transition/publisher-migration.js` (detection, review, migrate, verify, removal) over the transition block of `src/api.js`; `src/transition/publisher-migration-plan.js` plans without host I/O, and `src/transition/publisher-identity.js` supplies the Publisher identity. `scripts/architecture-js.mjs` allows only these importers. |
| Capture snapshot (native identity) | Publishing acquisition | `app.logseq.native_identity` (core) derives every plugin property and class ident; a literal-ident rule in `scripts/architecture.py` rejects idents elsewhere. `app.logseq.snapshot` raises `PUBLISHER_GRAPH_NOT_MIGRATED` through `app.transition.publisher_graph`. |
| Publishing transition | Publishing composition (temporary transition) | `app.transition.publisher_settings` (called by `app.gui` and `app.cli`), `app.transition.publisher_output` (`app.artifacts.locations`, `app.artifacts.retention`), `app.transition.publisher_templates` (`app.renderer.template_shell`) and `runtime/publisher-aliases.js` (staged by `app.renderer.runtime`). `scripts/architecture.py` names the only allowed importers. |
```

## Catalog

Target: `openspec/catalog.json`. Replace the seven `apps/publisher/` paths (lines 11, 101,
148, 164, 165, 197 and 215 at base) with `apps/lecturer-app/`. A temporary copy with
these replacements passes `docs-check.py --source-only` and the rendered check
(verification.md).

## openspec/README.md

- Title: "OpenSpec: Logseq Lecturer".
- Line 9: "Runtime projection files remain packaged in the Lecturer app."

## Requirement deltas and wording

Merge `specs/authoring-setup`, `specs/suite-distribution` and `specs/suite-foundation`.
Then replace the product name in the specs listed in design.md (Publication and
reconciliation mapping) and keep the domain terms of design.md ("Names kept on
purpose", Apply refinements 8 and 11).
