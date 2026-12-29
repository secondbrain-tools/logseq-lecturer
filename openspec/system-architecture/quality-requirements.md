# Quality requirements

Preserve complete generations on failure, bound compilation, keep runtime independent of Node and sibling checkouts, and verify exact distributed bytes.

Editor qualification compares the same native notes with the plugin absent and active, both in an empty graph and with Lectures elsewhere. It checks Slides separately, including the long-page control deadlines owned by Authoring. Measure typing, movement, renderer work and time to controls independently. Verify the saved text, block identity and nesting after reload. A lost edit remains a failure of the observed editing sequence even when it also occurs in the native control.

Compare opening a note from the initial view with returning from a Lecture. Report slow transitions and outliers separately. Repeat typing immediately after a move and after the editor settles, including a control with both the plugin and the HTTP API disabled. A successful Preview only verifies delivery of the text that Logseq retained.

Check the additional cost of Auto Generate against matching idle and editing periods. Publishing keeps independent change detection and verifies completed output.

## Preview responsiveness

Measure generation, opening an existing deck and the time from an edit to a visible slide separately. A commit can wake [live Preview](runtime.md#following-an-edit-in-preview) before the browser paints the slide. A text-only edit should reuse unchanged resource URLs. A changed stylesheet must appear with the new HTML.

On 2026-12-25, 20 paired fixture runs with an SVG requiring Chromium reduced median unchanged generation from 1.44 s to 0.83 s. The fixture without external media showed no clear improvement. Ten SDK writes on the isolated Linux host took a median of 1,019 ms to become visible. In the 2026-12-20 desktop handler exercise with a substituted browser launcher, the small deck took a median of 1,143 ms to open over 20 runs.

The exploratory targets of one second for a visible edit and 250 ms for opening Preview were retired. These observations establish no latency guarantee for large Lectures or other hosts.
