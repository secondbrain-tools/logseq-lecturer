# Preserve dependency approval for project source

## Why and outcome

Adding the Browser scripts, example and host launch settings changed the approval digest even though the presentation computer supplies the tools. Maintainers should be able to add, move, edit and remove original source under the same terms without reopening the dependency decision.

## Scope and acceptance

Separate the source path list from the review of distributed and external components. Preserve the package checks for exact bytes and require explicit classification of new inputs. Verify that a simultaneous replacement of a library still blocks the PR. This change grants no release or deployment authority.

## Owning contexts and architecture

Release CI retains the [existing suite boundary](../../specs/suite-foundation/architecture/implementation-map.md#contract-and-qualification-ownership).

## Capabilities

### Modified Capabilities

- [suite-release-ci](specs/suite-release-ci/spec.md) distinguishes source classification from dependency approval.

## Decisions and risks

A source list records an ownership assertion. A reviewer still needs to recognize third-party code copied into project files.
