# Complete release license qualification

## Why and outcome

The preview produced by review-distributed-dependencies identifies third-party code and supplies notices. It leaves three checks open. A maintainer needs evidence for the actual files offered for download before approving a release.

## Scope and acceptance

Carry forward tasks 1.3, 2.4 and 3.2. Establish upstream provenance and rights, prove the modified launcher works through a real mount and verify the same candidate through the production jobs. Keep publication manual. The first-party GPL-3.0-only decision remains unchanged.

## Owning contexts and architecture

Suite distribution owns replacement sources and instructions. Release CI owns the evidence and qualification checks. Authoring and Publishing behavior remains unchanged.

## Capabilities

### Modified Capabilities

- `suite-distribution` covers mounted replacement of the launcher library.
- `suite-release-ci` covers native evidence and production qualification.

## Decisions and risks

Missing upstream records, unsuitable runners and changes to compiled bytes can invalidate qualification. Keep release approval pending until the evidence is reviewed.
