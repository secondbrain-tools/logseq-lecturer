# Proposal: Review distributed dependencies

## Why and outcome

A maintainer adding a library needs to know what ships, which license applies and what recipients need. The four product files are qualified together today. Their hashes cannot show whether a new embedded component has redistribution permission. Make license review part of every dependency change and provide recipients with searchable offline notices, a machine-readable inventory and matching sources.

## Scope and acceptance

The accepted scope covers the first-party grants, review controls, recipient materials and preview checks. The separate change `complete-release-license-qualification` owns native provenance, the mounted replacement demonstration and production qualification. The review stays pending until those conditions are met.

A new transitive dependency, a changed wheel under the same version or a copied JavaScript library should prompt review before merge. A missing font notice or an unavailable libfuse rebuild input should prevent delivery of a verified bundle. An installed user should find the applicable notice without a network connection. Use GPL-3.0-only for the first-party desktop app and plugin, as confirmed by the rights holder before publication. Preserve third-party grants. Exclude hosting, automatic publication and legal certification.

## Owning contexts and architecture

Suite distribution owns package contents and recipient access. Release CI verifies the same candidate throughout. Authoring identifies plugin inputs. Publishing identifies built-ins and resources copied into outputs. Retain the independent deployments and reviewed catalog of ADR-suite-001 through 003 and the suite foundation implementation map.

## Capabilities

### New Capabilities

No new capability is needed.

### Modified Capabilities

- `suite-release-ci` adds ongoing review and qualification checks.
- `suite-distribution` extends the asset allowlist and provides notices, inventory and corresponding sources.

## Decisions and risks

The sample AppImage audit was partial. Native build provenance, upstream notices and redistribution obligations need maintainer review before a release can claim coverage. The deployment view, contributor guidance and release procedure need to explain how to update and verify materials. The desktop guide needs to show where recipients can find them.
