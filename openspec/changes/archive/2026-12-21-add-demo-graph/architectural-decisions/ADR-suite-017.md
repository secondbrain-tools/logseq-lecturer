# ADR-suite-017: Keep the Demo graph as reviewed sources and build it through the Lecturer plugin

Status: Proposed
Date: 2026-12-12
Scope: Suite foundation, demo-graph capability
Provenance: Recommended in the planning of `add-demo-graph` on 2026-12-12. The user chose the recommended option when asking for the change to be written and confirmed it on 2026-12-12 when asking for Apply to start. The record is not published; its status changes at the integration handoff.

## Context

Logseq Lecturer reads only Logseq 2.x DB graphs through the HTTP API (`apps/lecturer-app/app/logseq/gateway.py`: no text-property and no file-graph path). A DB graph is stored as a binary `db.sqlite` file with an asset folder. Field values are native typed properties whose identities the Lecturer plugin creates during Install schema.

The Demo graph must be reviewable, must stay valid when the schema changes, and must be what an author can produce with the released plugin. The repository already has a harness that starts a pinned Logseq 2.0.2 with an isolated profile, loads the plugin, edits a graph through Logseq's plugin editing API and enables the HTTP API (`apps/lecturer-app/tests/e2e/runtime.mjs`, `host.mjs`).

## Decision

The repository holds the Demo graph as text outline files and asset files. A build command authors the DB graph in the isolated Logseq: it runs Install schema through the plugin's Setup and writes every tag, value and asset through Logseq's plugin editing API. The built `db.sqlite` is development output and is not committed.

## Alternatives considered

- **Commit the built `db.sqlite`.** A reader could open it without tools. It cannot be reviewed as a diff, every rebuild changes the file, and it fixes one schema version and one Logseq version in a binary. A schema change would require a manual migration of a file nobody can read in review.
- **Write the database file directly, without Logseq.** This would need no display and no Logseq. It would bind the tool to Logseq's internal storage format and could produce graphs that the plugin itself would never create, which defeats the purpose of a reference graph.
- **Seed with the test fixtures' own property definitions** (`ensureProperty` in `native-schema.mjs`). This is how fast fixtures are made. The Demo graph would then contain a schema that the tool defined, not the one the plugin installs, and screenshots of the ribbons could differ from what users see.

## Consequences

- The source is reviewed like code, and the same source serves the coverage test without a running Logseq.
- The Demo graph always carries the schema of the plugin at the built revision. A schema change that breaks the source fails the source validation or the build, which is the wanted signal.
- Building needs a graphical Linux session, the pinned Logseq AppImage and a few minutes. The build cannot run in `npm test`; it runs with the native harness.
- The demo tooling depends on harness modules written for tests. A change of those modules can break the build; the build check in the native harness detects it.
- Readers without a checkout cannot obtain the graph in this change. Distributing a built graph as a release artifact remains possible later, because the build is reproducible.

## References

- [demo-graph delta](../specs/demo-graph/spec.md), *Build the Demo graph from reviewed sources*
- [Design](../design.md) § Build the Demo graph
- `apps/lecturer-app/tests/e2e/README.md` (isolation of the harness)
