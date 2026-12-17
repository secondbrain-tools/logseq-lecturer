# Proposal: Support Logseq DB 2.x

## Why and outcome

Publisher currently reports NATIVE_HOST_UNQUALIFIED after the native HTTP API answers with an otherwise eligible version other than 2.0.2. Authors should be able to connect to a Logseq DB 2.x host that provides the capabilities required by Capture snapshot.

## Scope and acceptance

A graph that passes the connection checks can be opened through the desktop app and CLI with Logseq DB 2.0.2, earlier 2.x releases, and later 2.x releases such as 2.0.3. A host reporting 3.0.0, a file graph, and a DB host missing a required capability each leave Publisher disconnected. Authentication and graph identity remain prerequisites.

## Owning contexts and architecture

Publishing owns Capture snapshot. Its existing native HTTP gateway and composition remain the integration boundary. Authoring continues to use its existing SDK boundary.

## Capabilities

### Modified Capabilities

- `suite-foundation` defines host compatibility for Capture snapshot.

## Decisions and risks

Runtime admission is based on the reported 2.x release and existing API checks. Compatibility with individual external versions requires evidence from those versions. The separately pinned native release qualification retains its existing scope and receipts.
