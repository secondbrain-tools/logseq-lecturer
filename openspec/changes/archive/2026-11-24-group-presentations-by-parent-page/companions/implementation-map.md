# Select presentations binding

Publishing's desktop picker drives `NativeSelection.refresh(include_page_ancestry=True)` through `PresentationApp._load_selection` and the session-aware `BackgroundLoader`. `NativeRepository.discover` batches parent and containing-page references through `NativeGateway.query`. It normalizes the page path to UUID/title pairs and recognizes the qualified host's built-in Library root by UUID.

`group_presentations` builds the searchable branches from eligible publication keys and their resolved paths. `PresentationTree` renders collapsible branches and emits leaf keys. `PresentationApp` records them in AppState, and `UiCalls.selected_keys` hands them to existing generation and watcher paths.

The Python architecture checker classifies `app.logseq.presentation_selection` as application logic. The production graph negative control injects a repository import and checks that the dependency is rejected. The repository suite checks batching, invalid ancestry and moves. The Tk suite checks the selection handoff, refresh and stale-session handling. The native release wrapper includes the real Logseq HTTP test for page- and block-based publications.
