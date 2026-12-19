# Complete release license qualification

## Why and outcome

The preview produced by review-distributed-dependencies identifies third-party code and supplies notices. The initial preview left three checks open. The project owner selected package-level review for Typst, Jogs, Pillow, CPython and the official AppImage launcher while retaining transitive inventory information. Release approval needs an explicit decision about the actual files offered for download. The decision can be recorded without naming a maintainer.

## Scope and acceptance

Carry forward tasks 1.3, 2.4 and 3.2. Establish upstream provenance and rights, prove the modified launcher works through a real mount and verify the same candidate through the production jobs. Deliver the launcher and application sources in one corresponding source archive with separate build instructions. Keep publication manual. Keep the desktop app and Logseq plugin under GPL-3.0-only. License the project-owned templates and export resources under MIT, including the three presentation plugins. Preserve independent third-party terms and leave user content outside this grant.

## Owning contexts and architecture

Suite distribution owns replacement sources and instructions. Release CI owns the evidence and qualification checks. Authoring and Publishing behavior remains unchanged.

## Capabilities

### Modified Capabilities

- `suite-distribution` covers omission of the unused Berkeley DB extension and mounted replacement of the launcher library.
- `suite-release-ci` covers native evidence and production qualification.

## Decisions and risks

Missing upstream records, unsuitable runners and changes to compiled bytes can invalidate qualification. Keep release approval pending until the evidence is reviewed.
