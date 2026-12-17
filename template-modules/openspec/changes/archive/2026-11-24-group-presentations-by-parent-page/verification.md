# Verification

## Current conclusion

Apply is complete. Publisher's Presentation picker offers an optional hierarchical view derived from native Logseq page ancestry. The desktop smoke exercised selection, group collapse, search, refresh, and the keys given to the existing generation entry point. The authenticated host test verified the native representation and page moves on Logseq 2.0.2.

## Integration review on 2026-11-24

The published requirement owns Select presentations. The owned map now traces
PresentationApp._load_selection through NativeSelection and NativeRepository to
group_presentations, PresentationTree and UiCalls.selected_keys. The rendered
glossary link reaches the named definition in the architecture book. First
export matches the recorded desktop flow. Existing isolated Logseq and Tk
evidence covers the proposal acceptance scope. The repository and selection
rerun passed 10 tests and 2 subtests. The desktop procedure evidence is the
recorded Apply run.

Strict OpenSpec validation passed. Both configured books were rebuilt with
cached mdBook tools and passed source and rendered link and anchor checks.
Architecture, producer contract and migration checks passed.

## Executed checks

The basis was the local worktree on `aa65953`, including pre-existing work, with Python 3.13.7. The host test used the pinned Logseq 2.0.2 x86-64 AppImage and its verified SHA-256 `1335725626f6cbfbf3b00b7743a60356d2d7dad123cf00bbf974a9beef556870`. The isolated host loaded Authoring build `dd3919a7fe5e0412` and used a private graph and loopback HTTP endpoint.

| Check | Result and scope |
| --- | --- |
| `playwright test --config production.config.mjs presentation-selection.spec.mjs --reporter=line` from the Publisher E2E directory under Xvfb | One test passed. Publisher used its production gateway and repository to read nested page and block Publications, distinguish a top-level page and track a native page move by the same key. The built-in Library UUID is the boundary of the page path. This execution used the local Publisher source. The native release wrapper also schedules this case with its installed interpreter. |
| `xvfb-run -a .venv/bin/python -m pytest -q tests/native/test_gui_async.py tests/native/test_repository.py tests/native/test_selection.py tests/native/test_presentation_selection.py` from Publisher | 12 tests and 2 subtests passed on the final picker revision. The desktop smoke checked real Tk selection events, keyboard collapse, ancestor search, grouped-to-flat selection, refresh, Document and Publication Group modes, and stale-session rejection. Repository and projection checks covered batching, malformed ancestry, duplicate labels and target eligibility. |
| `npm test` under Xvfb | 483 plugin tests, 471 Python tests, 25 Python subtests and 17 suite tool tests passed. Pytest reported warnings while cleaning older temporary directories. The focused run above also covered the final picker revisions. |
| `npm run check`, `npm run test:architecture`, and `npm run migration:check` | Passed. The Python graph scanned 114 modules. The injected repository import from the grouping module was rejected by the negative control. The migration registry records the six imported destinations changed here. The suite commands reused the existing Python environment with `UV_NO_SYNC=1` and a writable `UV_CACHE_DIR`. |
| `openspec validate --all --strict` | All 17 discovered specs and changes passed. |
| `./scripts/book.sh build` and both modes of the schema's `helpers/docs-check.py` | Both configured books built and source and rendered link checks passed using cached mdBook 0.5.4 and mdbook-mermaid 0.17.1. Reviewed the full First export section with the unchanged install prerequisites. The new labels and refresh procedure match the exercised desktop flow. |
| Staged architecture and terminology review | The staged implementation map matches the actual picker, transport and generation bindings. A temporary mdBook preview rendered the process definition from the delta's named include and resolved the glossary link to that heading. The live book sources retain their current definition links until integration. |
| Protected source comparison | The before and after SHA-256 lists match for the baseline specs, catalog and protected handbook model, glossary and map sources. The comparison includes file additions and deletions. |

## Earlier verification findings

The first live run exposed Logseq's built-in Library root above ordinary pages. The adapter now uses the observed built-in UUID as the hierarchy boundary. Reused private profiles also exposed Logseq's short-title lookup during fixture creation. The host test now uses distinct fixture titles and passed on a reused isolated profile.

The first suite check and book build encountered a read-only UV cache and an attempted mdBook toolchain download. The reruns used the existing Python environment, a writable UV cache and the locally cached book executables.
