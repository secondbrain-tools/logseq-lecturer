# Ordered automatic publication

The desktop worker in `AutoGenerator._run` uses the session supplied by `UiCalls.automatic_session`. `UiCalls.generate_automatic` passes a completion callback through `app.application.generation.generate` to `NativeProcessor.export`. Only a request for both enabled targets with that callback takes the ordered path. Manual Generate and CLI export omit the callback.

`NativeProcessor._export` resolves the Presentation first. `_publish_prepared` calls `OutputLifecycle.publish` with the selected publication adapter. If the Document is already fresh, the run ends. Otherwise the callback records the Presentation result and `UiCalls._refresh_outputs` wakes Preview before refreshing the artifact entry. The worker can defer Document preparation and reuse verified inputs. If the previous Document cannot be retained, the processor retries both targets together under the same job checks.

`GenerationPublisher._begin_locked` checks the first job against the current control record, the host session and cancellation before reserving the Document job. This also applies when the first job reused a Presentation whose manifest identifies an older job. Each publication checks its own authority at commit. A failed Document compilation leaves the first result available.

`test_ui_pipeline.py` checks notification order and verification scope. `test_automatic_publication.py` and `test_generation_publisher.py` cover no-op results, failure, repair and supersession. The browser cases in `preview-status.spec.mjs` use `tests/e2e/auto_preview.py` to pause compilation, check the visible slide and previous PDF, then release Typst and verify that the PDF changes without another frame navigation.
