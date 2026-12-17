# Suite domain model

## Authoring

### Publication

A native Logseq Page or Block carrying the Publisher publication type. Its UUID identifies it independently of its title. Native schema fields, types, choices and serialization semantics are owned by the plugin producer projections and packaged consumer contracts, indexed in contracts/README.md.

### Install schema

The Authoring process that previews and installs the plugin-owned native definitions. Plugin reload alone does not migrate content. Behavior is specified in the foundation specification.

### Edit publication

The Authoring process that changes native typed fields and structure through explicit controls. Plugin-local settings remain separate from graph data. Behavior is specified in the foundation specification.

## Publishing

### Generation

An immutable committed resource closure for a graph/publication identity. A generation may carry a retained output from an earlier generation with explicit freshness metadata. current.json is the atomic authoritative pointer; the index is rebuildable.

### Snapshot

Captured native entities, ordered children, schema and owned asset bytes used as input to planning. Native numeric entity IDs stop at normalization; durable UUID identity continues through the canonical model.

### Capture snapshot

The read process that acquires native inputs under a host-session epoch. Graph changes start a new session and invalidate prior connection state.

### Plan output

The process that normalizes native values and applies target-specific visibility, layout, source/reference and output semantics. Missing, inherit, false, zero and explicit empty values remain distinct where defined by the owned field contracts.

### Publish generation

The process that stages requested enabled output closures and commits one pointer only after the complete requested job succeeds. Failed, cancelled or superseded jobs cannot replace the current output. Partial requests retain enabled unrequested target closures with explicit freshness.

These are adopted existing meanings. Full wire shapes and feature semantics remain owned by the referenced runtime contracts; this overview does not duplicate those rules.
