# Local packaging and catalog checks

## Implementation

Distribution uses the root npm script and `scripts/suite.py:build` to prepare notices, validate versions, run the plugin and Python builders and write the plugin ZIP. Remove both calls to `scripts/builtin_inventory.py` from that function. Keep the checkout check in `npm run check`. Suite CI runs the existing archive checker directly after packaging in its fresh checkout. The release workflow already runs the checkout check and `scripts/release.py:candidate` selects the versioned archives. The AppImage builder checks the installed catalog independently.

This changes orchestration only. The existing subprocess and archive adapters remain at the suite boundary. Exercise the wrapper with stale files, build with real mixed versions, and check that explicit verification still rejects a mismatched archive.

## Slide reference review

The suite foundation owns the reviewed paths. Remove the general Suite CI workflow from the registry. Keep the impact checker, registry and shared test cases covered. Test a workflow-only change and a mixed change against the real path list in a temporary Git repository.

## Documentation and integration

| Reader and need | Basis and action | Check |
| --- | --- | --- |
| Developers rebuilding after upgrades | Explain the build and separate checks in DEVELOPMENT.md, including the single wheel prerequisite of the AppImage builder. | Run the root build and inspect the AppImage precondition. |
| Contributors editing CI | Clarify workflow-only edits and the required assessment syntax in DEVELOPMENT.md. | Exercise the pull-request checker against both revisions. |
| Maintainers qualifying releases | Retain user-doc/releases.md, the deployment view and implementation map. Their release and notice procedures still apply. | Compare the existing commands with both workflows and the release adapter. |

At integration, reconcile the Distribution delta with the existing requirement to distribute the reviewed public catalog. No model, contract or ADR publication is needed.
