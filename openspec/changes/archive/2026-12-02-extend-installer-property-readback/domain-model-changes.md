# Domain model and language changes: Extend installer property read-back

## Assessment

Reuse Install schema as defined in the suite foundation domain model. The process starts on explicit Setup actions and retains stored schema verification before successful installation. A slow read is an adapter condition. It does not introduce a schema concept, lifecycle state or stored field.

## Consequences and publication

Reuse the glossary's Install schema link and native identifiers. No language or model companion is required. The Install schema requirement delta owns the added behavior.
