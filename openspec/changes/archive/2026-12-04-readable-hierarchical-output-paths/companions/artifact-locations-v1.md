# Artifact location metadata version 1

## Ownership and scope

Publishing owns this storage companion. It supplements the lifecycle contract's identity and Current build locations. Existing Generation manifests, history receipts, current-pointer payloads and Preview transport retain their formats.

## Readable artifact location record

The artifact root stores `.publisher/locations.json`. Its version is 1 and its `publications` object keys are the existing graph digest followed by a slash and the canonical Publication UUID. Each value carries the native `graphUuid`, the owned relative Publication `path`, boolean `legacy` and `active` flags, a nonnegative generation `sequence`, and a `generations` object mapping canonical Generation UUIDs to distinct positive sequence numbers. Each sequence selects `generations/generation-N/` beneath the owned location. History receipts and job control use the established directory recorded by the legacy flag when a legacy store exists.

The resolver validates the registry, confirms the directory owner from `.publisher-owner.json`, and checks the selected pointer and manifest identities. A valid registry entry without activation preserves the earlier pointer as authoritative if present. Activate a first readable location only after the new pointer and its validated closure are durable. An initialized registry that disappears or fails validation holds collection and reports an integrity error.

## Current build ownership

Each readable graph, ancestor and Publication directory stores `.publisher-owner.json` with its role and native owner identifiers. Stable assignments and installed-file inventories live in private output metadata. The CLI continues to report absolute paths in `directory`, `build.directory` and `build.entrypoints`. A directory label remains an output location independent of identity.
