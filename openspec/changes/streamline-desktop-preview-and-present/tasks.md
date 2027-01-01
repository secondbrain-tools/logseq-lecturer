# Streamline desktop Preview and Present

Use the [verification strategy](design.md#verification-strategy) for the checks below. These tasks cover Apply only. See [verification](verification.md) for the actual test scope and outstanding release qualification.

## 1. Establish window ownership

- [x] 1.1 Record the checkout and existing work, snapshot protected paths and reconcile the [reviewed overlays](impact.md#owners-and-consumers) before implementation. Establish the proposed Publishing policy and dependency checks with A.
- [x] 1.2 Prove creation, activation, navigation and cleanup of one isolated Chromium window in the real adapter with B. Resolve ownership or platform failures before relying on reuse.

## 2. Follow preview

- [x] 2.1 Implement the remembered Preview choices, keyboard menu and Browser handoff through desktop state and the Tk composition. Verify initial state, restart and visible fallback with A, B and D.
- [x] 2.2 Bind the Preview worker to the owned window and verified live opening. Cover activation without reload, Lecture switches, service authorization, automatic updates and failure recovery with B and C.
- [x] 2.3 Handle manual close, replacement, server changes, tray behavior and Quit while keeping detached presentations independent. Verify with B and E.

## 3. Present from Publish and Artifacts

- [x] 3.1 Route the Present main action and both shortcuts through the incremental workflow. Remove the separate footer button and preserve progress, cancellation and the user's Outputs choice. Verify with A and D.
- [x] 3.2 Expose Present existing slides from the Present menu and Artifacts. Keep stale recovery bound to the right Lecture and output. Verify the real launch and failure paths with D and E.
- [x] 3.3 Align readiness, busy guards, menu entries, tooltips, failure guidance and shortcut help across both split buttons. Confirm keyboard operation and layout with D.

## 4. Documentation and evidence

- [x] 4.1 Deliver the [runtime view](design.md#publication-and-reconciliation-mapping) and [user documentation plan](design.md#user-documentation-plan). Rehearse the mapped procedures and review both books with F.
- [x] 4.2 Run the affected suite and installed checks in E. Compare protected snapshots and record revisions, commands, results, unresolved findings and limitations in verification.md under the configured evidence rule.
- [x] 4.3 Stage the verified implementation map changes inside this change and prepare integration.json with pending publication states and mapping references.

## Integration handoff - not executed by Apply

Separate authorization covers baseline reconciliation, requirement sync, explicit companion publication and reconciliation of supporting sections, configuration, API and language references, glossary, maps and catalog. Use the [publication mapping](design.md#publication-and-reconciliation-mapping), [language assessment](domain-model-changes.md) and [decision assessment](architectural-decisions.md). Sync alone does not publish companions.

Before archive, review the installed archive guidance and helpers/README.md, record acceptance and fresh snapshots, and run closure.py before the final move. Required outstanding qualification or publication blocks closure. Shared-store writes, release and deployment remain separate.
