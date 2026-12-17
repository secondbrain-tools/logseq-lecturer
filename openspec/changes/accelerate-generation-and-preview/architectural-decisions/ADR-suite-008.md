# ADR-suite-008: Address preview HTML and shared resources independently

Status: Proposed  
Date: 2026-11-27  
Scope: Publishing preview delivery

## Context

The committed generation groups exact HTML and assets. Today each revision gives every browser asset a different URL, even when a text-only edit leaves all relative dependencies unchanged. Preview serves generated templates and app modules that resolve CSS, imports and other paths relative to the deck. Delivery must keep that resolution consistent with the named Generation and preserve pinned history.

## Decision

Keep a stable live Publication address and the existing generation pointer as the authority for view selection. Address the HTML by its committed Generation within an independently versioned resource directory. Define the resource directory identity from the Publication and the complete ordered mapping of relative resource paths to their captured digests and sizes. Assign an HTTP cache lifetime only to eligible immutable resources. Shell state, HTML and runtime sessions keep independent response policies. Resource serving continues to use validated declared files belonging to a retained Generation.

The November 27 proposal records this choice for review.

## Alternatives considered

- Cache the existing generation-prefixed URLs. This helps reopening the same revision. It causes the browser to fetch identical dependencies again on a text-only commit.
- Rewrite generated resource URLs to individual content-addressed paths. This can reuse individual files after a resource change. It would require a general rewrite and qualification of relative CSS, module and app-owned references.
- Serve the mutable stable build directory. Relative URLs would remain simple. The directory can contain part of a replacement while the writer reconciles files, and it cannot represent pinned immutable history.

## Consequences

Text-only commits can reuse browser asset URLs and retain relative path semantics. A change to any member moves the whole resource set to a new URL. The server needs bounded, lease-aware lookup state and must re-establish it after reconnect. Browser caches may retain already-delivered bytes until expiry. A cache hit gives no authority over generation selection, runtime access or a new server-side read.

## References

See the generation lifecycle contract and the Follow preview requirement in the foundation delta. The change design owns the implementation and consistency checks.
