# Architectural decision assessment for Presentation roadmap

## Assessment

| Choice or existing ADR | Disposition | Reason and actual status |
| --- | --- | --- |
| ADR-suite-001, independent deployments with owned contracts | Reuse existing | Accepted. The plugin and Publisher exchange an additive versioned data projection through the existing ownership and packaging path. |
| ADR-suite-002, coordinated packaged Publisher and plugin versions | Reuse existing | Accepted. Verify the matching wheel and plugin and preserve historic qualification. No runtime, release format or packaging architecture change is proposed. |
| Target-local list calculation, duplicate suppression, headings, layout and transitions | No ADR required | These are feature policies inside the existing planning and rendering boundaries. Reuse scoped text editing and the ordinary Slide transition contract. |

## Records and publication mapping

No new record, supersession, dependency exception or ADR-index edit is proposed. The accepted records remain authoritative at `openspec/specs/suite-foundation/architecture/ADR-suite-001.md` and `openspec/specs/suite-distribution/architecture/ADR-suite-002.md`.

## Consistency and unresolved decisions

The model introduces two terms within the existing Publishing context. Resource capture, Slide identity and generation commit retain their established ownership. The design assigns operation of the new controls to Authoring and interpretation to Publishing. Check the two package graphs during Apply.
