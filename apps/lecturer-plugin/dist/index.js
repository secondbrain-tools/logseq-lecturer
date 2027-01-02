/* Lecturer 0.11.0. Generated; edit src/ and config/, then npm run build. */
(function() { 'use strict';
  globalThis.__logseqLecturerBuild = {"version":"0.11.0","entry":"dist/index.js","fingerprint":"aca3980d2d789618"};
  document.title = 'Lecturer';
  document.body.innerHTML = "<main id=\"app\">\n  <header><h1>Lecturer</h1><button id=\"close\" aria-label=\"Close Lecturer\">Close</button></header>\n  <p id=\"graph\" class=\"muted\">Connecting to Logseq...</p>\n  <nav aria-label=\"Lecturer sections\" role=\"tablist\">\n    <button data-tab=\"setup\" id=\"tab-setup\" role=\"tab\" aria-controls=\"setup\" aria-selected=\"true\" class=\"active\">Setup</button><button data-tab=\"defaults\" id=\"tab-defaults\" role=\"tab\" aria-controls=\"defaults\" aria-selected=\"false\" tabindex=\"-1\">Start values</button><button data-tab=\"styles\" id=\"tab-styles\" role=\"tab\" aria-controls=\"styles\" aria-selected=\"false\" tabindex=\"-1\">Appearance</button><button data-tab=\"help\" id=\"tab-help\" role=\"tab\" aria-controls=\"help\" aria-selected=\"false\" tabindex=\"-1\">Help</button><button data-tab=\"inspector\" id=\"inspector-tab\" role=\"tab\" aria-controls=\"inspector\" aria-selected=\"false\" tabindex=\"-1\" hidden>Selected node</button>\n  </nav>\n  <section id=\"setup\" class=\"tab active\" role=\"tabpanel\" aria-labelledby=\"tab-setup\">\n    <div id=\"legacy-notice\" class=\"setup-notice\" role=\"status\" hidden><span id=\"legacy-notice-text\"></span><button id=\"open-legacy-conversion\">Review conversion</button></div>\n    <div id=\"setup-status\" class=\"status-card\">\n      <h2 id=\"setup-status-title\" aria-live=\"polite\">Connecting to Logseq...</h2>\n      <p id=\"setup-status-text\" class=\"muted\"></p>\n      <div class=\"actions\"><button id=\"setup-primary\" class=\"primary\" hidden></button><button id=\"setup-secondary\" hidden></button></div>\n      <p id=\"setup-content-note\" class=\"muted\" hidden>Your content stays unchanged.</p>\n      <p id=\"setup-result\" class=\"muted\" role=\"status\" hidden></p>\n      <div id=\"setup-review\" class=\"setup-review\" hidden>\n        <p id=\"setup-review-status\" role=\"status\"></p>\n        <ul id=\"setup-review-lines\"></ul>\n        <p id=\"setup-review-notes\" class=\"muted\" hidden></p>\n        <ul id=\"setup-review-conflicts\" class=\"setup-conflicts\" hidden></ul>\n        <p id=\"setup-review-safe\" class=\"muted\" hidden>Existing content is not modified.</p>\n        <details id=\"setup-review-details\" hidden><summary>Show details</summary><pre id=\"setup-review-report\"></pre></details>\n        <p id=\"setup-backup-note\" class=\"warning-text\" hidden>Back up your graph before you continue.</p>\n        <div class=\"actions\"><button id=\"confirm-install\" class=\"primary\" hidden>Update now</button><button id=\"review-again\" hidden>Review again</button><button id=\"review-verify\" hidden>Check installation</button><button id=\"cancel-review\">Cancel</button></div>\n      </div>\n      <div id=\"install-progress\" hidden>\n        <p id=\"install-progress-status\" role=\"status\"></p>\n        <progress id=\"install-progress-bar\" aria-label=\"Installation progress\" value=\"0\"></progress>\n        <p id=\"install-progress-step\"></p>\n        <p id=\"install-progress-note\" role=\"status\"></p>\n      </div>\n    </div>\n    <details id=\"setup-options\" class=\"setup-section\"><summary>Options <span id=\"options-changed\" class=\"muted\" hidden>(changed)</span></summary>\n      <label class=\"check\"><input id=\"reset-names\" type=\"checkbox\">Restore renamed tags to their default names</label>\n      <label class=\"check\"><input id=\"hide-empty-lecturer\" type=\"checkbox\" checked>Hide empty Lecturer fields in Logseq</label>\n      <div class=\"actions\"><button id=\"apply-options\">Review and apply</button></div>\n    </details>\n    <details id=\"setup-maintenance\" class=\"setup-section\"><summary>Maintenance</summary>\n      <div class=\"actions\"><button id=\"verify-schema\">Check installation</button><button id=\"hide-empty-fields\">Apply hide-empty setting only</button></div>\n      <p class=\"muted\">Checking reads the graph and changes nothing. The hide-empty button reapplies the Options setting to Logseq's display without reinstalling tags.</p>\n      <p id=\"maintenance-result\" class=\"action-result\" role=\"status\" hidden></p>\n      <details id=\"rename-prefix\" class=\"migration-panel\"><summary>Rename tag prefix</summary>\n        <p class=\"muted\">Current prefix: <code id=\"current-prefix\">ll.</code>. Tag assignments and links follow the rename; text that only mentions an old tag title does not.</p>\n        <label for=\"prefix\">New prefix</label><input id=\"prefix\" value=\"ll.\" maxlength=\"33\" placeholder=\"pub.\" aria-describedby=\"prefix-error prefix-example-line\">\n        <p id=\"prefix-example-line\" class=\"muted\">Tags will look like <code id=\"prefix-example\">#ll.Slide</code>.</p>\n        <p id=\"prefix-error\" class=\"field-error\" role=\"alert\" hidden></p>\n        <div class=\"actions\"><button id=\"review-rename\">Review rename</button></div>\n      </details>\n      <details id=\"visibility-migration\" class=\"migration-panel\"><summary>Convert legacy visibility values</summary>\n        <p class=\"muted\">Preview finds old Presentation/Document visibility values without changing them.</p>\n        <details class=\"more\"><summary>How this works</summary><p class=\"muted\">Apply converts only unambiguous values and keeps a local backup record.</p></details>\n        <div class=\"actions\"><button id=\"preview-visibility\">Preview conversion</button><button id=\"save-migration\">Save conversion report</button></div>\n        <p id=\"migration-status\" class=\"action-result\" role=\"status\">No preview yet.</p><div id=\"migration-review\" class=\"actions\"></div>\n        <label class=\"check\"><input type=\"checkbox\" id=\"migration-backup\">I have backed up this graph. Local records do not replace a graph backup.</label>\n        <div class=\"actions\"><button id=\"apply-visibility\" disabled aria-describedby=\"apply-visibility-guard\">Apply exact conversions</button></div>\n        <p id=\"apply-visibility-guard\" class=\"muted\">Run Preview conversion and confirm the backup first.</p>\n      </details>\n      <details id=\"uninstall-panel\" class=\"danger\"><summary>Remove Lecturer from this graph</summary>\n        <p class=\"warning-text\">Back up your graph first. Removal deletes only unused Lecturer tags and fields and refuses while content still uses them.</p>\n        <p class=\"muted\">Disabling the plugin instead leaves your content intact.</p>\n        <div class=\"actions\"><button id=\"preview-uninstall\">Check what blocks removal</button></div>\n        <p id=\"uninstall-check-result\" class=\"action-result\" role=\"status\" hidden></p>\n        <label for=\"confirm-uninstall\">Type <code>UNINSTALL</code> to confirm</label><input id=\"confirm-uninstall\" autocomplete=\"off\" spellcheck=\"false\" aria-describedby=\"uninstall-guard\">\n        <div class=\"actions\"><button id=\"uninstall\" class=\"destructive\" disabled>Remove unused Lecturer tags and fields</button></div>\n        <p id=\"uninstall-guard\" class=\"muted\">Enabled once the confirmation matches exactly.</p>\n      </details>\n      <p id=\"uninstall-result\" class=\"action-result\" role=\"status\" hidden></p>\n    </details>\n  </section>\n  <section id=\"defaults\" class=\"tab\" role=\"tabpanel\" aria-labelledby=\"tab-defaults\">\n    <div class=\"section-heading\"><h2>Start values</h2><button class=\"link-button help-link\" data-help=\"help-start-values\">Help</button></div>\n    <p>Choose the values a newly added tag starts with. Existing content is never backfilled.</p>\n    <details class=\"more\"><summary>How this works</summary>\n      <p class=\"muted\">Only missing values on newly added tags are initialized while the plugin is active. Saving these preferences never backfills existing content.</p>\n      <p class=\"muted\">Preferences are scoped to the current graph and stored in this plugin's settings, not a synced graph profile. An explicit Structure start value also updates its native Logseq default. The Block type field follows the actual tag and cannot be a separate default.</p>\n    </details>\n    <div class=\"defaults-toolbar\">\n      <div><label for=\"defaults-tag\">Content type</label><select id=\"defaults-tag\"></select></div>\n      <label class=\"check\"><input type=\"checkbox\" id=\"defaults-only-set\">Only fields with a start value</label>\n    </div>\n    <div id=\"defaults-fields\"></div>\n    <p id=\"defaults-empty\" class=\"muted\" hidden>No field of this content type has its own start value. Clear the filter to set one.</p>\n    <div class=\"sticky-actions\">\n      <p id=\"defaults-status\" class=\"muted\" role=\"status\"></p>\n      <div class=\"actions\"><button id=\"save-defaults\" class=\"primary\" aria-keyshortcuts=\"Control+S Meta+S\">Save start values</button><button id=\"reload-defaults\">Discard changes and reload</button></div>\n    </div>\n  </section>\n  <section id=\"inspector\" class=\"tab\" role=\"tabpanel\" aria-labelledby=\"inspector-tab\">\n    <h2>Selected node</h2><p id=\"selected-title\">Use the Lecturer block context menu or select a block and open this panel.</p>\n    <button id=\"refresh-selection\">Use current Logseq selection</button>\n    <div id=\"tag-picker\"></div><div id=\"property-editor\"></div>\n  </section>\n  <section id=\"styles\" class=\"tab\" role=\"tabpanel\" aria-labelledby=\"tab-styles\">\n    <div class=\"section-heading\"><h2>Appearance</h2><button class=\"link-button help-link\" data-help=\"help-appearance\">Help</button></div>\n    <p id=\"theme-status\" class=\"muted\">Connecting to the Logseq theme...</p>\n    <div class=\"appearance-controls\">\n      <h3>In the outline <span class=\"muted applies-now\">Applies immediately</span></h3>\n      <label class=\"check\"><input type=\"checkbox\" id=\"inline-controls\" checked>Inline Lecturer controls</label>\n      <p class=\"muted check-help\">Show Lecturer's fields and menu directly on tagged blocks.</p>\n      <label class=\"check\"><input type=\"checkbox\" id=\"compact-native-controls\" checked>Hide redundant native property controls</label>\n      <p class=\"muted check-help\">Hide Logseq's own controls for fields Lecturer already shows. Use the three-dot menu / Native fields to add any Logseq property.</p>\n      <details class=\"more\"><summary>How this works</summary><p class=\"muted\">Only on verified Lecturer nodes. Page and Root are the default structural exceptions. Other tags, unrelated fields, expanded native sections and unknown markup stay accessible.</p></details>\n      <details class=\"native-structural-config\">\n        <summary>Structural tag allowlist</summary>\n        <p class=\"muted\">Recognize basic Logseq type tags without treating them as unrelated content tags.</p>\n        <details class=\"more\"><summary>How this works</summary><p class=\"muted\">Exact built-in identifiers only; never display names or wildcards. Their attached fields and parents are still checked. Custom fields, unknown tags, expanded sections and Native fields remain protected.</p></details>\n        <label for=\"native-structural-tags\">Allowed structural tags</label>\n        <textarea id=\"native-structural-tags\" rows=\"3\" spellcheck=\"false\" aria-describedby=\"native-structural-help\"></textarea>\n        <p id=\"native-structural-help\" class=\"muted\">One identifier per line, for example logseq.class/Page. Include logseq.class/Root for the native parent. An empty list restores strict classification. Saved locally for this plugin installation, not to the graph.</p>\n        <div class=\"actions\"><button id=\"apply-native-structural-tags\">Save structural tags</button><button id=\"reset-native-structural-tags\">Restore Page + Root</button><span id=\"native-structural-dirty\" class=\"dirty-mark\" hidden>Unsaved changes</span></div>\n        <p id=\"native-structural-status\" class=\"muted\" aria-live=\"polite\"></p>\n      </details>\n      <label for=\"outline-mode\">Default outline view</label>\n      <select id=\"outline-mode\"><option value=\"auto\">Automatic - edit new tags, then compact</option><option value=\"minimal\">Minimal - stored values only</option><option value=\"edit\">Edit - show form fields</option></select>\n      <p class=\"muted\">Automatic opens fields after tagging and collapses clean forms when you move to another block.</p>\n      <details class=\"more\"><summary>How this works</summary><p class=\"muted\">Automatic opens fields after tagging without taking the text cursor. Moving to another block collapses clean forms. Dirty, saving or failed forms stay open. The pencil and three-dot menu remain available. Inactive or unset values stay out of the minimal view. Text drafts are kept until saved or explicitly discarded.</p></details>\n      <h3>Editor styles <span class=\"muted applies-now\">Applies immediately</span></h3>\n      <label class=\"check\"><input type=\"checkbox\" id=\"enable-styles\" checked>Enable tag-based editor styles</label>\n      <label class=\"check\"><input type=\"checkbox\" id=\"show-labels\" checked>Show concept labels</label>\n      <p class=\"muted check-help\">Label tagged blocks with their type, such as Slide or Question.</p>\n      <p id=\"style-status\" class=\"muted\"></p>\n    </div>\n    <h3>Style configuration</h3>\n    <p class=\"muted\">Edit the JSON below or <code>config/styles.js</code>. It controls the Logseq editor only, not Reveal.js or Typst.</p>\n    <details class=\"more\"><summary>How this works</summary><p class=\"muted\">Tag keys and property choice keys are stable machine keys, not display labels. Conditional styling reads local stored values, not an export/profile inheritance cascade.</p></details>\n    <details id=\"style-keys\" class=\"more\"><summary>Tag and choice keys</summary><div id=\"style-key-list\" class=\"key-list\"></div></details>\n    <textarea id=\"styles-json\" spellcheck=\"false\" aria-label=\"Style configuration JSON\" aria-describedby=\"styles-error\" aria-keyshortcuts=\"Control+Enter Meta+Enter\"></textarea>\n    <p id=\"styles-error\" class=\"field-error\" role=\"alert\" hidden></p>\n    <div class=\"actions\"><button id=\"apply-styles\" class=\"primary\">Validate and apply styles</button><button id=\"reset-styles\">Restore shipped styles</button><button id=\"undo-reset-styles\" hidden>Undo restore</button><span id=\"styles-dirty\" class=\"dirty-mark\" hidden>Unsaved changes</span></div>\n    <p id=\"styles-result\" class=\"action-result\" role=\"status\" hidden></p>\n  </section>\n  <section id=\"help\" class=\"tab\" role=\"tabpanel\" aria-labelledby=\"tab-help\">\n    <h2>Help</h2>\n    <details id=\"catalogue-panel\" class=\"setup-section\"><summary>Tag catalogue</summary>\n      <p class=\"muted\">Parent tags express <em>is a kind of</em>, not outline nesting. Click a tag to open its page.</p>\n      <div id=\"catalogue-tree\"></div>\n    </details>\n    <h3>Get started</h3>\n    <ol class=\"task-list\">\n      <li>Install the tags in <strong>Setup</strong> with <strong>Review and install</strong>.</li>\n      <li>Tag a page as a Lecture, then tag its blocks as slides, chapters or other content types.</li>\n      <li>Use the pencil or three-dot menu on a tagged block to set its fields.</li>\n    </ol>\n    <h3 id=\"help-content\">Content and design</h3>\n    <p>Choose a content type, a View for its appearance and an optional Tone. Layout arranges direct children, so groups can describe nested layouts. Transitions, reveal steps and sequences have their own controls.</p>\n    <p>Images and code are recognized from block content. Use + to reveal their fields, table options, captions and source settings. Inactive values remain stored. Common settings and presentation/document overrides are separate; Layout keeps its presentation scope.</p>\n    <p>Use Property actions / Preview preset to stage a warning, comparison or other preset, then save the displayed changes. Existing Callout, Question and Exercise tags remain supported for compatibility. New hints use View and Tone.</p>\n    <p>Ordinary text needs no special tag. LectureGroup collects references to Lectures for batch generation. OutputNote and Callout have different meanings.</p>\n    <h3 id=\"help-start-values\">Start values</h3>\n    <p>Start values fill missing fields when you add a Lecturer tag. Choose <strong>No start value</strong> to leave a field empty, or set a custom value per content type.</p>\n    <h3 id=\"help-appearance\">Appearance</h3>\n    <p>Outline settings change how Lecturer controls appear in Logseq. Editor styles color and label tagged blocks in the editor; they do not change exported output.</p>\n    <details class=\"more\"><summary>For plugin maintainers</summary>\n      <dl><dt>config/schema.js</dt><dd>Tag hierarchy, descriptions, contexts, fields, datatypes and native choices.</dd><dt>config/styles.js</dt><dd>Per-tag frames, labels, priorities and property-based variants.</dd><dt>src/api.js</dt><dd>All host API and DB serialization assumptions.</dd><dt>src/installer.js</dt><dd>Preflight, stable ownership, installation and guarded removal.</dd><dt>src/style-engine.js</dt><dd>Condition matching and UUID-targeted CSS generation.</dd></dl>\n      <p>Add a tag with a new permanent key, a name, parents and fields; add an optional style entry under that key. Rebuild, reload the plugin and run Review and install in Setup.</p>\n      <p>See README.md and docs/ARCHITECTURE.md for examples, migration notes and the live-host test checklist.</p>\n      <p class=\"note\">This is an authoring extension, not the Lecturer app. Schema ownership differs from the earlier Python HTTP demo; no silent adoption is performed.</p>\n    </details>\n    <h3>Troubleshooting</h3>\n    <p class=\"muted\">Diagnostics explains which native controls are hidden and shows the start-up report.</p>\n    <div class=\"actions\"><button id=\"help-diagnostics\">Open diagnostics</button></div>\n  </section>\n  <section id=\"diagnostics\" class=\"tab\" aria-labelledby=\"diagnostics-title\">\n    <div class=\"section-heading\"><h2 id=\"diagnostics-title\">Diagnostics</h2><button id=\"diagnostics-back\" class=\"small\">Back</button></div>\n    <p id=\"build-identity\" class=\"muted\"></p>\n    <h3>Native controls</h3>\n    <p>Explain why Add property and hidden-property controls are retained or suppressed. This inspection changes nothing.</p>\n    <details class=\"more\"><summary>How this works</summary><p class=\"muted\">This on-demand inspection keeps the existing hiding policy, native disclosure state, drafts and graph values unchanged. The page-title hover action is not modified.</p></details>\n    <div class=\"actions\"><button id=\"diagnose-native-controls\">Diagnose native controls</button><button id=\"copy-native-diagnostics\" disabled>Copy native report</button><button id=\"save-native-diagnostics\" disabled>Save native report</button></div>\n    <p id=\"native-diagnostics-status\" class=\"muted\" role=\"status\">Inspects up to 25 currently mounted Lecturer surfaces. Use a block's three-dot menu for that exact surface.</p>\n    <p class=\"muted\">The native report includes node UUIDs and tag/property identifiers, which may contain custom names. It omits page text, field values and raw DOM. Review before sharing. Copy report below includes the wider existing operation history.</p>\n    <pre id=\"native-diagnostics-report\" aria-live=\"polite\">No native-control snapshot collected yet.</pre>\n    <h3>Start-up</h3>\n    <p>The report can contain schema titles, graph identifiers and node UUIDs. Migration exports include old property values. Review reports before sharing.</p>\n    <button id=\"retry-graph\">Retry graph connection</button>\n    <pre id=\"startup-diagnostics\"></pre>\n  </section>\n  <section class=\"log-area\" aria-label=\"Operation report\">\n    <div class=\"log-heading\">\n      <button id=\"toggle-report\" class=\"disclosure\" aria-expanded=\"false\" aria-controls=\"report-body\"><span class=\"disclosure-mark\" aria-hidden=\"true\"></span>Operation report</button>\n      <span id=\"report-latest\" class=\"report-latest muted\"></span>\n      <div class=\"report-buttons\"><button id=\"copy-report\" class=\"small\">Copy report</button><button id=\"save-report\" class=\"small\">Save report</button></div>\n    </div>\n    <div id=\"report-body\" hidden><p class=\"muted\">Operation history is appended, not replaced by errors. Use Clear history to reset it. Local history is capped at 512 KiB.</p><pre id=\"report\">Starting Lecturer...</pre><div class=\"actions\"><button id=\"clear-report\" class=\"small\">Clear history</button></div></div>\n  </section>\n  <footer class=\"panel-footer\"><span id=\"loaded-build\">Loading version...</span><button id=\"footer-diagnostics\" class=\"link-button\">Diagnostics</button></footer>\n</main>\n<!-- Source template. Load package.json via Logseq, which runs the built dist/index.js. -->";
  const css = document.createElement('style'); css.textContent = "/* Panel roles follow host theme tokens copied by ThemeBridge. No custom.css edits. */\n:root,#app{\n --ll-panel-bg:var(--ll-ui-bg,Canvas);\n --ll-panel-surface:var(--ll-ui-surface,color-mix(in srgb,CanvasText 4%,Canvas));\n --ll-panel-text:var(--ll-ui-text,CanvasText);\n --ll-panel-muted:var(--ll-ui-muted,color-mix(in srgb,CanvasText 62%,Canvas));\n --ll-panel-border:var(--ll-ui-border,color-mix(in srgb,CanvasText 20%,Canvas));\n --ll-panel-accent:var(--ll-ui-accent,LinkText);\n --ll-panel-hover:var(--ll-ui-hover,color-mix(in srgb,CanvasText 7%,Canvas));\n --ll-panel-danger:var(--ll-ui-danger,FireBrick);\n font-family:var(--ll-ui-font,system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif);\n color:var(--ll-panel-text);background:var(--ll-panel-bg);color-scheme:inherit\n}\n:root{font-size:var(--ll-ui-root-size,16px)}\n[data-ll-theme=dark]{color-scheme:dark}[data-ll-theme=light]{color-scheme:light}\n/* Sizes follow Logseq's own UI chrome (Tailwind/shui scale on a 16px root):\n   text-sm body, text-xs meta, h-8 controls, h-6 compact controls. */\n:root,#app{\n --ll-fs-xs:.75rem;--ll-fs-sm:.8125rem;--ll-fs-md:.875rem;--ll-fs-lg:1rem;--ll-fs-xl:1.125rem;\n --ll-control-h:2rem;--ll-control-h-sm:1.5rem;--ll-radius:var(--ll-ui-radius,6px)\n}\n*{box-sizing:border-box}\nbody{margin:0;background:var(--ll-panel-bg);color:var(--ll-panel-text);font-family:var(--ll-ui-font,system-ui,sans-serif);font-size:var(--ll-fs-md);line-height:1.5;-webkit-font-smoothing:antialiased}\n::selection{background:color-mix(in srgb,var(--ll-panel-accent) 28%,transparent)}\nmain{padding:16px 20px 20px;max-width:960px;margin:auto}\nheader{display:flex;align-items:center;justify-content:space-between;gap:16px}\nh1{font-size:var(--ll-fs-xl);font-weight:600;margin:0;letter-spacing:-.005em}\nh2{font-size:var(--ll-fs-lg);font-weight:600;margin:0 0 6px}\nh3{font-size:var(--ll-fs-md);font-weight:600;margin:20px 0 6px}\np{line-height:1.55;margin:8px 0;max-width:72ch}\nnav{display:flex;gap:2px;align-items:flex-end;border-bottom:1px solid var(--ll-panel-border);margin:10px 0 16px;overflow-x:auto;scrollbar-width:none}nav::-webkit-scrollbar{display:none}nav button{flex:none;white-space:nowrap}\nnav button{border:0;border-bottom:2px solid transparent;border-radius:0;background:none;color:var(--ll-panel-muted);padding:8px 10px 7px;margin-bottom:-1px;font-weight:500}\nnav button:hover{background:none;color:var(--ll-panel-text)}\nnav button.active,nav button.active:hover{background:none;color:var(--ll-panel-text);border-bottom-color:var(--ll-panel-accent);filter:none}\nbutton{padding:5px 12px;border:1px solid var(--ll-panel-border);background:var(--ll-panel-surface);color:var(--ll-panel-text);border-radius:var(--ll-radius);cursor:pointer;font:inherit;font-size:var(--ll-fs-md);font-weight:500;line-height:20px;vertical-align:middle;transition:background-color .15s ease-out,border-color .15s ease-out,color .15s ease-out}\nbutton:hover{background:var(--ll-panel-hover)}\nbutton:active{filter:brightness(.97)}\nbutton:disabled{opacity:.5;cursor:not-allowed}\nbutton.small{padding:2px 8px;line-height:18px;font-size:var(--ll-fs-xs)}\nbutton.primary{background:var(--ll-panel-accent);color:var(--ll-panel-bg);border-color:var(--ll-panel-accent)}\nbutton.destructive{border-color:var(--ll-panel-danger);color:var(--ll-panel-danger)}\n#close{background:none;border-color:transparent;color:var(--ll-panel-muted)}#close:hover{background:var(--ll-panel-hover);color:var(--ll-panel-text)}\nlabel{display:block;font-weight:500;font-size:var(--ll-fs-md);margin:14px 0 6px}\ninput:not([type=checkbox]),textarea,select{display:block;width:100%;font:inherit;font-size:var(--ll-fs-md);min-height:var(--ll-control-h);padding:5px 10px;border:1px solid var(--ll-panel-border);border-radius:var(--ll-radius);background:var(--ll-panel-bg);color:var(--ll-panel-text)}\n#prefix{max-width:240px}\ninput[type=checkbox]{margin:0 8px 0 0;width:14px;height:14px;flex:none}\n.check{font-weight:400;display:flex;gap:2px;align-items:center;margin:10px 0}\ntextarea{min-height:340px;font-family:ui-monospace,monospace;font-size:var(--ll-fs-xs);line-height:1.5;tab-size:2;padding:8px 10px}\n.actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0}\n.tab{display:none}.tab.active{display:block}\n.muted{color:var(--ll-panel-muted);font-size:var(--ll-fs-sm)}\n.note{background:var(--ll-panel-surface);padding:10px 12px;border:1px solid var(--ll-panel-border);border-radius:var(--ll-radius);font-size:var(--ll-fs-sm)}\n.danger{margin:16px 0;border:1px solid color-mix(in srgb,var(--ll-panel-danger) 40%,var(--ll-panel-border));border-radius:var(--ll-radius);padding:12px 14px}\nsummary{cursor:pointer;font-weight:500;color:var(--ll-panel-text);padding:2px 0}\nsummary:hover{color:var(--ll-panel-accent)}\n.danger>summary{color:var(--ll-panel-danger)}\ncode{font-family:ui-monospace,monospace;font-size:.92em}\n.log-area{border-top:1px solid var(--ll-panel-border);margin-top:20px;padding-top:8px}\n.log-heading{display:flex;align-items:center;gap:8px;min-width:0}\npre{white-space:pre-wrap;overflow-wrap:anywhere;font-family:ui-monospace,monospace;font-size:var(--ll-fs-xs);line-height:1.5;max-height:260px;overflow:auto;padding:10px 12px;background:var(--ll-panel-surface);border:1px solid var(--ll-panel-border);border-radius:var(--ll-radius)}\n.tag-entry{border-inline-start:1px solid var(--ll-panel-border);padding:8px 0 8px 14px;margin:4px 0}.tag-entry button{text-align:left;font-weight:600}.tag-entry p{margin:4px 0}.tag-entry .fields{font-size:var(--ll-fs-xs);color:var(--ll-panel-muted)}\n.base-badge{font-size:10px;text-transform:uppercase;margin-left:8px;letter-spacing:.06em;color:var(--ll-panel-muted)}\n.field-row{padding:12px 0;border-bottom:1px solid var(--ll-panel-border)}\n.field-actions{display:flex;align-items:center;gap:8px;margin-top:8px}.field-actions button{padding:2px 8px;line-height:18px;font-size:var(--ll-fs-xs)}\n.tag-choices{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.tag-choices .suggested{border-color:var(--ll-panel-accent);box-shadow:inset 0 0 0 1px var(--ll-panel-accent)}.tag-choices .applied{background:var(--ll-panel-accent);color:var(--ll-panel-bg)}\ndt{font-family:ui-monospace,monospace;font-size:var(--ll-fs-sm);margin-top:12px;font-weight:600}dd{margin:4px 0;line-height:1.45}\nselect[multiple]{min-height:100px}\n.field-note{font-size:var(--ll-fs-xs);color:var(--ll-panel-muted);margin-top:4px}\nbutton:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid var(--ll-panel-accent);outline-offset:2px}\n@media (prefers-reduced-motion:reduce){button{transition:none}}\n\n.report-buttons{display:flex;gap:4px;flex:none;margin-inline-start:auto}#report{max-height:420px;margin-top:4px}#report-body>.muted{margin:6px 0}\nbutton.disclosure{display:inline-flex;align-items:center;border:0;background:none;padding:2px 6px 2px 0;gap:6px;font-weight:500;flex:none}button.disclosure:hover{background:var(--ll-panel-hover)}\n.disclosure-mark{width:0;height:0;border-block:4.5px solid transparent;border-inline-start:7px solid currentColor;margin-inline-end:-1px;transition:transform .15s ease-out}\nbutton.disclosure[aria-expanded=true] .disclosure-mark{transform:rotate(90deg)}\n.report-latest{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:var(--ll-fs-xs)}\n\n#install-progress{max-inline-size:42rem;margin-block:12px 18px}\n#install-progress p{margin:0;overflow-wrap:anywhere}\n#install-progress-status{font-weight:600}\n#install-progress-bar{display:block;inline-size:100%;block-size:1rem;margin-block-start:4px;accent-color:var(--ll-panel-accent)}\n#install-progress-step,#install-progress-note{font-size:.93rem}\n#install-progress-step:not(:empty),#install-progress-note:not(:empty){margin-block-start:5px}\n\n[hidden]{display:none!important}.field-group{border:1px solid var(--ll-panel-border);border-radius:var(--ll-radius);padding:10px 14px;margin:12px 0}.field-group>h3{margin:0;font-size:var(--ll-fs-md)}.field-group>summary,.migration-panel>summary{cursor:pointer;color:var(--ll-panel-text);font-weight:500}.field-group .field-row:last-child{border-bottom:0}.type-selector{padding:15px;background:var(--ll-panel-surface);border:1px solid var(--ll-panel-border);border-radius:var(--ll-ui-radius,8px)}.type-selector>button{margin-top:12px}.type-selector>label{margin-top:0}.migration-panel{padding:12px 14px;border:1px solid var(--ll-panel-border);border-radius:var(--ll-ui-radius,8px);margin:20px 0}.field-note{line-height:1.5}\n\n.other-types{margin:15px 0}.other-types>summary{color:var(--ll-panel-muted);font-size:var(--ll-fs-sm);cursor:pointer}\n\nbutton.primary:hover{filter:brightness(.95);background:var(--ll-panel-accent)}\ninput,select,textarea{accent-color:var(--ll-panel-accent);color-scheme:inherit}\npre,code{font-family:var(--ls-font-family-code,ui-monospace,monospace)}\n#app .appearance-controls{max-width:520px;margin-bottom:18px}#app .appearance-controls select{max-width:320px}\n@media(max-width:560px){main{padding:12px 16px 16px}nav button{padding:8px 8px 7px}header{gap:10px}.field-group{padding:12px}.log-heading{flex-wrap:wrap}.report-latest{order:2;flex-basis:100%}.report-buttons{order:3;margin-inline-start:0}}\n\n/* Start-value preferences reuse the panel theme. */\n.default-row{padding:10px 0;border-bottom:1px solid var(--ll-panel-border);display:grid;grid-template-columns:minmax(120px,1fr) minmax(210px,2fr);gap:6px 16px;align-items:start}.default-row label{margin:8px 0}.default-row .default-value,.default-row .muted{grid-column:2}.default-row .muted{margin:2px 0 10px}.default-row [hidden]{display:none!important}@media(max-width:620px){.default-row{display:block}.default-row label{margin-top:12px}.default-value{margin-top:8px}}\n/* Shared property indicators: monochrome, theme-inherited, no icon font. */\n.ll-property-label{display:flex;align-items:center;gap:5px}\n.ll-property-glyph{width:1em;height:1em;flex:none;display:inline-block;vertical-align:middle;color:inherit;pointer-events:none}\n\n/* Exact structural-tag exceptions: keep the local list compact and themed. */\n#app .native-structural-config{margin:12px 0;padding:10px;border:1px solid var(--ll-panel-border);border-radius:var(--ll-radius)}#app .native-structural-config summary{color:var(--ll-panel-text)}#app #native-structural-tags{min-height:82px;max-height:240px}\n/* Property help uses native disclosure for keyboard and touch access. */\n/* Inspector menus live in the plugin iframe, independently of outline styles. */\n:root,#property-editor{\n --ll-c-bg:var(--ll-panel-bg);--ll-c-text:var(--ll-panel-text);\n --ll-c-muted:var(--ll-panel-muted);--ll-c-border:var(--ll-panel-border);\n --ll-c-hover:var(--ll-panel-hover);--ll-c-focus:var(--ll-panel-accent);\n --ll-c-popover:var(--ll-panel-surface);--ll-c-popover-text:var(--ll-panel-text);\n --ll-c-radius:var(--ll-ui-radius,6px)\n}\n.ll-outline-menu{position:fixed;z-index:2147483000;max-width:calc(100vw - 12px);max-height:calc(100vh - 12px);overflow:auto;padding:7px;border:1px solid var(--ll-c-border);border-radius:var(--ll-c-radius);background:var(--ll-c-popover);color:var(--ll-c-popover-text)}\n.ll-property-picker{width:310px}\n.ll-property-picker input{margin:0 0 5px}\n.ll-property-picker button{display:block;width:100%;text-align:start;padding:6px 10px;border:0;background:transparent}\n.ll-property-picker button:hover{background:var(--ll-c-hover)}\n.ll-property-picker .ll-picker-group,.ll-property-picker .ll-picker-status{padding:7px 8px;color:var(--ll-c-muted)}\n.ll-property-picker .ll-picker-hint{display:block;margin:2px 0 0 20px;color:var(--ll-c-muted)}\n.ll-picker-intro{padding:3px 6px 6px}\n.ll-document-fallback{margin:8px 0;font-size:13px;line-height:1.5;color:var(--ll-panel-text);overflow-wrap:anywhere}\n.ll-document-fallback strong{display:block}\nheader{margin-bottom:4px}.status-card{border:1px solid var(--ll-panel-border);border-radius:var(--ll-radius);padding:14px 16px;margin:0 0 12px}.status-card h2{margin:0 0 2px;font-size:var(--ll-fs-lg)}.status-card p{margin:4px 0}.status-card .actions{margin:12px 0 4px}\n.setup-section{border-top:1px solid var(--ll-panel-border);padding:8px 0}.setup-section>summary,#setup-maintenance details>summary{color:var(--ll-panel-text)}#setup-maintenance .danger>summary{color:var(--ll-panel-danger)}\n.setup-review{margin-top:12px;padding:12px 14px;background:var(--ll-panel-surface);border-radius:var(--ll-ui-radius,6px)}.setup-review ul{margin:6px 0;padding-inline-start:20px;line-height:1.7}.setup-conflicts{color:var(--ll-panel-danger)}\n.setup-notice{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 12px;margin:0 0 12px;border:1px solid color-mix(in srgb,var(--ll-panel-accent) 35%,var(--ll-panel-border));background:color-mix(in srgb,var(--ll-panel-accent) 6%,var(--ll-panel-bg));border-radius:var(--ll-radius);font-size:var(--ll-fs-sm)}\n.panel-footer{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:12px;padding-top:8px;border-top:1px solid var(--ll-panel-border);font-size:var(--ll-fs-xs);color:var(--ll-panel-muted)}.panel-footer #loaded-build{font-family:ui-monospace,monospace}.link-button{border:0;background:none;padding:0;min-height:0;color:var(--ll-panel-accent);text-decoration:underline;text-underline-offset:2px;font-size:var(--ll-fs-xs)}.link-button:hover{background:none}\n.setup-review summary{color:var(--ll-panel-text);font-weight:500;font-size:var(--ll-fs-sm)}\n.field-error{color:var(--ll-panel-danger);font-size:var(--ll-fs-sm);margin:4px 0}\n\n/* Outcomes, warnings and progressive disclosure. */\n.action-result{margin:8px 0;padding:8px 12px;border:1px solid var(--ll-panel-border);border-radius:var(--ll-radius);background:var(--ll-panel-surface);font-size:var(--ll-fs-sm);color:var(--ll-panel-text)}\n.action-result.failed{border-color:color-mix(in srgb,var(--ll-panel-danger) 45%,var(--ll-panel-border));color:var(--ll-panel-danger)}\n#defaults-status.failed{color:var(--ll-panel-danger)}\n.warning-text{font-size:var(--ll-fs-sm);font-weight:500;color:var(--ll-panel-text)}\ndetails.more{margin:4px 0 10px}details.more>summary{font-size:var(--ll-fs-sm);font-weight:400;color:var(--ll-panel-muted)}details.more>summary:hover{color:var(--ll-panel-accent)}details.more[open]>summary{margin-bottom:2px}\n.section-heading{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.section-heading h2{margin-bottom:6px}\n.applies-now{font-size:var(--ll-fs-xs);font-weight:400;margin-inline-start:6px}\n#app .appearance-controls h3:first-child{margin-top:12px}\n.check-help{margin:-6px 0 10px 22px}\n.dirty-mark{font-size:var(--ll-fs-xs);color:var(--ll-panel-muted)}\n.dirty-mark::before{content:\"\";display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--ll-panel-accent);margin-inline-end:6px;vertical-align:middle}\n.defaults-toolbar{display:flex;flex-wrap:wrap;align-items:end;gap:8px 20px}.defaults-toolbar>div{flex:1 1 240px;max-width:360px}.defaults-toolbar .check{margin:0 0 6px}\n.sticky-actions{position:sticky;bottom:0;z-index:1;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 16px;margin-top:8px;padding:8px 0;background:var(--ll-panel-bg);border-top:1px solid var(--ll-panel-border)}.sticky-actions .actions{margin:0}.sticky-actions p{margin:0}\n.task-list{padding-inline-start:20px;margin:6px 0 12px;line-height:1.6;max-width:72ch}\n.key-list{max-height:220px;overflow:auto;font-size:var(--ll-fs-sm);padding:4px 0}.key-row{padding:2px 0}\n#diagnostics-back{flex:none}\n"; document.head.appendChild(css);
  const modules = {
"src/main.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const browser_fields_js_1 = require("./browser-fields.js");
const refresh_scope_js_1 = require("./refresh-scope.js");
const change_notice_js_1 = require("./change-notice.js");
const ribbon_saves_js_1 = require("./ribbon-saves.js");
const structure_actions_js_1 = require("./structure-actions.js");
const ribbon_text_input_js_1 = require("./ribbon-text-input.js");
const formatting_presentation_js_1 = require("./formatting-presentation.js");
const ribbon_model_js_1 = require("./ribbon-model.js");
const ribbon_view_js_1 = require("./ribbon-view.js");
const ribbon_linking_js_1 = require("./ribbon-linking.js");
const property_picker_js_1 = require("./property-picker.js");
const native_structural_tags_js_1 = require("./native-structural-tags.js");
const native_controls_js_1 = require("../config/native-controls.js");
const native_diagnostics_js_1 = require("./native-diagnostics.js");
const property_glyph_js_1 = require("./property-glyph.js");
const default_settings_js_1 = require("./default-settings.js");
const defaults_ui_js_1 = require("./defaults-ui.js");
const theme_js_1 = require("./theme.js");
const appearance_js_1 = require("../config/appearance.js");
const outline_controls_js_1 = require("./outline-controls.js");
const authoring_controller_js_1 = require("./authoring-controller.js");
const authoring_defaults_js_1 = require("./authoring-defaults.js");
const native_type_js_1 = require("./native-type.js");
const publication_metadata_js_1 = require("./publication-metadata.js");
const visibility_js_1 = require("./visibility.js");
const tag_selector_js_1 = require("./tag-selector.js");
const field_ui_js_1 = require("./field-ui.js");
const property_help_js_1 = require("./property-help.js");
const content_context_js_1 = require("./content-context.js");
const authoring_contract_js_1 = require("./authoring-contract.js");
const authoring_scope_js_1 = require("./authoring-scope.js");
const authoring_presets_js_1 = require("./authoring-presets.js");
const outline_fields_js_1 = require("./outline-fields.js");
const artifact_list_control_js_1 = require("./artifact-list-control.js");
const app_component_display_js_1 = require("./app-component-display.js");
const report_js_1 = require("./report.js");
const errors_js_1 = require("./errors.js");
const startup_js_1 = require("./startup.js");
const schema_js_1 = require("../config/schema.js");
const styles_js_1 = require("../config/styles.js");
const model_js_1 = require("./model.js");
const api_js_1 = require("./api.js");
const installer_js_1 = require("./installer.js");
const setup_status_js_1 = require("./setup-status.js");
const store_js_1 = require("./store.js");
const style_engine_js_1 = require("./style-engine.js");
const node_candidates_js_1 = require("./node-candidates.js");
const $ = id => document.getElementById(id);
const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text != null)
        node.textContent = text;
    if (className)
        node.className = className;
    return node;
};
let reportText = '';
const renderReport = (0, report_js_1.coalesce)(() => {
    const view = $('report');
    if (!view)
        return;
    const follow = view.scrollHeight - view.scrollTop - view.clientHeight < 50;
    view.textContent = reportText;
    if (follow)
        view.scrollTop = view.scrollHeight;
    const latest = $('report-latest');
    if (latest)
        latest.textContent = (0, report_js_1.summaryLine)(reportText);
});
/** Routine start-up and housekeeping messages stay visible but are not persisted. */
const routineAware = message => report_js_1.ROUTINE_MESSAGE.test(String(message)) ? journal.routine(message) : journal.append(message);
/** Show an outcome next to the action that started it; failures use the error style. */
function showResult(id, text, failed = false) {
    const node = $(id);
    if (!node)
        return;
    node.textContent = text || '';
    node.hidden = !text;
    node.classList.toggle('failed', Boolean(failed));
}
/** The report starts collapsed; errors open it so their details are never hidden. */
function setReportExpanded(open) {
    const toggle = $('toggle-report'), body = $('report-body');
    if (!toggle || !body)
        return;
    toggle.setAttribute('aria-expanded', String(open));
    body.hidden = !open;
    const latest = $('report-latest');
    if (latest)
        latest.hidden = open;
    if (open) {
        const view = $('report');
        if (view)
            view.scrollTop = view.scrollHeight;
    }
}
const journal = new report_js_1.OperationReport({ storage: (0, report_js_1.availableReportStorage)(), render: text => { reportText = text; renderReport(); } });
const report = message => journal.append(message);
const append = report;
const handled = (fn, resultId) => async (...args) => {
    try {
        return await fn(...args);
    }
    catch (error) {
        journal.error((0, errors_js_1.errorDetails)(error));
        if (resultId && !error?.resultShown)
            showResult(resultId, (0, startup_js_1.errorText)(error), true);
        setReportExpanded(true);
        window.__logseqLecturer?.note((0, startup_js_1.errorText)(error));
        console.error('[Lecturer]', error);
    }
};
async function main({ sdk, note }) {
    const theme = new theme_js_1.ThemeBridge({ sdk, targetDocument: document, onStatus: text => { const status = $('theme-status'); if (status)
            status.textContent = text; } });
    theme.start();
    const schema = await (0, model_js_1.resolveSchema)(schema_js_1.default);
    const gateway = new api_js_1.LogseqGateway(sdk, { onDiagnostic: append });
    const setupGateway = new api_js_1.LogseqGateway(sdk, { onDiagnostic: append, schemaSetup: true });
    const store = new store_js_1.SettingsStore(sdk);
    const fingerprint = (0, setup_status_js_1.schemaFingerprint)(schema);
    const installer = new installer_js_1.SchemaInstaller(gateway, schema, store, append, { setupGateway, fingerprint });
    const visibilityMigration = new visibility_js_1.VisibilityMigration(installer);
    let currentGraph = null, setupReview = null;
    let migrationPreview = null, showAllFields = false, inspectorRibbonState = null, inspectorPicker = null;
    const inspectorDrafts = new Map();
    const off = [];
    let runtimePromise = null, selection = null, selectionToken = null, panelOpen = false, disposed = false, graphProbe = null;
    let settings = { tagPrefix: 'll.', enableStyles: true, showLabels: true, nativeAuthoring: true, inlineControls: true, compactNativeControls: true, showSlideReferences: true, nativeStructuralTags: native_controls_js_1.DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT, outlineMode: appearance_js_1.DEFAULT_OUTLINE_MODE, ...sdk.settings };
    let styles = styles_js_1.default;
    if (settings.stylesJson) {
        try {
            styles = (0, style_engine_js_1.validateStyles)(JSON.parse(settings.stylesJson), schema);
        }
        catch (error) {
            append('Saved styles are invalid; using shipped styles. ' + error.message);
        }
    }
    async function runtime(force = false) {
        if (force)
            runtimePromise = null;
        if (!runtimePromise) {
            const current = installer.inventory().catch(error => {
                if (current === runtimePromise)
                    runtimePromise = null;
                throw error;
            });
            runtimePromise = current;
        }
        return runtimePromise;
    }
    const decorator = new style_engine_js_1.StyleController(sdk, gateway, schema, styles, runtime, () => settings, text => { $('style-status').textContent = text; }, { isBusy: () => installer.busy });
    const defaultService = new default_settings_js_1.DefaultSettings({ schema, gateway, installer, store, getRuntime: runtime, onMessage: append });
    const getDefaults = token => defaultService.get(token);
    const authoring = new authoring_controller_js_1.AuthoringController({ gateway, installer, schema, getRuntime: runtime, beginBaseline: () => outline.beginBaseline(), enabled: () => settings.nativeAuthoring, getDefaultSettings: getDefaults, onTagged: event => outline.requestAutoEdit(event), onMessage: routineAware, onComplete: () => { decorator.schedule(); outline.schedule(); } });
    const ribbonSaves = new ribbon_saves_js_1.RibbonSaves();
    const outline = new outline_controls_js_1.OutlineControls({ ribbonSaves, sdk, gateway, installer, schema, getRuntime: runtime, settings: () => settings, openInspector: (uuid, key) => openField(uuid, key), visibilityMigration, onMessage: append, getDefaultSettings: getDefaults, onDiagnostics: publishNativeDiagnostics, assignTag });
    outline.start();
    const defaultsUI = new defaults_ui_js_1.DefaultsUI({ schema, service: defaultService, gateway, onMessage: append, onSaved: async () => { runtimePromise = null; outline.schedule(); } });
    const saveSettings = patch => { settings = { ...settings, ...patch }; sdk.updateSettings(patch); };
    const bind = (id, fn, event = 'click', resultId) => $(id).addEventListener(event, handled(fn, resultId));
    const ownTagKeys = (node, inv) => {
        const ids = new Set((0, api_js_1.directTagIds)(node));
        return schema.tags.filter(t => inv.tags.has(t.key) && ids.has((0, model_js_1.entityId)(inv.tags.get(t.key)))).map(t => t.key);
    };
    const renderSettings = () => {
        $('prefix').value = settings.tagPrefix;
        $('current-prefix').textContent = settings.tagPrefix;
        $('prefix-example').textContent = `#${settings.tagPrefix}Slide`;
        $('enable-styles').checked = settings.enableStyles;
        $('show-labels').checked = settings.showLabels;
        $('inline-controls').checked = settings.inlineControls;
        $('compact-native-controls').checked = settings.compactNativeControls;
        $('native-structural-tags').value = settings.nativeStructuralTags ?? native_controls_js_1.DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT;
        $('outline-mode').value = settings.outlineMode;
        $('styles-json').value = JSON.stringify(styles, null, 2);
    };
    let currentTab = 'setup', returnTab = 'help';
    function selectTab(name) {
        if (name === 'inspector')
            $('inspector-tab').hidden = false;
        if (name === 'diagnostics' && currentTab !== 'diagnostics')
            returnTab = currentTab;
        currentTab = name;
        for (const tab of document.querySelectorAll('.tab'))
            tab.classList.toggle('active', tab.id === name);
        for (const button of document.querySelectorAll('[data-tab]')) {
            const active = button.dataset.tab === name;
            button.classList.toggle('active', active);
            button.setAttribute('aria-selected', String(active));
            button.tabIndex = active || (name === 'diagnostics' && button.dataset.tab === returnTab) ? 0 : -1;
        }
    }
    // Tablist keyboard model: arrows and Home/End move between visible tabs and activate them.
    document.querySelector('nav[role=tablist]').addEventListener('keydown', event => {
        const tabs = [...document.querySelectorAll('nav [role=tab]')].filter(tab => !tab.hidden);
        const index = tabs.indexOf(document.activeElement);
        if (index < 0)
            return;
        const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (next === undefined)
            return;
        event.preventDefault();
        const tab = tabs[(next + tabs.length) % tabs.length];
        tab.focus();
        tab.click();
    });
    for (const button of document.querySelectorAll('[data-tab]'))
        button.addEventListener('click', handled(async () => {
            selectTab(button.dataset.tab);
            if (button.dataset.tab === 'defaults')
                await defaultsUI.load();
            if (button.dataset.tab === 'inspector')
                await renderInspector();
        }));
    $('catalogue-panel').addEventListener('toggle', handled(async () => { if ($('catalogue-panel').open)
        await renderCatalogue(); }));
    for (const id of ['help-diagnostics', 'footer-diagnostics'])
        bind(id, () => { selectTab('diagnostics'); $('diagnostics-back').focus(); });
    bind('diagnostics-back', () => { selectTab(returnTab); document.querySelector(`[data-tab=${returnTab}]`)?.focus(); });
    for (const link of document.querySelectorAll('[data-help]'))
        link.addEventListener('click', handled(() => {
            selectTab('help');
            const target = $(link.dataset.help);
            target?.scrollIntoView({ block: 'start' });
        }));
    bind('save-defaults', () => defaultsUI.save(), 'click', 'defaults-status');
    $('defaults').addEventListener('keydown', event => {
        if (event.key.toLowerCase() === 's' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            $('save-defaults').click();
        }
    });
    bind('defaults-only-set', () => defaultsUI.filter($('defaults-only-set').checked), 'change');
    bind('reload-defaults', () => defaultsUI.load({ discard: true }));
    bind('defaults-tag', () => defaultsUI.changeTag(defaultsUI.tag), 'change');
    async function updateGraphLabel() {
        const token = await gateway.requireDb();
        const graph = await gateway.read('App.getCurrentGraph', () => sdk.App.getCurrentGraph());
        $('graph').textContent = `Graph: ${graph.name || token}`;
        currentGraph = token;
        renderSetupStatus();
        return token;
    }
    async function captureSelection(uuid) {
        const token = await gateway.graphToken();
        let node;
        if (uuid)
            node = await gateway.block(uuid);
        else {
            const selected = await gateway.read('Editor.getSelectedBlocks', () => sdk.Editor.getSelectedBlocks());
            node = (Array.isArray(selected) && selected[0]) || await gateway.read('Editor.getCurrentBlock', () => sdk.Editor.getCurrentBlock()) || await gateway.read('Editor.getCurrentPage', () => sdk.Editor.getCurrentPage());
            node = node && (0, model_js_1.entityUuid)(node) ? await gateway.block((0, model_js_1.entityUuid)(node)) : null;
        }
        if (token !== await gateway.graphToken())
            throw new Error('Graph changed while reading selection. Select the node again.');
        selection = node ? (0, model_js_1.entityUuid)(node) : null;
        selectionToken = token;
    }
    async function selectedNode() {
        const target = selection, token = selectionToken;
        if (!target)
            return null;
        if (token !== await gateway.graphToken())
            throw new Error('The selection belongs to a different graph. Select the node again.');
        const node = await gateway.block(target);
        if (target !== selection || token !== selectionToken)
            throw new Error('Selection changed while loading. Refresh the selected node.');
        return node;
    }
    async function openField(uuid, key) {
        await open('inspector', uuid);
        $('property-editor').dispatchEvent(new CustomEvent('ll-reveal-field', { detail: key }));
        const input = document.getElementById('field-' + key);
        if (!input)
            return;
        const row = input.closest('.field-row');
        if (row?.hidden) {
            const toggle = document.getElementById('show-all-fields');
            if (toggle && !toggle.checked) {
                toggle.checked = true;
                toggle.dispatchEvent(new Event('change'));
            }
        }
        for (let p = input.parentElement; p; p = p.parentElement)
            if (p.tagName === 'DETAILS')
                p.open = true;
        input.scrollIntoView({ block: 'nearest' });
        input.focus({ preventScroll: true });
    }
    async function assignTag(action) {
        try {
            await ribbonSaves.enqueue(() => installer.exclusive(async () => {
                const session = await installer.session();
                const inv = await runtime(true);
                const node = await (0, structure_actions_js_1.assignStructureTag)(action, schema, inv, gateway, session);
                outline.tagAssigned(action);
                if (settings.nativeAuthoring) {
                    authoring.acknowledgeTag(node, inv.tags.get(action.key), session.token);
                    await (0, authoring_defaults_js_1.initializeDefaults)(gateway, session, action.uuid, schema, inv, [action.key], append, { overrides: getDefaults(session.token) });
                }
            }));
        }
        catch (error) {
            journal.error((0, errors_js_1.errorDetails)(error));
            sdk.UI.showMsg((0, startup_js_1.errorText)(error), 'error');
            return false;
        }
        finally {
            decorator.schedule();
            outline.schedule(0);
        }
    }
    async function openToolbar() {
        const trigger = outline.doc?.querySelector('.ll-toolbar-trigger');
        if (!trigger || !outline.menu)
            return open();
        if (outline.menu.trigger === trigger)
            return outline.menu.close();
        const showPageAction = outline.menu.openToolbar(trigger, () => open());
        try {
            const graph = await gateway.graphToken();
            const uuid = await gateway.currentPageUuid();
            if (uuid) {
                // Opening Settings must not trigger full schema discovery.
                const inv = outline.inventory?.graph === graph ? outline.inventory.inv : await installer.inventory({ tags: schema.tags, properties: [] });
                if (inv.tags.has('publication')) {
                    const action = await (0, structure_actions_js_1.structureAction)(await gateway.block(uuid), schema, inv, await gateway.parentEdges(), gateway, true);
                    if (action && graph === await gateway.graphToken())
                        return showPageAction(() => assignTag({ ...action, graph }));
                }
            }
        }
        catch (error) {
            note('Page action unavailable: ' + (0, startup_js_1.errorText)(error));
        }
        showPageAction(null);
    }
    async function open(tab = 'setup', uuid) {
        if (tab === 'toolbar')
            return openToolbar();
        // Start capturing context before focus moves, but never await it to show Setup.
        const captured = tab === 'inspector' ? captureSelection(uuid).catch(error => {
            selection = null;
            selectionToken = null;
            throw error;
        }) : Promise.resolve();
        const target = tab === 'catalogue' ? 'help' : tab;
        panelOpen = true;
        sdk.showMainUI();
        selectTab(target);
        renderSettings();
        if (target === 'setup')
            renderSetupStatus();
        if (tab === 'inspector') {
            await captured;
            await renderInspector();
        }
        else if (tab === 'catalogue') {
            $('catalogue-panel').open = true;
            await renderCatalogue();
        }
        // Setup, Help, Styles and Diagnostics do NOT read the whole schema.
    }
    let nativeDiagnosticText = '';
    function publishNativeDiagnostics(result) {
        const build = globalThis.__logseqLecturerBuild;
        nativeDiagnosticText = (0, native_diagnostics_js_1.formatNativeDiagnostics)({ ...result, build: { version: startup_js_1.VERSION, fingerprint: build?.fingerprint || 'source', entry: build?.entry || 'source entry' } });
        $('native-diagnostics-report').textContent = nativeDiagnosticText;
        $('native-diagnostics-status').textContent = 'Snapshot complete. Native controls and graph data were not changed.';
        $('copy-native-diagnostics').disabled = false;
        $('save-native-diagnostics').disabled = false;
        journal.begin('Native controls diagnostics (read-only)');
        append(nativeDiagnosticText);
        panelOpen = true;
        sdk.showMainUI();
        selectTab('diagnostics');
    }
    bind('diagnose-native-controls', async () => {
        const button = $('diagnose-native-controls');
        button.disabled = true;
        $('native-diagnostics-status').textContent = 'Reading current schema and mounted controls; no changes are being applied.';
        try {
            publishNativeDiagnostics(await outline.diagnoseNativeControls());
            $('native-diagnostics-status').textContent = 'Snapshot complete. Native controls and graph data were not changed.';
        }
        catch (error) {
            $('native-diagnostics-status').textContent = 'Inspection failed; the last snapshot below (if any) was not replaced. ' + (0, startup_js_1.errorText)(error);
            throw error;
        }
        finally {
            button.disabled = false;
        }
    });
    bind('copy-native-diagnostics', async () => {
        if (!nativeDiagnosticText)
            throw new Error('Run native-controls diagnostics first.');
        try {
            await navigator.clipboard.writeText(nativeDiagnosticText);
        }
        catch {
            throw new Error('Clipboard unavailable. Use Save native report.');
        }
    });
    bind('save-native-diagnostics', () => {
        if (!nativeDiagnosticText)
            throw new Error('Run native-controls diagnostics first.');
        const url = URL.createObjectURL(new Blob([nativeDiagnosticText], { type: 'text/plain;charset=utf-8' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `logseq-lecturer-${startup_js_1.VERSION}-native-controls.txt`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 15000);
    });
    function close() { panelOpen = false; sdk.hideMainUI({ restoreEditingCursor: true }); }
    bind('close', close);
    // Escape closes the panel, except while a form field or an open menu owns the key.
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || event.defaultPrevented)
            return;
        const target = event.target;
        if (target?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable=true], .ll-outline-menu'))
            return;
        close();
    });
    const installProgress = $('install-progress'), installBar = $('install-progress-bar');
    const installStatus = $('install-progress-status'), installStep = $('install-progress-step');
    const installNote = $('install-progress-note');
    let installWaitTimer, installRunning = false, reviewTimer, reviewRun = 0, checkFailedGraph = null;
    function hideInstallProgress() {
        clearTimeout(installWaitTimer);
        installProgress.hidden = true;
    }
    function setInstallProgress({ completed, total, phase, detail }) {
        if (installProgress.hidden)
            return;
        clearTimeout(installWaitTimer);
        const status = `Phase ${completed + 1} of ${total} · ${phase}`;
        if (installStatus.textContent !== status)
            installStatus.textContent = status;
        installBar.max = total;
        installBar.value = completed;
        installBar.setAttribute('aria-valuetext', `${completed} of ${total} phases complete`);
        installStep.textContent = detail;
        installNote.textContent = '';
        installWaitTimer = setTimeout(() => {
            installNote.textContent = 'Still working on this step.';
        }, 8000);
    }
    // Setup status: derived from the plugin-local checkpoint only; never a graph read.
    // Ordinary reviews keep the current prefix; only Rename tag prefix uses the Maintenance input.
    let reviewMode = 'update';
    const setupOptions = (mode = reviewMode) => ({ prefix: mode === 'rename' ? (0, model_js_1.normalizePrefix)($('prefix').value) : settings.tagPrefix, resetNames: $('reset-names').checked, hideEmpty: $('hide-empty-lecturer').checked });
    const currentOptions = mode => { try {
        return setupOptions(mode);
    }
    catch {
        return null;
    } };
    const sameOptions = (a, b) => Boolean(a && b) && a.prefix === b.prefix && a.resetNames === b.resetNames && a.hideEmpty === b.hideEmpty;
    function setupResult(text) { const node = $('setup-result'); node.textContent = text || ''; node.hidden = !text; }
    function renderLegacyNotice() {
        const counts = migrationPreview && migrationPreview.graph === currentGraph ? migrationPreview.counts : null;
        const legacy = counts ? (counts.exact ?? 0) + (counts.inherited ?? 0) + (counts.review ?? 0) : 0;
        $('legacy-notice').hidden = !legacy;
        $('legacy-notice-text').textContent = legacy ? `${legacy} ${legacy === 1 ? 'block still uses' : 'blocks still use'} the old visibility fields.` : '';
    }
    function renderSetupStatus() {
        $('options-changed').hidden = !(0, setup_status_js_1.optionsDiffer)({ resetNames: $('reset-names').checked, hideEmpty: $('hide-empty-lecturer').checked });
        renderLegacyNotice();
        const primary = $('setup-primary'), secondary = $('setup-secondary');
        if (!currentGraph) {
            $('setup-status-title').textContent = 'Connecting to Logseq...';
            $('setup-status-text').textContent = '';
            primary.hidden = secondary.hidden = $('setup-content-note').hidden = true;
            return null;
        }
        const status = installRunning && !installProgress.hidden
            ? { kind: 'installing', title: 'Installing schema', text: '' }
            : (0, setup_status_js_1.deriveSetupStatus)({ checkpoint: store.get(currentGraph), fingerprint, checkFailed: checkFailedGraph === currentGraph });
        $('setup-status').dataset.status = status.kind;
        $('setup-status-title').textContent = status.title;
        $('setup-status-text').textContent = status.text;
        const blocked = !$('setup-review').hidden || installRunning;
        primary.hidden = !status.primary || blocked;
        if (status.primary) {
            primary.textContent = status.primary.label;
            primary.dataset.action = status.primary.action;
        }
        secondary.hidden = !status.secondary || blocked;
        if (status.secondary) {
            secondary.textContent = status.secondary.label;
            secondary.dataset.action = status.secondary.action;
        }
        $('setup-content-note').hidden = primary.hidden || status.primary.action !== 'review';
        return status;
    }
    const REVIEW_MESSAGES = {
        running: 'Reviewing changes. Nothing is written yet.',
        ready: 'These changes will be made:',
        empty: 'Nothing needs to change.',
        blocked: 'The installation is blocked:',
        failed: 'The review could not be completed. Review again; the operation report shows the cause.',
        stale: 'Options or the graph changed. Review the changes again before installing.'
    };
    function showReview(kind, { summary, full } = {}) {
        clearTimeout(reviewTimer);
        $('setup-review').hidden = false;
        $('setup-review').dataset.state = kind;
        $('setup-review-status').textContent = REVIEW_MESSAGES[kind];
        $('setup-review-lines').replaceChildren(...(kind === 'ready' ? summary.lines.map(line => element('li', line)) : []));
        const conflicts = $('setup-review-conflicts');
        conflicts.replaceChildren(...(kind === 'blocked' ? summary.conflicts.map(line => element('li', line)) : []));
        conflicts.hidden = kind !== 'blocked';
        const notes = $('setup-review-notes');
        notes.textContent = summary?.notesLine ?? '';
        notes.hidden = !summary?.notesLine || !['ready', 'empty', 'blocked'].includes(kind);
        $('setup-review-safe').hidden = kind !== 'ready';
        $('setup-review-details').hidden = !full;
        $('setup-review-details').open = false;
        $('setup-review-report').textContent = full ?? '';
        const confirm = $('confirm-install');
        confirm.hidden = $('setup-backup-note').hidden = kind !== 'ready';
        confirm.textContent = summary?.onlyRenames ? 'Rename now' : (0, setup_status_js_1.deriveSetupStatus)({ checkpoint: store.get(currentGraph), fingerprint }).kind === 'unchecked' ? 'Install now' : 'Update now';
        $('review-again').hidden = !['failed', 'stale', 'blocked'].includes(kind);
        $('review-verify').hidden = kind !== 'empty';
        if (kind === 'running')
            reviewTimer = setTimeout(() => {
                $('setup-review-status').textContent = 'Still waiting for Logseq. Nothing is written yet.';
            }, 8000);
        renderSetupStatus();
    }
    function closeReview() {
        clearTimeout(reviewTimer);
        reviewRun++;
        setupReview = null;
        $('setup-review').hidden = true;
        renderSetupStatus();
    }
    function invalidateReview() {
        if ($('setup-review').hidden || $('setup-review').dataset.state === 'running')
            return;
        if (setupReview || $('setup-review').dataset.state === 'ready') {
            setupReview = null;
            showReview('stale');
        }
    }
    async function runReview(mode = 'update') {
        reviewMode = mode;
        const options = setupOptions(mode), run = ++reviewRun;
        $('setup-status').scrollIntoView?.({ block: 'nearest' });
        setupResult('');
        setupReview = null;
        showReview('running');
        try {
            await schemaOperation('Preview changes (read-only)', async () => {
                const plan = await installer.preview(options.prefix, { resetNames: options.resetNames, hideEmptyFields: options.hideEmpty });
                const full = formatPlan(plan);
                report(full);
                if (run !== reviewRun)
                    return;
                if (plan.token !== currentGraph || !sameOptions(options, currentOptions(mode))) {
                    showReview('stale');
                    return;
                }
                const summary = (0, setup_status_js_1.summarizePlan)(plan);
                if (summary.conflicts.length)
                    showReview('blocked', { summary, full });
                else if (summary.empty)
                    showReview('empty', { summary, full });
                else {
                    setupReview = { graph: plan.token, options, mode };
                    showReview('ready', { summary, full });
                }
            });
        }
        catch (error) {
            if (run === reviewRun)
                showReview('failed');
            throw error;
        }
    }
    async function runVerify() {
        setupResult('');
        await schemaOperation('Verify stored schema (read-only)', async () => {
            const result = await installer.verify();
            report(verificationText(result));
            checkFailedGraph = result.ok ? null : currentGraph;
            const outcome = result.ok ? 'Check passed. The stored Lecturer tags and fields are complete.' : `Check found ${result.problems.length} problem(s). The operation report lists them.`;
            setupResult(outcome);
            if ($('setup-maintenance').open)
                showResult('maintenance-result', outcome, !result.ok);
        });
        if (!$('setup-review').hidden)
            closeReview();
        else
            renderSetupStatus();
    }
    async function schemaOperation(label, fn) {
        if (installer.busy)
            throw new Error('Another Lecturer operation is running.');
        if (label !== 'Preview changes (read-only)')
            invalidateReview();
        const controls = ['setup-primary', 'setup-secondary', 'confirm-install', 'review-again', 'review-verify', 'verify-schema', 'hide-empty-fields', 'preview-uninstall', 'uninstall', 'clear-report', 'prefix', 'reset-names', 'hide-empty-lecturer', 'preview-visibility', 'apply-visibility'];
        for (const id of controls)
            $(id).disabled = true;
        journal.begin(label);
        try {
            return await fn();
        }
        finally {
            for (const id of controls)
                $(id).disabled = false;
            updateGuards();
            runtimePromise = null;
            decorator.invalidate();
            outline.invalidate();
            authoring.invalidate();
            try {
                await authoring.prime();
            }
            catch (error) {
                append('Start-value tracking paused: ' + (0, startup_js_1.errorText)(error));
            }
        }
    }
    const verificationText = result => [
        result.ok ? 'Stored schema verification passed.' : 'Stored schema is incomplete.',
        ...Object.keys(result.expected).map(key => `${key}: ${result.counts[key]}/${result.expected[key]}`),
        ...result.problems, ...result.warnings.map(w => 'WARNING: ' + w)
    ].join('\n');
    async function runInstall(options) {
        setupResult('');
        await schemaOperation('Install / update', async () => {
            report('Installing / updating schema. Do not switch graphs or edit schema definitions.');
            installProgress.hidden = false;
            installRunning = true;
            installStatus.textContent = '';
            installStep.textContent = '';
            installNote.textContent = '';
            installBar.value = 0;
            renderSetupStatus();
            let result;
            try {
                result = await installer.install(options.prefix, {
                    resetNames: options.resetNames, hideEmptyFields: options.hideEmpty, onProgress: setInstallProgress
                });
            }
            finally {
                clearTimeout(installWaitTimer);
                installRunning = false;
                const status = renderSetupStatus();
                if (!result && !installProgress.hidden) {
                    // Preflight can fail before the installer saves a checkpoint.
                    if (status?.kind === 'stopped') {
                        installStatus.textContent = '';
                        if (installStep.textContent === status.lastStep)
                            installStep.textContent = '';
                        installNote.textContent = '';
                    }
                    else {
                        installStatus.textContent = 'Installation stopped';
                        installNote.textContent = 'Review changes before trying again.';
                    }
                }
            }
            if (!installProgress.hidden) {
                installBar.value = installBar.max;
                installBar.removeAttribute('aria-valuetext');
                installStatus.textContent = 'Installation complete';
                installStep.textContent = '';
                installNote.textContent = '';
            }
            saveSettings({ tagPrefix: result.prefix });
            checkFailedGraph = null;
            runtimePromise = null;
            renderSettings();
            renderSetupStatus();
            report(verificationText(result.verification));
            report('Installation complete. Stored tag-property assignments were verified. Existing content and custom labels were preserved.');
            if (options.hideEmpty)
                report('Native empty Lecturer fields are configured to stay hidden. Reload Logseq to refresh its native property display.');
            try {
                await renderCatalogue();
            }
            catch (error) {
                append('Catalogue refresh failed after successful installation: ' + (0, startup_js_1.errorText)(error));
            }
        });
    }
    const optionsChanged = () => { invalidateReview(); renderSetupStatus(); };
    const prefixError = text => { $('prefix-error').textContent = text || ''; $('prefix-error').hidden = !text; };
    bind('prefix', () => {
        prefixError('');
        try {
            $('prefix-example').textContent = '#' + (0, model_js_1.normalizePrefix)($('prefix').value) + 'Slide';
        }
        catch {
            $('prefix-example').textContent = 'Invalid prefix';
        }
        optionsChanged();
    }, 'input');
    bind('review-rename', () => {
        let next;
        try {
            next = (0, model_js_1.normalizePrefix)($('prefix').value);
        }
        catch (error) {
            prefixError(error.message);
            return;
        }
        if (next === settings.tagPrefix) {
            prefixError(`Enter a prefix that differs from the current one (${settings.tagPrefix}).`);
            return;
        }
        prefixError('');
        return runReview('rename');
    });
    bind('apply-options', () => runReview('update'));
    bind('reset-names', optionsChanged, 'change');
    bind('hide-empty-lecturer', optionsChanged, 'change');
    bind('setup-primary', () => $('setup-primary').dataset.action === 'verify' ? runVerify() : runReview());
    bind('setup-secondary', () => $('setup-secondary').dataset.action === 'verify' ? runVerify() : runReview());
    bind('verify-schema', runVerify);
    bind('review-verify', runVerify);
    bind('review-again', () => runReview(reviewMode));
    bind('cancel-review', closeReview);
    bind('confirm-install', async () => {
        const review = setupReview, options = review ? currentOptions(review.mode) : null;
        if (!review || review.graph !== currentGraph || !sameOptions(review.options, options)) {
            setupReview = null;
            showReview('stale');
            return;
        }
        setupReview = null;
        clearTimeout(reviewTimer);
        $('setup-review').hidden = true;
        await runInstall(options);
    });
    bind('open-legacy-conversion', () => {
        $('setup-maintenance').open = true;
        $('visibility-migration').open = true;
        $('visibility-migration').scrollIntoView({ block: 'nearest' });
    });
    bind('hide-empty-fields', () => schemaOperation('Hide empty Lecturer fields only', async () => {
        showResult('maintenance-result', '');
        const result = await installer.configureEmptyDisplay();
        report(`Native display complete: ${result.verified}/${result.total} verified, ${result.sent} changed. Reload Logseq to refresh its native property display. Content, tags and choices were not changed.`);
        showResult('maintenance-result', `Display setting applied to ${result.verified} of ${result.total} fields. Reload Logseq to see it.`);
    }), 'click', 'maintenance-result');
    bind('preview-uninstall', () => schemaOperation('Check uninstall blockers (read-only)', async () => {
        showResult('uninstall-check-result', '');
        const p = await installer.previewUninstall();
        report(p.blockers.length ? 'Uninstall blocked:\n' + p.blockers.join('\n') : `No external uses found. ${p.entities.length} schema entities are eligible for removal. Nothing deleted.`);
        showResult('uninstall-check-result', p.blockers.length
            ? `Removal is blocked by ${p.blockers.length} use(s) in your content. The operation report lists them. Nothing was deleted.`
            : `No uses found. ${p.entities.length} unused definitions can be removed. Nothing was deleted.`, p.blockers.length > 0);
    }), 'click', 'uninstall-check-result');
    bind('uninstall', () => schemaOperation('Uninstall unused schema', async () => {
        showResult('uninstall-result', '');
        await installer.uninstall($('confirm-uninstall').value);
        $('confirm-uninstall').value = '';
        runtimePromise = null;
        report('Unused Lecturer schema removed. The extension itself remains installed.');
        $('uninstall-panel').open = false;
        showResult('uninstall-check-result', '');
        showResult('uninstall-result', 'Unused Lecturer tags and fields were removed. The extension remains installed; disable it in Logseq to finish.');
        renderSetupStatus();
        await renderCatalogue();
    }), 'click', 'uninstall-check-result');
    function updateGuards() {
        $('uninstall').disabled = $('confirm-uninstall').value !== 'UNINSTALL';
        const previewReady = Boolean(migrationPreview) && migrationPreview.graph === currentGraph;
        $('apply-visibility').disabled = !previewReady || !$('migration-backup').checked;
        $('apply-visibility-guard').textContent = !previewReady ? 'Run Preview conversion first.' : $('migration-backup').checked ? 'Ready to convert the exact values found by the preview.' : 'Confirm the backup to enable the conversion.';
    }
    const guardWhenIdle = () => { if (!installer.busy)
        updateGuards(); };
    $('confirm-uninstall').addEventListener('input', guardWhenIdle);
    $('migration-backup').addEventListener('change', guardWhenIdle);
    for (const [id, key] of [['enable-styles', 'enableStyles'], ['show-labels', 'showLabels']])
        bind(id, () => {
            saveSettings({ [key]: $(id).checked });
            decorator.invalidate();
            outline.schedule();
        }, 'change');
    bind('compact-native-controls', () => { saveSettings({ compactNativeControls: $('compact-native-controls').checked }); outline.schedule(); }, 'change');
    bind('apply-native-structural-tags', () => {
        try {
            const identifiers = (0, native_structural_tags_js_1.parseStructuralTagList)($('native-structural-tags').value);
            saveSettings({ nativeStructuralTags: identifiers.join('\n') });
            outline.schedule();
            $('native-structural-dirty').hidden = true;
            $('native-structural-tags').value = identifiers.join('\n');
            $('native-structural-status').textContent = identifiers.length
                ? 'Saved exact structural-tag exceptions. Fields, unknown parents and explicit native access remain protected.'
                : 'Saved an empty list. All extra tags and parents now keep native controls available.';
            report('Structural-tag policy saved locally. No graph data changed. Run Diagnose native controls for a fresh snapshot.');
        }
        catch (error) {
            $('native-structural-status').textContent = error.message;
            throw error;
        }
    });
    bind('reset-native-structural-tags', () => {
        saveSettings({ nativeStructuralTags: native_controls_js_1.DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT });
        $('native-structural-tags').value = native_controls_js_1.DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT;
        outline.schedule();
        $('native-structural-status').textContent = 'Restored Page and Root. No graph data changed.';
    });
    bind('inline-controls', () => { saveSettings({ inlineControls: $('inline-controls').checked }); outline.invalidate(); }, 'change');
    bind('outline-mode', () => { saveSettings({ outlineMode: $('outline-mode').value }); outline.setDefaultMode(settings.outlineMode); }, 'change');
    let stylesBeforeReset = null;
    const stylesError = text => { $('styles-error').textContent = text || ''; $('styles-error').hidden = !text; };
    const markStylesDirty = dirty => { $('styles-dirty').hidden = !dirty; };
    function parseStylesText(text) {
        try {
            return JSON.parse(text);
        }
        catch (error) {
            const at = /position (\d+)/.exec(error.message), line = /line (\d+) column (\d+)/.exec(error.message);
            let where = line ? `line ${line[1]}, column ${line[2]}` : '';
            if (!where && at) {
                const before = text.slice(0, Number(at[1])).split('\n');
                where = `line ${before.length}, column ${before.at(-1).length + 1}`;
            }
            throw new Error(`The style configuration is not valid JSON${where ? ' at ' + where : ''}. The applied styles are unchanged.`);
        }
    }
    function applyStyles(value, message) {
        styles = value;
        decorator.styles = styles;
        saveSettings({ stylesJson: value === styles_js_1.default ? '' : JSON.stringify(styles) });
        decorator.invalidate();
        stylesError('');
        markStylesDirty(false);
        report(message);
    }
    bind('apply-styles', () => {
        stylesError('');
        showResult('styles-result', '');
        try {
            applyStyles((0, style_engine_js_1.validateStyles)(parseStylesText($('styles-json').value), schema), 'Style configuration validated and applied. No graph data changed.');
        }
        catch (error) {
            stylesError((0, startup_js_1.errorText)(error));
            throw error;
        }
        stylesBeforeReset = null;
        $('undo-reset-styles').hidden = true;
        showResult('styles-result', 'Styles applied to the editor.');
    });
    bind('reset-styles', () => {
        if (styles !== styles_js_1.default)
            stylesBeforeReset = styles;
        applyStyles(styles_js_1.default, 'Shipped styles restored.');
        renderSettings();
        $('undo-reset-styles').hidden = !stylesBeforeReset;
        showResult('styles-result', stylesBeforeReset ? 'Shipped styles restored. Undo brings back your previous configuration.' : 'Shipped styles are already in use.');
    });
    bind('undo-reset-styles', () => {
        if (!stylesBeforeReset)
            return;
        applyStyles(stylesBeforeReset, 'Previous style configuration restored.');
        stylesBeforeReset = null;
        renderSettings();
        $('undo-reset-styles').hidden = true;
        showResult('styles-result', 'Previous style configuration restored.');
    });
    $('styles-json').addEventListener('input', () => markStylesDirty(true));
    $('styles-json').addEventListener('keydown', event => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            $('apply-styles').click();
        }
    });
    $('native-structural-tags').addEventListener('input', () => { $('native-structural-dirty').hidden = false; });
    $('style-keys').addEventListener('toggle', () => {
        const list = $('style-key-list');
        if (!$('style-keys').open || list.childElementCount)
            return;
        for (const tag of schema.tags.filter(t => !t.legacy)) {
            const row = element('div', null, 'key-row');
            row.append(element('code', tag.key), element('span', ' ' + tag.name, 'muted'));
            list.append(row);
        }
    });
    const fullReport = () => $('startup-diagnostics').textContent + '\n\n' + journal.snapshot();
    bind('toggle-report', () => setReportExpanded($('toggle-report').getAttribute('aria-expanded') !== 'true'));
    bind('copy-report', async () => {
        try {
            await navigator.clipboard.writeText(fullReport());
        }
        catch {
            throw new Error('Clipboard permission unavailable. Use Save report, or select and copy the visible report text.');
        }
    });
    bind('save-report', () => {
        const url = URL.createObjectURL(new Blob([fullReport()], { type: 'text/plain;charset=utf-8' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `logseq-lecturer-${startup_js_1.VERSION}-report.txt`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 15000);
    });
    bind('clear-report', () => {
        if (installer.busy)
            throw new Error('Wait for the current operation before clearing its report.');
        journal.clear();
        report('Operation history cleared by the user.');
    });
    bind('refresh-selection', async () => { await captureSelection(); await renderInspector(); });
    const downloadJson = (name, value) => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }));
        const a = element('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 15000);
    };
    bind('preview-visibility', () => schemaOperation('Preview Visibility migration (read-only)', async () => {
        migrationPreview = await visibilityMigration.inspect();
        $('migration-status').textContent = `${migrationPreview.records.length} node(s): ${migrationPreview.counts.exact ?? 0} exact conversions, ${migrationPreview.counts.inherited ?? 0} inherited cleanups, ${migrationPreview.counts.review ?? 0} need review, ${migrationPreview.counts.existing ?? 0} already have Visibility.`;
        report($('migration-status').textContent);
        renderLegacyNotice();
        const review = $('migration-review');
        review.replaceChildren();
        for (const record of migrationPreview.records.filter(r => ['review', 'existing'].includes(r.status)).slice(0, 100)) {
            const button = element('button', `Review ${record.uuid.slice(0, 8)} (${record.status})`);
            button.addEventListener('click', handled(() => open('inspector', record.uuid)));
            review.append(button);
        }
        for (const record of migrationPreview.records)
            report(`${record.uuid}: ${record.status}${record.target ? ' -> ' + record.target : ''}${record.reason ? ' / ' + record.reason : ''}`);
    }));
    bind('save-migration', async () => {
        const graph = await gateway.graphToken();
        downloadJson('lecturer-visibility-migration.json', { graph, preview: migrationPreview?.graph === graph ? migrationPreview : null, backups: store.get(graph)?.visibilityBackups ?? [] });
    });
    bind('apply-visibility', () => schemaOperation('Apply exact Visibility conversions', async () => {
        if (!$('migration-backup').checked)
            throw new Error('Back up the graph and confirm the backup checkbox before converting values.');
        const result = await visibilityMigration.apply(migrationPreview);
        report(`Visibility migration complete: ${result.length} exact/inherited conversions. Ambiguous cases and existing unified values were left unchanged.`);
        migrationPreview = null;
        $('migration-backup').checked = false;
        renderLegacyNotice();
        $('migration-status').textContent = `Converted ${result.length} value(s). Run Preview again to review remaining legacy values.`;
    }));
    async function renderCatalogue() {
        const inv = await runtime();
        const container = $('catalogue-tree');
        container.replaceChildren();
        const depth = new Map();
        for (const t of schema.tags) {
            const level = t.parents.length ? 1 + Math.max(...t.parents.map(p => depth.get(p) ?? 0)) : 0;
            depth.set(t.key, level);
            const row = element('div', null, 'tag-entry');
            row.style.marginInlineStart = `${Math.min(level, 5) * 1.1}rem`;
            const entity = inv.tags.get(t.key);
            const button = element('button', '#' + (entity ? (0, model_js_1.entityTitle)(entity) : settings.tagPrefix + t.name));
            button.disabled = !entity;
            button.addEventListener('click', handled(async () => { await sdk.Editor.openInRightSidebar(t.uuid); close(); }));
            row.append(button);
            if (t.abstract)
                row.append(element('span', 'base type', 'base-badge'));
            row.append(element('p', t.description ?? '', 'muted'));
            const fields = (0, model_js_1.inheritedPropertyKeys)(schema, [t.key]).map(k => schema.properties.find(p => p.key === k).label);
            if (fields.length)
                row.append(element('p', 'Fields: ' + fields.join(', '), 'muted'));
            if (t.contexts?.length)
                row.append(element('p', 'Suggested in: ' + t.contexts.map(k => schema.tags.find(x => x.key === k).name).join(', '), 'muted'));
            container.append(row);
        }
    }
    async function contextOf(node, inv, edges) {
        const known = new Map([...inv.tags].map(([k, e]) => [(0, model_js_1.entityId)(e), k]));
        const seen = new Set();
        let parent = (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/parent'))[0] ?? (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/page'))[0];
        for (let i = 0; parent != null && i < 100 && !seen.has(parent); i++) {
            seen.add(parent);
            const item = await gateway.pull(parent);
            if (!item)
                break;
            const keys = (0, style_engine_js_1.tagKeyClosure)((0, api_js_1.directTagIds)(item), known, edges);
            if (keys.length)
                return keys;
            parent = (0, model_js_1.referenceIds)((0, model_js_1.attr)(item, 'block/parent'))[0];
        }
        return [];
    }
    async function mutateSelected(fn, target = selection, token = selectionToken) {
        return ribbonSaves.enqueue(() => installer.exclusive(async () => {
            const session = await installer.session();
            if (session.token !== token || !target || target !== selection || !await gateway.block(target))
                throw new Error('Selection changed. Refresh the selected node before editing.');
            // Schema definitions are not authoring instances; prevent self-tagging via this UI.
            const inv = await runtime();
            const schemaIds = new Set([...inv.tags.values(), ...inv.properties.values(), ...inv.choices.values()].map(model_js_1.entityUuid));
            if (schemaIds.has(target))
                throw new Error('Select an authoring node, not a Lecturer schema definition.');
            const beforeNode = await gateway.block(target);
            await session.write(() => fn(target, session));
            const after = await gateway.block(target), known = new Map([...inv.tags].map(([k, e]) => [(0, model_js_1.entityId)(e), k]));
            const effective = (0, style_engine_js_1.tagKeyClosure)((0, api_js_1.directTagIds)(after), known, await gateway.parentEdges());
            const addedIds = (0, api_js_1.directTagIds)(after).filter(id => !(0, api_js_1.directTagIds)(beforeNode).includes(id));
            const addedKeys = (0, style_engine_js_1.tagKeyClosure)(addedIds, known, await gateway.parentEdges());
            if (addedKeys.length) {
                await (0, authoring_defaults_js_1.initializeDefaults)(gateway, session, target, schema, inv, addedKeys, append, { overrides: getDefaults(session.token) });
                outline.requestAutoEdit({ uuid: target, graph: session.token });
            }
            if (effective.includes('block'))
                await (0, native_type_js_1.syncNativeType)(gateway, session, target, schema, schema.selectors.find(s => s.nativeProperty === 'block_type'), inv);
            decorator.schedule();
            outline.schedule();
            await renderInspector();
        }));
    }
    async function renderInspector() {
        const picker = $('tag-picker'), editor = $('property-editor');
        inspectorPicker?.dispose();
        if (editor._lpRevealListener) {
            editor.removeEventListener('ll-reveal-field', editor._lpRevealListener);
            delete editor._lpRevealListener;
        }
        picker.hidden = false;
        picker.replaceChildren();
        editor.replaceChildren();
        const node = await selectedNode();
        if (!node) {
            $('selected-title').textContent = 'No node selected. Use the Lecturer block context menu on an authoring block.';
            return;
        }
        $('selected-title').textContent = (0, model_js_1.entityTitle)(node) || (0, model_js_1.entityUuid)(node);
        const renderTarget = (0, model_js_1.entityUuid)(node), renderToken = selectionToken;
        if (inspectorRibbonState?.uuid !== renderTarget || inspectorRibbonState?.graph !== renderToken) {
            const targetKey = JSON.stringify([renderToken, renderTarget]);
            inspectorRibbonState = { uuid: renderTarget, graph: renderToken, active: 'tag', revealed: new Set(), split: new Set(), drafts: inspectorDrafts.get(targetKey) ?? new Map() };
        }
        const targetKey = JSON.stringify([renderToken, renderTarget]);
        const ribbonState = inspectorRibbonState;
        inspectorPicker = new property_picker_js_1.PropertyPicker(document);
        const inv = await runtime(), edges = await gateway.parentEdges();
        const applied = new Set(ownTagKeys(node, inv));
        const known = new Map([...inv.tags].map(([k, e]) => [(0, model_js_1.entityId)(e), k]));
        const effective = (0, style_engine_js_1.tagKeyClosure)((0, api_js_1.directTagIds)(node), known, edges);
        const context = await contextOf(node, inv, edges);
        if (effective.some(k => schema.tags.some(t => t.key === k && !t.abstract))) {
            const defaults = element('button', effective.includes('publication') ? 'Apply missing lecture defaults' : 'Apply missing start values');
            defaults.id = 'apply-selected-defaults';
            defaults.addEventListener('click', handled(() => mutateSelected((uuid, session) => (0, authoring_defaults_js_1.initializeDefaults)(gateway, session, uuid, schema, inv, effective, append, { overrides: getDefaults(session.token) }), renderTarget, renderToken)));
            picker.append(defaults, element('p', 'Fills only missing values using Start values for this graph and content type. Existing values and old Date labels are preserved. Adding a Lecturer tag initializes these while native authoring controls are enabled.', 'muted'));
        }
        picker.append(element('h3', 'Content type'));
        picker.append(element('p', 'Choose the content function. View controls appearance; Layout arranges children. Images and code are recognized from content.', 'muted'));
        const familyKeys = new Set((schema.selectors ?? []).flatMap(selector => (0, tag_selector_js_1.familyTags)(schema, selector).map(t => t.key)));
        for (const selector of schema.selectors ?? []) {
            if (!effective.includes(selector.parentTag) && (effective.includes('structure') || effective.includes('configuration')))
                continue;
            const state = (0, tag_selector_js_1.familyState)(node, schema, selector, inv), row = element('div', null, 'type-selector');
            row.dataset.llField = selector.nativeProperty;
            const label = element('label');
            (0, property_glyph_js_1.labelWithGlyph)(label, schema.properties.find(p => p.key === selector.nativeProperty), selector.label);
            label.htmlFor = 'selector-' + selector.key;
            const input = element('select');
            input.id = 'selector-' + selector.key;
            input.append(new Option(state.conflict ? 'Multiple types - choose one to resolve' : 'Choose a type...', state.conflict ? '__conflict' : ''));
            input.options[0].disabled = true;
            const offered = new Set((0, field_ui_js_1.availableChoices)(schema.properties.find(p => p.key === selector.nativeProperty), { $context: await (0, outline_fields_js_1.typeContext)(node, inv, edges, gateway) }, state.key).map(c => c.key));
            for (const t of state.family.filter(t => offered.has(t.key) || state.applied.some(a => a.key === t.key))) {
                const title = t.selectorLabel ?? t.name.split('.').at(-1).replace(/([a-z])([A-Z])/g, '$1 $2');
                const option = new Option(title, t.key);
                option.disabled = !inv.tags.has(t.key);
                input.append(option);
            }
            input.value = state.key;
            const save = element('button', 'Apply type');
            save.addEventListener('click', handled(() => mutateSelected((uuid, session) => (0, tag_selector_js_1.switchTagFamily)(gateway, session, uuid, schema, selector, input.value, inv), renderTarget, renderToken)));
            row.append(label, input, save, element('p', 'Changes the actual tag and synchronizes the native Block type field. Unrelated tags and existing property values are preserved.', 'muted'));
            const selectorSpec = schema.properties.find(p => p.key === selector.nativeProperty);
            if (selectorSpec)
                (0, property_help_js_1.appendPropertyHelp)(row, selectorSpec, { value: state.key, control: input });
            if (selector.nativeProperty && inv.properties.has(selector.nativeProperty))
                try {
                    const nativeKey = (0, native_type_js_1.nativeTypeKey)(node, schema, selector, inv);
                    if (nativeKey && nativeKey !== state.key)
                        row.append(element('p', `Stored native type (${nativeKey}) differs from the actual tags. Choose and Apply type to resolve. No startup reconciliation was performed.`, 'note'));
                }
                catch (error) {
                    row.append(element('p', error.message, 'note'));
                }
            if (state.conflict)
                row.append(element('p', 'Multiple Lecturer types are applied. No type was selected automatically.', 'note'));
            picker.append(row);
        }
        const choices = element('div', null, 'tag-choices');
        for (const t of schema.tags.filter(t => !t.abstract && !familyKeys.has(t.key))) {
            const installed = inv.tags.get(t.key), isApplied = applied.has(t.key);
            const recommended = context.length ? t.contexts?.some(k => context.includes(k)) : !t.contexts?.length;
            const button = element('button', (isApplied ? 'Remove ' : 'Add ') + (installed ? (0, model_js_1.entityTitle)(installed) : settings.tagPrefix + t.name));
            button.className = [isApplied ? 'applied' : '', recommended ? 'suggested' : ''].join(' ');
            button.title = t.description;
            button.disabled = !installed;
            button.addEventListener('click', handled(() => mutateSelected(uuid => isApplied ? gateway.removeBlockTag(uuid, installed) : gateway.addBlockTag(uuid, installed), renderTarget, renderToken)));
            choices.append(button);
        }
        if (effective.includes('block')) {
            const other = element('details', null, 'other-types');
            other.append(element('summary', 'Other Lecturer tags'), choices);
            picker.append(other);
        }
        else
            picker.append(choices);
        const contextualModel = effective.length ? null : await (0, outline_fields_js_1.outlineModel)(node, schema, inv, gateway, edges);
        const keys = contextualModel?.keys ?? (0, model_js_1.inheritedPropertyKeys)(schema, effective);
        if (contextualModel) {
            if (ribbonState.active === 'tag')
                ribbonState.active = (0, formatting_presentation_js_1.formattingEntry)(contextualModel).tab;
            editor.append(element('p', 'Settings apply to matching content in this whole Logseq block. No Block tag is required.', 'muted'));
        }
        if (effective.length)
            for (const key of visibility_js_1.LEGACY_VISIBILITY) {
                const p = inv.properties.get(key);
                if (p && (0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(p)) != null && !keys.includes(key))
                    keys.push(key);
            }
        if (!contextualModel && visibility_js_1.LEGACY_VISIBILITY.some(key => keys.includes(key)) && inv.properties.has('visibility') && !keys.includes('visibility'))
            keys.push('visibility');
        if (!keys.length) {
            editor.append(element('p', 'Add an installed Lecturer type to see its fields.', 'muted'));
            return;
        }
        editor.append(element('h3', 'Local property values'));
        editor.append(element('p', 'Only relevant fields are shown. Save each field explicitly. Hidden fields keep their stored values; changing type never deletes them.', 'muted'));
        const allLabel = element('label', null, 'check'), allToggle = element('input');
        allToggle.type = 'checkbox';
        allToggle.checked = showAllFields;
        allToggle.id = 'show-all-fields';
        allLabel.append(allToggle, document.createTextNode('Show all fields, including currently irrelevant settings'));
        editor.append(allLabel);
        if (visibility_js_1.LEGACY_VISIBILITY.some(key => keys.includes(key)))
            editor.append(element('p', 'Legacy visibility values exist. Saving Visibility (or Clear local value) explicitly replaces both old values, after saving a local migration record. Use Setup to preview graph-wide exact conversions.', 'note'));
        const choiceIds = new Map();
        for (const p of schema.properties)
            for (const c of p.choices ?? []) {
                const item = inv.choices.get(c.uuid);
                if (item)
                    choiceIds.set((0, model_js_1.entityId)(item), c);
            }
        const referenceNodes = new Map();
        const refIds = new Set(effective.some(t => ['slide-background', 'block-background'].includes(t)) ? (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/refs')) : []);
        for (const key of keys) {
            const p = schema.properties.find(x => x.key === key), installed = inv.properties.get(key);
            if (installed)
                for (const id of (0, api_js_1.propertyReferenceIds)((0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(installed)), p))
                    refIds.add(id);
        }
        for (const ref of await gateway.pullMany([...refIds]))
            referenceNodes.set((0, model_js_1.entityId)(ref), ref);
        const storedValues = Object.fromEntries(schema.properties.map(p => [p.key, inv.properties.has(p.key) ? (0, api_js_1.decodePropertyValue)((0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(inv.properties.get(p.key))), p, choiceIds, referenceNodes) : undefined]));
        const liveValues = (0, authoring_scope_js_1.withoutRetiredValues)(structuredClone(storedValues));
        liveValues.date_mode = (0, publication_metadata_js_1.resolvedDateMode)(liveValues);
        if (effective.includes('block'))
            liveValues.block_type = (0, tag_selector_js_1.familyState)(node, schema, schema.selectors.find(s => s.nativeProperty === 'block_type'), inv).key;
        if (['browser-pane', 'group'].includes(liveValues.block_type))
            Object.assign(liveValues, await (0, outline_fields_js_1.browserContext)(node, inv, edges, gateway));
        Object.assign(liveValues, (0, content_context_js_1.withContentContext)(liveValues, node, effective, referenceNodes));
        if (effective.includes('publication') && storedValues.visibility != null && storedValues.visibility !== 'show') {
            const notice = element('p', 'Existing Lecture visibility restricts export: ' + String(storedValues.visibility) + '. Use Logseq native properties to inspect or reset this value.', 'll-publication-restriction');
            editor.append(notice);
        }
        const retired = (0, authoring_scope_js_1.retiredInputDiagnostics)(schema, effective, storedValues);
        {
            const notice = (0, ribbon_view_js_1.retiredValuesNotice)(document, (0, ribbon_model_js_1.ribbonRetiredValues)(schema, retired, storedValues));
            if (notice)
                editor.append(notice);
        }
        const datePreview = element('p', null, 'note');
        datePreview.id = 'date-preview';
        if (effective.includes('publication'))
            editor.append(datePreview);
        const rows = [], groups = new Map();
        const header = element('div', null, 'll-ribbon-header');
        const appComponent = effective.includes('app-component');
        const heading = contextualModel ? 'Content formatting' : effective.includes('slide') ? 'Slide' : effective.includes('block') ? 'Block' : effective.includes('publication') ? 'Lecture' : 'Settings';
        header.append(appComponent ? (0, app_component_display_js_1.appComponentTitle)(document, storedValues.app_component_id) : element('strong', heading));
        editor.append(header);
        if (!contextualModel && effective.includes('block'))
            for (const selector of picker.querySelectorAll('.type-selector'))
                header.append(selector);
        if (appComponent)
            editor.append((0, app_component_display_js_1.documentFallbackHint)(document));
        const typesDetail = element('details');
        typesDetail.append(element('summary', 'Types and start values'), picker);
        if (!contextualModel)
            editor.append(typesDetail);
        const panel = element('div', null, 'll-inspector-ribbon'), navHost = element('div'), draftBar = element('div', null, 'll-ribbon-actions');
        editor.append(draftBar, navHost, panel);
        const updateDraftStatus = () => {
            updateIndicators();
            if (ribbonState.drafts.size)
                inspectorDrafts.set(targetKey, ribbonState.drafts);
            else
                inspectorDrafts.delete(targetKey);
            draftBar.hidden = !ribbonState.drafts.size;
            if (draftBar.childElementCount) {
                draftBar.firstElementChild.textContent = `${ribbonState.drafts.size} unsaved fields`;
                return;
            }
            draftBar.append(element('span', `${ribbonState.drafts.size} unsaved fields`));
            const saveAll = element('button', 'Save changes'), discard = element('button', 'Discard drafts');
            saveAll.type = discard.type = 'button';
            saveAll.dataset.llExplicitCommit = discard.dataset.llExplicitCommit = 'true';
            discard.addEventListener('click', handled(async () => { ribbonState.drafts.clear(); inspectorDrafts.delete(targetKey); await renderInspector(); }));
            saveAll.addEventListener('click', handled(async () => {
                saveAll.disabled = true;
                let saved = 0;
                try {
                    for (const key of [...ribbonState.drafts.keys()]) {
                        const row = rows.find(r => r.property.key === key);
                        if (!row?.save)
                            throw new Error('Field no longer editable.');
                        await row.save();
                        saved++;
                    }
                }
                catch (error) {
                    report(`${saved} saved; ${ribbonState.drafts.size} remaining. ${error.message}`);
                    throw error;
                }
                finally {
                    saveAll.disabled = false;
                }
            }));
            draftBar.append(saveAll, discard);
        };
        const ribbonInput = { context: contextualModel?.context, types: effective, values: liveValues, storedValues, all: (0, field_ui_js_1.orderedFields)(schema, keys).filter(p => inv.properties.has(p.key)) };
        const pendingValues = () => Object.fromEntries([...ribbonState.drafts].map(([key, draft]) => [key, draft.value]));
        const updateIndicators = () => { const pending = pendingValues(), ribbon = (0, ribbon_model_js_1.ribbonModel)(schema, ribbonInput, { active: ribbonState.active, revealed: ribbonState.revealed, split: ribbonState.split, showAll: showAllFields, pending }); for (const tab of ribbon.tabs) {
            const button = navHost.querySelector(`[data-ll-tab="${tab.key}"]`);
            if (button)
                (0, ribbon_view_js_1.updateTabIndicator)(button, tab);
        } for (const { property, row } of rows)
            (0, ribbon_view_js_1.markFieldValue)(row, (0, ribbon_model_js_1.fieldValueState)(ribbonInput, property.key, pending)); for (const selector of header.querySelectorAll('.type-selector[data-ll-field]'))
            (0, ribbon_view_js_1.markFieldValue)(selector, (0, ribbon_model_js_1.fieldValueState)(ribbonInput, selector.dataset.llField, pending)); (0, ribbon_view_js_1.updateDetailIndicators)(editor); };
        let extraPresets = null;
        const revealInspector = key => { const spec = schema.properties.find(p => p.key === key); if (!spec)
            return; ribbonState.revealed.add(key); const tab = (0, ribbon_model_js_1.ribbonPosition)(spec, liveValues, effective); if (!['header', 'visibility'].includes(tab))
            ribbonState.active = tab; applyConditions(); const input = document.getElementById('field-' + key) ?? document.getElementById('selector-' + schema.selectors.find(s => s.nativeProperty === key)?.key); for (let parent = input?.parentElement; parent; parent = parent.parentElement)
            if (parent.tagName === 'DETAILS')
                parent.open = true; input?.focus({ preventScroll: true }); };
        const headerTools = element('div', null, 'll-header-tools'), fieldSearch = element('button', 'Find a field…');
        fieldSearch.type = 'button';
        headerTools.append(fieldSearch);
        header.append(headerTools);
        fieldSearch.addEventListener('click', () => { const current = (0, ribbon_model_js_1.ribbonModel)(schema, ribbonInput, { active: ribbonState.active, revealed: ribbonState.revealed, split: ribbonState.split, showAll: showAllFields, pending: pendingValues() }); inspectorPicker.open(fieldSearch, current.search, editor, spec => revealInspector(spec.key)); });
        if (editor._lpRevealListener)
            editor.removeEventListener('ll-reveal-field', editor._lpRevealListener);
        editor._lpRevealListener = event => revealInspector(event.detail);
        editor.addEventListener('ll-reveal-field', editor._lpRevealListener);
        function groupFor(p) {
            const info = (0, ribbon_model_js_1.ribbonPlacement)(p, liveValues, effective);
            if (['header', 'visibility'].includes(info.tab))
                return header;
            if (!groups.has(info.key)) {
                const group = (0, ribbon_view_js_1.ribbonGroup)(document, info);
                panel.append(group);
                groups.set(info.key, group);
            }
            return (0, ribbon_view_js_1.ribbonFieldContainer)(document, groups.get(info.key), info, ribbonState);
        }
        function applyConditions() {
            if (effective.includes('publication'))
                try {
                    datePreview.textContent = 'Date preview: ' + ((0, publication_metadata_js_1.resolveDateLabel)(liveValues, { generatedAt: new Date(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }) || '(no date)') + ((0, publication_metadata_js_1.resolvedDateMode)(liveValues) === 'generation' ? ' - illustration only; recalculated by the exporter at generation.' : '');
                }
                catch (e) {
                    datePreview.textContent = 'Date preview: ' + e.message;
                }
            const ribbon = (0, ribbon_model_js_1.ribbonModel)(schema, ribbonInput, { active: ribbonState.active, revealed: ribbonState.revealed, split: ribbonState.split, showAll: showAllFields, pending: pendingValues() });
            ribbonState.active = ribbon.active;
            const gridShown = rows.some(r => r.property.key === 'halign') && rows.some(r => r.property.key === 'valign');
            for (const { property, row, input, help } of rows) {
                const role = ribbon.roles.get(property.key)?.role;
                row.hidden = ribbon.hiddenLinked.has(property.key) || gridShown && property.key === 'valign' || role !== 'linear' && !ribbonState.revealed.has(property.key) && !(0, field_ui_js_1.fieldIsRelevant)(property, liveValues, { showAll: showAllFields });
                help?.update(liveValues[property.key]);
                if (input?.tagName === 'SELECT' && !input.multiple) {
                    const empty = [...input.options].find(o => o.value === '');
                    if (empty)
                        empty.textContent = (0, ribbon_model_js_1.ribbonEmptyLabel)(property, liveValues);
                }
                if (property.choices && input) {
                    const allowed = new Set((0, field_ui_js_1.availableChoices)(property, liveValues, liveValues[property.key]).map(c => c.key));
                    for (const option of input.options)
                        if (option.value) {
                            const c = property.choices.find(c => c.key === option.value);
                            option.hidden = !allowed.has(option.value) && !option.selected;
                            option.disabled = !c || !inv.choices.has(c.uuid) || option.hidden;
                        }
                }
            }
            for (const field of rows)
                field.paint?.(ribbon);
            for (const group of groups.values())
                group.hidden = ![...group.querySelectorAll('.field-row')].some(row => !row.hidden);
            const nav = (0, ribbon_view_js_1.ribbonNavigation)(document, ribbon, panel, key => { ribbonState.active = key; applyConditions(); navHost.querySelector(`[data-ll-tab="${key}"]`)?.focus({ preventScroll: true }); });
            navHost.replaceChildren(nav);
            picker.hidden = false;
            for (const group of groups.values()) {
                if (group.dataset.ribbonTab === ribbon.active) {
                    if (group.parentElement !== panel)
                        panel.append(group);
                }
                else
                    group.remove();
            }
            let previousGroup = null;
            for (const info of ribbon.groups) {
                const group = groups.get(info.key);
                if (!group)
                    continue;
                const next = previousGroup ? previousGroup.nextElementSibling : panel.firstElementChild;
                if (next !== group)
                    panel.insertBefore(group, next);
                previousGroup = group;
            }
            const entries = [];
            for (const info of ribbon.groups) {
                const group = groups.get(info.key);
                if (!group)
                    continue;
                (0, ribbon_view_js_1.decorateRibbonGroup)(document, group, info);
                entries.push({ info, element: group });
                const legend = group.querySelector(':scope>legend');
                for (const tool of legend.querySelectorAll('.ll-link-tool'))
                    tool.remove();
                for (const field of rows)
                    if (group.contains(field.row))
                        (0, ribbon_view_js_1.markFieldScope)(document, field.row, (0, ribbon_model_js_1.ribbonFieldScope)(ribbon, field.property), info.target);
                for (const { key: linkKey } of info.links ?? []) {
                    const link = ribbon.links.get(linkKey);
                    const choiceProperty = schema.properties.find(q => q.key === (link.setting.shared ?? link.setting.presentation));
                    legend.append((0, ribbon_view_js_1.linkTool)(document, { state: link.state, label: link.setting.label, joinLabel: (0, ribbon_linking_js_1.joinDescription)(link, v => (0, ribbon_model_js_1.ribbonChoiceLabel)(choiceProperty, String(v), choiceProperty?.choices?.find(c => c.key === String(v))?.label ?? String(v))), named: info.links.length > 1 }, {
                        onSplit: () => { if ((0, ribbon_linking_js_1.captionDraftOpen)(link, ribbonState.drafts))
                            return report('Save the caption before splitting.'); ribbonState.split.add(link.setting.key); applyConditions(); document.getElementById('field-' + link.setting.presentation)?.closest('.field-row')?.querySelector('.ll-choice button,select,input')?.focus({ preventScroll: true }); },
                        onJoin: handled(async () => {
                            const plan = (0, ribbon_linking_js_1.joinPlan)(link, ribbonInput.storedValues);
                            if ((0, ribbon_linking_js_1.captionDraftOpen)(link, ribbonState.drafts) || plan.some(w => ribbonState.drafts.has(w.key)))
                                throw new Error('Save or discard the unsaved changes of this setting before Join.');
                            if (selection !== renderTarget || selectionToken !== renderToken)
                                throw new Error('Selection changed. Refresh before joining.');
                            const baseline = await (0, outline_fields_js_1.outlineModel)(node, schema, inv, gateway, edges);
                            let saved = 0;
                            try {
                                for (const w of plan) {
                                    await ribbonSaves.enqueue(() => (0, outline_fields_js_1.saveOutlineField)({ gateway, installer, schema, inv, model: baseline, graph: renderToken, key: w.key, input: w.input, visibilityMigration, defaultSettings: getDefaults(renderToken) }));
                                    saved++;
                                }
                            }
                            catch (error) {
                                report(`${saved} of ${plan.length} Join changes saved. ${error.message}`);
                                throw error;
                            }
                            ribbonState.split.delete(link.setting.key);
                            decorator.schedule();
                            outline.schedule();
                            await renderInspector();
                            report(`${link.setting.label} joined.`);
                        })
                    }));
                }
            }
            (0, ribbon_view_js_1.arrangeRibbonGroups)(document, panel, entries);
            if (extraPresets) {
                extraPresets.hidden = Boolean(contextualModel);
                typesDetail.append(extraPresets);
            }
            updateDraftStatus();
        }
        allToggle.addEventListener('change', () => { showAllFields = allToggle.checked; applyConditions(); });
        for (const property of (0, field_ui_js_1.orderedFields)(schema, keys)) {
            if (property.deprecated || property.key === 'visibility' && effective.includes('publication'))
                continue;
            const key = property.key;
            if (schema.selectors.some(selector => selector.nativeProperty === key))
                continue;
            const p = schema.properties.find(x => x.key === key), installed = inv.properties.get(key);
            if (!installed)
                continue;
            const raw = (0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(installed));
            const value = p.key === 'date_mode' ? (0, publication_metadata_js_1.resolvedDateMode)(liveValues) : (0, api_js_1.decodePropertyValue)(raw, p, choiceIds, referenceNodes) ?? ((0, outline_fields_js_1.isOutputCaption)(key) ? storedValues.figure_caption : undefined);
            const row = element('div', null, 'field-row');
            row.dataset.llField = p.key;
            const size = (0, ribbon_model_js_1.ribbonFieldSize)(p);
            if (size)
                row.dataset.llSize = size;
            const inputId = 'field-' + p.key;
            const label = element('label');
            (0, property_glyph_js_1.labelWithGlyph)(label, p, (0, ribbon_model_js_1.ribbonFieldLabel)(p, (0, model_js_1.authoredTitle)(p, installed) || p.label));
            label.htmlFor = inputId;
            row.append(label);
            const fieldState = { property: p, row };
            rows.push(fieldState);
            let input, read, listControl;
            if (p.validation === 'json-artifact-list') {
                input = element('input');
                input.type = 'hidden';
                input.hidden = true;
                input.value = value ?? '';
                listControl = (0, artifact_list_control_js_1.artifactListControl)(document, p, input.value, raw => {
                    input.value = raw;
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                });
                listControl.entry.id = inputId;
                row.append(listControl.root);
                read = () => { (0, authoring_contract_js_1.validateAuthoringValue)(p, input.value); return input.value || null; };
            }
            else if (p.choices) {
                input = element('select');
                input.multiple = p.cardinality === 'many';
                const menu = (0, ribbon_model_js_1.ribbonSelectState)(p, value, liveValues);
                if (!input.multiple && menu.empty)
                    input.append(new Option(menu.empty.label, menu.empty.key));
                // Header segments paint their own fallback. Keep the draft empty until an explicit choice.
                const headerChoice = p.key === 'visibility' || p.key === 'slide_type';
                if (headerChoice)
                    input.append(new Option('', ''));
                const selected = new Set(Array.isArray(value) ? value : value == null ? [] : [value]);
                for (const c of input.multiple ? (0, field_ui_js_1.availableChoices)(p, liveValues, value) : menu.choices) {
                    const choiceEntity = inv.choices.get(c.uuid);
                    const option = new Option((0, ribbon_model_js_1.ribbonChoiceLabel)(p, c.key, choiceEntity ? (0, model_js_1.entityTitle)(choiceEntity) : c.label, value, liveValues), c.key);
                    option.disabled = !choiceEntity;
                    option.selected = input.multiple ? selected.has(c.key) : (headerChoice ? value : menu.value) === c.key;
                    input.append(option);
                }
                // Unknown/user-added choices must not disappear merely by opening the inspector.
                const unknown = [...selected].filter(v => !p.choices.some(c => c.key === v));
                if (unknown.length) {
                    row.append(element('p', 'Additional custom values exist. Use native properties to edit them; opening this form preserves them.', 'note'));
                    for (const key of unknown) {
                        const option = new Option(`Custom value: ${key}`, String(key));
                        option.selected = true;
                        option.disabled = true;
                        input.append(option);
                    }
                }
                read = () => {
                    const selectedOptions = [...input.selectedOptions].filter(o => o.value);
                    (0, authoring_contract_js_1.validateAuthoringValue)(p, input.multiple ? selectedOptions.map(o => o.value) : selectedOptions[0]?.value);
                    const ids = selectedOptions.map(o => { const c = p.choices.find(c => c.key === o.value); if (!c)
                        throw new Error('Use Native fields to preserve or edit this custom choice.'); return (0, model_js_1.entityId)(inv.choices.get(c.uuid)); });
                    return input.multiple ? (ids.length ? ids : null) : ids[0] ?? null;
                };
            }
            else if (p.type === 'node') {
                // The native Logseq picker remains available for very large sets.
                const validKeys = new Set(p.nodeTags ?? []);
                const restrictedIds = [...new Set([...known.keys(), ...edges.flat()])].filter(id => (0, style_engine_js_1.tagKeyClosure)([id], known, edges).some(k => validKeys.has(k)));
                if (!restrictedIds.length) {
                    row.append(element('p', 'Use the native Logseq Node picker for this unrestricted property.', 'muted'));
                    groupFor(p).append(row);
                    continue;
                }
                input = element('select');
                input.multiple = p.cardinality === 'many';
                if (!input.multiple && p.key !== 'visibility')
                    input.append(new Option((0, ribbon_model_js_1.ribbonEmptyLabel)(p, liveValues), ''));
                const selected = new Set((0, model_js_1.referenceIds)(raw));
                const candidates = new Map((await (0, node_candidates_js_1.nodeCandidates)(gateway, restrictedIds)).map(e => [(0, model_js_1.entityId)(e), e]));
                for (const id of selected)
                    if (!candidates.has(id) && referenceNodes.has(id))
                        candidates.set(id, referenceNodes.get(id));
                for (const [id, e] of candidates) {
                    const option = new Option((0, model_js_1.entityTitle)(e) || (0, model_js_1.entityUuid)(e), String(id));
                    option.selected = selected.has(id);
                    input.append(option);
                }
                read = () => { const ids = [...input.selectedOptions].filter(o => o.value).map(o => Number(o.value)); return input.multiple ? ids.length ? ids : null : ids[0] ?? null; };
            }
            else if (p.type === 'date' && p.cardinality === 'one') {
                input = element('input');
                input.type = 'date';
                input.value = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
                read = () => input.value ? (0, publication_metadata_js_1.isoDate)(input.value) : null;
            }
            else if (p.cardinality === 'many' && p.type !== 'default') {
                row.append(element('p', 'Use Logseq native properties to edit this field. The schema datatype and cardinality are installed.', 'muted'));
                groupFor(p).append(row);
                continue;
            }
            else if (p.type === 'checkbox') {
                input = element('select');
                for (const [v, t] of [['', (0, ribbon_model_js_1.ribbonEmptyLabel)(p, liveValues)], ['true', 'Yes'], ['false', 'No']])
                    input.append(new Option(v ? (0, ribbon_model_js_1.ribbonChoiceLabel)(p, v, t) : t, v));
                input.value = value === true ? 'true' : value === false ? 'false' : '';
                read = () => input.value === '' ? null : input.value === 'true';
            }
            else {
                input = element(p.cardinality === 'many' || p.ui?.multiline || p.validation === 'json-object' ? 'textarea' : 'input');
                input.value = value == null ? '' : Array.isArray(value) ? value.join('\n') : String(value);
                if (p.type === 'number') {
                    input.type = 'number';
                    input.step = p.integer ? '1' : 'any';
                    if (p.min != null)
                        input.min = p.min;
                    if (p.max != null)
                        input.max = p.max;
                }
                else if (p.type === 'url')
                    input.type = 'url';
                read = () => {
                    const s = (0, authoring_contract_js_1.completeLength)(p, input.value.trim());
                    if (!s)
                        return null;
                    (0, authoring_contract_js_1.validateAuthoringValue)(p, s);
                    if (p.type === 'number') {
                        const n = Number(s);
                        if (!Number.isFinite(n) || (p.integer && !Number.isInteger(n)) || (p.min != null && n < p.min) || (p.max != null && n > p.max))
                            throw new Error(`Invalid ${p.label}: check range and integer requirements.`);
                        return n;
                    }
                    if (p.type === 'url') {
                        try {
                            new URL(s);
                        }
                        catch {
                            throw new Error('Enter an absolute URL.');
                        }
                    }
                    return p.cardinality === 'many' ? s.split('\n').map(v => v.trim()).filter(Boolean) : s;
                };
            }
            if (!listControl) {
                input.id = inputId;
                input.setAttribute('aria-label', (0, model_js_1.authoredTitle)(p, installed) || p.label);
            }
            fieldState.input = input;
            fieldState.listControl = listControl;
            row.append(input);
            if (p.key === 'icon')
                (0, ribbon_view_js_1.suggestSiteIcon)(input);
            if (p.key === 'app_component_app_id') {
                let request = 0;
                const refreshSuggestions = async () => {
                    const revision = ++request;
                    try {
                        const current = await gateway.block(renderTarget);
                        const suggestions = await (0, outline_fields_js_1.appIdSuggestions)(current, schema, inv, gateway, edges);
                        if (revision === request && selection === renderTarget && selectionToken === renderToken &&
                            await gateway.graphToken() === renderToken && input.isConnected)
                            (0, artifact_list_control_js_1.showAppIdSuggestions)(input, suggestions);
                    }
                    catch {
                        if (revision === request && input.isConnected)
                            (0, artifact_list_control_js_1.showAppIdSuggestions)(input, []);
                    }
                };
                input.addEventListener('focus', () => void refreshSuggestions());
                (0, artifact_list_control_js_1.showAppIdSuggestions)(input, await (0, outline_fields_js_1.appIdSuggestions)(node, schema, inv, gateway, edges));
            }
            const draft = ribbonState.drafts.get(key);
            if (draft) {
                if (input.multiple) {
                    for (const option of input.options)
                        option.selected = draft.value.includes(option.value);
                }
                else
                    input.value = draft.value;
                listControl?.render(input.value);
                try {
                    liveValues[key] = p.choices ? (input.multiple ? draft.value : input.value || undefined) : read();
                }
                catch { }
            }
            let committedInput = value == null ? '' : Array.isArray(value) ? value.join('\n') : String(value), committedRaw = raw, committedStored = storedValues?.[key];
            if (p.export?.path === 'figure.caption')
                fieldState.refreshCaption = () => {
                    committedStored = storedValues[key];
                    committedRaw = (0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(installed));
                    committedInput = committedStored ?? ((0, outline_fields_js_1.isOutputCaption)(key) ? storedValues.figure_caption : null) ?? '';
                    if (!ribbonState.drafts.has(key))
                        input.value = committedInput;
                };
            const rememberDraft = () => {
                delete row.dataset.llInvalid;
                const prior = ribbonState.drafts.get(key);
                const next = input.multiple ? [...input.selectedOptions].map(o => o.value) : input.value;
                if (prior?.value === next && prior.userEdited)
                    return;
                if (!input.multiple && next === committedInput && !prior?.lineage?.started)
                    ribbonState.drafts.delete(key);
                else
                    ribbonState.drafts.set(key, { value: next, raw: prior ? prior.raw : committedRaw, stored: prior ? prior.stored : committedStored, lineage: prior?.lineage ?? {}, userEdited: true });
                updateDraftStatus();
            };
            input.addEventListener('input', rememberDraft);
            if (input.tagName === 'SELECT' || listControl)
                input.addEventListener('change', rememberDraft);
            if ((input.tagName === 'SELECT' && p.type !== 'node' && (!input.multiple || key === 'outputs')) || (input.tagName === 'INPUT' && (0, ribbon_model_js_1.ribbonControl)(p, {}).form === 'segments')) {
                // The visual control stages a draft through the hidden select; Save commits it like the list did.
                const host = element('span', null, 'll-choice-host');
                row.insertBefore(host, input);
                const labelText = label.lastElementChild?.textContent ?? '';
                const stage = (target, v) => { if (v === undefined)
                    return; if (target.multiple) {
                    const set = new Set(Array.isArray(v) ? v : []);
                    for (const o of target.options)
                        o.selected = set.has(o.value);
                }
                else if (target.tagName === 'SELECT') {
                    if (![...target.options].some(o => o.value === ''))
                        target.append(new Option('', ''));
                    target.value = v == null ? '' : String(v);
                }
                else
                    target.value = v == null ? '' : String(v); target.dispatchEvent(new Event('input', { bubbles: true })); target.dispatchEvent(new Event('change', { bubbles: true })); };
                const other = k => rows.find(r => r.property.key === k);
                fieldState.paint = ribbon => {
                    const role = ribbon.roles.get(key)?.role, link = role ? ribbon.links.get(ribbon.roles.get(key).link) : null, current = input.multiple ? [...input.selectedOptions].map(o => o.value).filter(Boolean) : input.value === '' ? null : input.value;
                    const name = role === 'linked' && !link.setting.shared ? link.setting.label : role === 'linear' ? 'Linear in document' : labelText;
                    label.querySelector('.ll-label-value')?.remove();
                    if (label.lastElementChild)
                        label.lastElementChild.textContent = name;
                    // A field named like its group shows the group title only, as in the outline editor.
                    {
                        const placed = (0, ribbon_model_js_1.ribbonPlacement)(p, liveValues, effective);
                        label.toggleAttribute('data-ll-repeats-group', !placed.detail && name === placed.label);
                    }
                    host.replaceChildren();
                    input.hidden = false;
                    label.classList.remove('ll-visually-hidden');
                    fieldState.companions = [];
                    if (key === 'valign' && other('halign'))
                        return;
                    // A presentation-only layout staged from the linked gallery is shown in the gallery until it is saved.
                    // A saved presentation-only layout is the linked value too.
                    const layoutGallery = role === 'linked' && link.setting.key === 'layout' && key === link.setting.shared;
                    const staged = layoutGallery ? (ribbonState.drafts.has(link.setting.presentation) ? liveValues[link.setting.presentation] : link.presentationOnly ?? undefined) : undefined;
                    let control = role === 'linear' ? (0, ribbon_linking_js_1.linearControl)(link, current) : (0, ribbon_model_js_1.ribbonControl)(p, liveValues, staged ?? current);
                    if (key === 'halign' && other('valign')) {
                        const v = other('valign');
                        fieldState.companions = [v];
                        input.hidden = true;
                        label.classList.add('ll-visually-hidden');
                        const grid = (0, ribbon_view_js_1.ribbonAlignGrid)(document, { h: control, v: (0, ribbon_model_js_1.ribbonControl)(v.property, liveValues, v.input.value === '' ? null : v.input.value) }, writes => { for (const w of writes)
                            stage(other(w.key).input, w.input); });
                        host.append(grid);
                        fieldState.help?.describe(grid);
                        return;
                    }
                    if (!['toggle', 'segments', 'gallery', 'swatches', 'outputs'].includes(control.form))
                        return;
                    input.hidden = true;
                    if (control.form === 'toggle')
                        label.classList.add('ll-visually-hidden');
                    if (control.form === 'outputs') {
                        const visual = (0, ribbon_view_js_1.ribbonChoiceControl)(document, control, { label: name, commit: choice => stage(input, choice) });
                        host.append(visual);
                        (0, ribbon_view_js_1.placeValueWord)(label, visual);
                        fieldState.help?.describe(visual);
                        return;
                    }
                    const commit = role === 'linear' ? () => { if (control.locked)
                        return; for (const w of (0, ribbon_linking_js_1.linearInDocument)(current !== 'flow'))
                        stage(input, w.input); }
                        : role === 'linked' ? choice => { for (const w of (0, ribbon_linking_js_1.linkedEdit)(link.setting, choice, ribbonInput.storedValues)) {
                            const row = other(w.key);
                            if (row)
                                stage(row.input, w.input);
                        } }
                            : choice => stage(input, choice);
                    if (role === 'linked')
                        fieldState.companions = [link.setting.shared, link.setting.presentation, link.setting.document].filter(k => k && k !== key).map(other).filter(Boolean);
                    const visual = (0, ribbon_view_js_1.ribbonChoiceControl)(document, control, { label: control.label ?? name, commit, valueWord: ['gallery', 'swatches'].includes(control.form) || ['visibility', 'structure'].includes(key), unsetLabel: (0, ribbon_model_js_1.ribbonEmptyLabel)(p, liveValues) });
                    host.append(visual);
                    (0, ribbon_view_js_1.placeValueWord)(label, visual);
                    fieldState.help?.describe(visual);
                };
            }
            if (p.validation === 'length' && input.tagName === 'INPUT' && !input.placeholder)
                input.placeholder = 'e.g. 2em';
            // fill-slide-footer-from-publication: an empty footer text follows the profile or the Template.
            if (/^footer_(left|center|right)$/.test(key) && input.tagName === 'INPUT')
                input.placeholder = (0, ribbon_model_js_1.ribbonEmptyLabel)(p, liveValues);
            fieldState.help = (0, property_help_js_1.appendPropertyHelp)(row, (0, ribbon_model_js_1.ribbonHelpProperty)(p, liveValues), { value: liveValues[key], control: listControl?.entry ?? input });
            input.addEventListener('change', () => {
                try {
                    liveValues[p.key] = p.choices ? (input.multiple ? [...input.selectedOptions].filter(o => o.value).map(o => o.value) : input.value || undefined) : read();
                    if (p.key === 'date_mode' && !input.value)
                        liveValues.date_mode = (0, publication_metadata_js_1.resolvedDateMode)({ ...liveValues, date_mode: undefined });
                    if (['text', 'url', 'textarea'].includes(input.type))
                        fieldState.help?.update(liveValues[p.key]);
                    else
                        applyConditions();
                }
                catch { /* Saving reports invalid input; no implicit write occurs. */ }
            });
            const saveStatus = element('span', null, 'muted');
            saveStatus.setAttribute('role', 'status');
            row.append(saveStatus);
            const buttons = element('div', null, 'actions');
            const save = element('button', 'Save'), clear = element('button', p.key === 'visibility' ? 'Reset' : 'Clear local value');
            if (p.key === 'visibility')
                clear.setAttribute('aria-label', 'Reset visibility to default');
            save.dataset.llExplicitCommit = clear.dataset.llExplicitCommit = 'true';
            const saveValue = async (clearValue, automatic = false) => {
                const pending = ribbonState.drafts.get(key);
                const baselineNode = structuredClone(node);
                if (pending) {
                    if (pending.raw === undefined)
                        delete baselineNode[(0, model_js_1.entityIdent)(installed)];
                    else
                        baselineNode[(0, model_js_1.entityIdent)(installed)] = pending.raw;
                }
                if (p.type !== 'node' && (p.choices || p.cardinality !== 'many')) {
                    if (automatic && !pending?.userEdited)
                        return;
                    const inputValue = clearValue ? (p.choices && p.cardinality === 'many' ? [] : null) : (0, authoring_contract_js_1.completeLength)(p, pending?.value ?? input.value);
                    const write = verified => {
                        if (!automatic && (selection !== renderTarget || selectionToken !== renderToken))
                            throw new Error('Selection changed. Refresh before saving.');
                        const baseline = verified ? (0, model_js_1.attr)(verified.node, (0, model_js_1.entityIdent)(installed)) : pending ? pending.raw : committedRaw;
                        if (baseline === undefined)
                            delete baselineNode[(0, model_js_1.entityIdent)(installed)];
                        else
                            baselineNode[(0, model_js_1.entityIdent)(installed)] = baseline;
                        const stored = { ...storedValues, [key]: verified ? verified.stored : pending ? pending.stored : committedStored };
                        if ((0, outline_fields_js_1.isOutputCaption)(key)) {
                            Object.assign(stored, storedValues);
                            for (const field of ['figure_caption', 'presentation_figure_caption', 'document_figure_caption']) {
                                const ident = (0, model_js_1.entityIdent)(inv.properties.get(field));
                                baselineNode[ident] = (0, model_js_1.attr)(node, ident);
                            }
                        }
                        return (0, outline_fields_js_1.saveRibbonText)({ gateway, installer, schema, inv, model: { uuid: renderTarget, node: baselineNode, context: contextualModel?.context, storedValues: stored }, graph: renderToken, key, input: inputValue, visibilityMigration, defaultSettings: getDefaults(renderToken) });
                    };
                    const acknowledge = result => {
                        committedInput = inputValue ?? '';
                        committedRaw = (0, model_js_1.attr)(result.node, (0, model_js_1.entityIdent)(installed));
                        committedStored = result.stored;
                        ribbonInput.storedValues[key] = result.stored;
                        if (p.export?.path === 'figure.caption') {
                            const changes = result.captionChanges ?? { [key]: result.stored };
                            Object.assign(storedValues, changes);
                            Object.assign(liveValues, changes);
                            for (const field of Object.keys(changes)) {
                                const ident = (0, model_js_1.entityIdent)(inv.properties.get(field));
                                node[ident] = (0, model_js_1.attr)(result.node, ident);
                            }
                            for (const row of rows)
                                row.refreshCaption?.();
                            applyConditions();
                        }
                        if (!ribbonState.drafts.has(key))
                            row.dataset.llInvalid = 'false';
                        saveStatus.textContent = 'Saved';
                        updateDraftStatus();
                        decorator.schedule();
                        outline.schedule();
                    };
                    if (pending && !clearValue) {
                        pending.lineage ?? (pending.lineage = {});
                        pending.lineage.started = true;
                        if (automatic && pending.lineage.failed)
                            return;
                        saveStatus.textContent = 'Saving…';
                        await ribbonSaves.requestSave(ribbonState.drafts, key, pending, write, acknowledge, automatic);
                    }
                    else if (clearValue) {
                        await ribbonSaves.enqueue(async () => {
                            const result = await write();
                            if (ribbonState.drafts.get(key) === pending) {
                                ribbonState.drafts.delete(key);
                                input.value = '';
                                if (key === 'visibility' || key === 'slide_type') {
                                    liveValues[key] = result.stored;
                                    applyConditions();
                                }
                            }
                            acknowledge(result);
                        });
                    }
                }
                else
                    await mutateSelected(async (uuid, session) => {
                        const latest = await gateway.block(uuid);
                        if (JSON.stringify((0, model_js_1.attr)(latest, (0, model_js_1.entityIdent)(installed))) !== JSON.stringify((0, model_js_1.attr)(baselineNode, (0, model_js_1.entityIdent)(installed))))
                            throw new Error('This field changed elsewhere. Refresh and review before saving.');
                        const known = new Map([...inv.tags].map(([k, e]) => [(0, model_js_1.entityId)(e), k]));
                        if (!(0, model_js_1.inheritedPropertyKeys)(schema, (0, style_engine_js_1.tagKeyClosure)((0, api_js_1.directTagIds)(latest), known, await gateway.parentEdges())).includes(key))
                            throw new Error('The node type changed. Refresh before editing.');
                        const value = clearValue ? null : read();
                        await gateway.setValue(uuid, installed, value, { entityId: p.type === 'node' });
                        await session.check();
                        const after = await gateway.block(uuid), stored = (0, model_js_1.attr)(after, (0, model_js_1.entityIdent)(installed));
                        const normalize = v => Array.isArray(v) ? JSON.stringify([...v].sort()) : JSON.stringify(v ?? null);
                        if (normalize(p.type === 'node' ? ((0, model_js_1.referenceIds)(stored).length ? (0, model_js_1.referenceIds)(stored) : null) : stored) !== normalize(p.type === 'node' ? (value == null ? null : Array.isArray(value) ? value : [value]) : value))
                            throw new Error(`Stored ${p.label} failed read-back verification.`);
                        if (ribbonState.drafts.get(key) === pending)
                            ribbonState.drafts.delete(key);
                    }, renderTarget, renderToken);
            };
            fieldState.save = async () => {
                if (listControl && save.disabled)
                    return;
                const controls = listControl ? [save, ...listControl.root.querySelectorAll('input,button')] : [];
                const previous = controls.map(control => control.disabled);
                controls.forEach(control => { control.disabled = true; });
                try {
                    await saveValue(false);
                    for (const companion of fieldState.companions ?? [])
                        if (ribbonState.drafts.has(companion.property.key))
                            await companion.save();
                }
                catch (error) {
                    saveStatus.textContent = error.message;
                    row.dataset.llInvalid = 'true';
                    (0, ribbon_view_js_1.updateDetailIndicators)(editor);
                    throw error;
                }
                finally {
                    controls.forEach((control, index) => { control.disabled = previous[index]; });
                }
            };
            if (!listControl && p.cardinality === 'one')
                (0, ribbon_text_input_js_1.saveTextOnLeave)(input, async () => {
                    try {
                        await saveValue(false, true);
                    }
                    catch (error) {
                        saveStatus.textContent = error.message;
                        row.dataset.llInvalid = 'true';
                        (0, ribbon_view_js_1.updateDetailIndicators)(editor);
                        report(error.message);
                    }
                }, () => selection === renderTarget && selectionToken === renderToken);
            save.addEventListener('click', handled(fieldState.save));
            clear.addEventListener('click', handled(() => saveValue(true)));
            buttons.append(save);
            if (!listControl)
                buttons.append(clear);
            row.append(buttons);
            groupFor(p).append(row);
        }
        if (liveValues.block_type === 'browser') {
            const box = element('details'), project = element('input'), port = element('input');
            const preview = element('p', null, 'muted'), apply = element('button', 'Create live coding pair');
            project.placeholder = 'Relative project folder';
            const mode = element('select');
            mode.setAttribute('aria-label', 'Preview source');
            mode.append(new Option('Local preview port', 'port'), new Option('Presentation service', 'service'));
            port.placeholder = 'Preview port';
            for (const field of [project, port])
                field.setAttribute('aria-label', field.placeholder);
            const describe = () => {
                try {
                    const [a, b] = (0, browser_fields_js_1.liveCodingPair)(project.value, port.value, mode.value);
                    preview.textContent = 'Locked Editor · ' + a.values.project_directory + ' | Preview · ' + (b.values.browser_service ? 'Service ' + b.values.browser_service + ' (select in Composition and enable in the app)' : 'localhost:' + b.values.port) + '. Starts no services.';
                    apply.disabled = false;
                }
                catch (error) {
                    preview.textContent = error.message;
                    apply.disabled = true;
                }
            };
            mode.onchange = () => {
                port.placeholder = mode.value === 'service' ? 'Service ID' : 'Preview port';
                port.setAttribute('aria-label', port.placeholder);
                port.value = mode.value === 'service' ? 'vite' : '';
                describe();
            };
            project.oninput = port.oninput = describe;
            describe();
            box.append(element('summary', 'Live Coding'), project, mode, port, preview, apply);
            editor.append(box);
            apply.onclick = handled(async () => {
                const pair = (0, browser_fields_js_1.liveCodingPair)(project.value, port.value, mode.value);
                const guard = async () => {
                    if (selection !== renderTarget || selectionToken !== renderToken || await gateway.graphToken() !== renderToken)
                        throw Error('Graph or selection changed.');
                    const parent = await gateway.block(renderTarget);
                    if (!parent || !(0, api_js_1.directTagIds)(parent).includes((0, model_js_1.entityId)(inv.tags.get('browser'))) ||
                        JSON.stringify((0, model_js_1.attr)(parent, 'block/parent')) !== JSON.stringify((0, model_js_1.attr)(node, 'block/parent')))
                        throw Error('Browser changed. Refresh before creating the pair.');
                    return parent;
                };
                const write = fn => installer.exclusive(async () => {
                    const session = await installer.session();
                    if (session.token !== renderToken)
                        throw Error('Graph changed.');
                    await guard();
                    await session.write(fn);
                });
                const read = async () => {
                    const children = await gateway.browserChildren(await guard());
                    return Promise.all(children.map(async (child) => {
                        const model = await (0, outline_fields_js_1.outlineModel)(child, schema, inv, gateway, edges);
                        const values = Object.fromEntries(schema.properties.filter(p => p.export?.path?.startsWith('browser.'))
                            .map(p => [p.key, model?.storedValues[p.key]]));
                        return { title: (0, model_js_1.entityTitle)(child), uuid: (0, model_js_1.entityUuid)(child), kind: model?.values.block_type, model, values };
                    }));
                };
                apply.disabled = true;
                try {
                    await (0, browser_fields_js_1.applyLiveCodingPreset)(pair, { read,
                        create: title => write(() => gateway.appendBrowserPane(renderTarget, title)),
                        tag: uuid => write(() => gateway.addBlockTag(uuid, inv.tags.get('browser-pane'))),
                        save: async (row, key, input) => {
                            await guard();
                            return (0, outline_fields_js_1.saveOutlineField)({ gateway, installer, schema, inv, model: row.model, graph: renderToken, key, input });
                        } });
                    preview.textContent = 'Editor and Preview saved and verified.';
                    outline.schedule();
                }
                catch (error) {
                    const observed = await read().catch(() => null);
                    preview.textContent = 'Stopped. ' + (observed ? 'Current blocks: ' + observed.map(r => r.title).join(', ') + '. ' : '') + error.message;
                    apply.disabled = false;
                    throw error;
                }
            });
        }
        const presetModel = { values: liveValues, types: effective, keys };
        const presets = (0, authoring_presets_js_1.availablePresets)(schema, presetModel);
        if (presets.length) {
            const presetRow = element('div', null, 'field-group'), select = element('select'), preview = element('p', null, 'muted'), stage = element('button', 'Preview preset'), apply = element('button', 'Apply preview');
            const baseline = await (0, outline_fields_js_1.outlineModel)(node, schema, inv, gateway, edges);
            let pending = [];
            apply.disabled = true;
            select.setAttribute('aria-label', 'Authoring preset');
            for (const p of presets)
                select.append(new Option(p.label, p.key));
            const invalidate = () => { pending = []; apply.disabled = true; preview.textContent = 'Settings changed. Preview the preset again before applying it.'; };
            select.addEventListener('change', invalidate);
            for (const { input } of rows)
                input?.addEventListener('input', () => { if (pending.length)
                    invalidate(); });
            stage.addEventListener('click', () => {
                try {
                    const changes = (0, authoring_presets_js_1.preparePreset)(schema, presetModel, select.value);
                    for (const change of changes) {
                        const field = rows.find(r => r.property.key === change.key);
                        if (!field?.input)
                            throw new Error('Install all preset fields first.');
                    }
                    for (const change of changes) {
                        const field = rows.find(r => r.property.key === change.key);
                        field.input.value = change.input;
                        field.listControl?.render(field.input.value);
                        const prior = ribbonState.drafts.get(change.key);
                        ribbonState.drafts.set(change.key, { value: change.input, raw: prior ? prior.raw : (0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(inv.properties.get(change.key))) });
                        liveValues[change.key] = change.input;
                        const group = field.row.closest('details');
                        if (group)
                            group.open = true;
                    }
                    pending = changes;
                    apply.disabled = !pending.length;
                    preview.textContent = `Preview: ${changes.map(c => `${c.label} → ${c.display}`).join('; ')}. Apply preview to save these settings. No content or tags were changed.`;
                    applyConditions();
                }
                catch (error) {
                    preview.textContent = error.message;
                }
            });
            apply.addEventListener('click', handled(async () => {
                const controls = [...editor.querySelectorAll('input,select,textarea,button')].map(input => [input, input.disabled]);
                for (const [input] of controls)
                    input.disabled = true;
                let saved = 0;
                try {
                    while (pending.length) {
                        if (selection !== renderTarget || selectionToken !== renderToken)
                            throw new Error('Selection changed. Refresh before applying the preset.');
                        const change = pending[0];
                        await ribbonSaves.enqueue(() => (0, outline_fields_js_1.saveOutlineField)({ gateway, installer, schema, inv, model: baseline, graph: renderToken, key: change.key, input: change.input, visibilityMigration, defaultSettings: getDefaults(renderToken) }));
                        pending.shift();
                        ribbonState.drafts.delete(change.key);
                        saved++;
                    }
                    decorator.schedule();
                    outline.schedule();
                    await renderInspector();
                    report(`Preset applied: ${saved} settings saved and verified.`);
                }
                catch (error) {
                    preview.textContent = `${saved} settings saved; ${pending.length} remaining. ${error.message}`;
                    throw error;
                }
                finally {
                    for (const [input, disabled] of controls)
                        input.disabled = disabled;
                    apply.disabled = !pending.length;
                }
            }));
            stage.dataset.ribbonPreview = 'true';
            presetRow.append(element('h3', 'Authoring presets'), select, stage, apply, preview);
            extraPresets = presetRow;
        }
        applyConditions();
    }
    const keepOff = fn => {
        try {
            const result = fn();
            if (typeof result === 'function')
                off.push(result);
            else if (result?.catch)
                result.catch(error => note('Optional hook: ' + (0, startup_js_1.errorText)(error)));
        }
        catch (error) {
            note('Optional hook: ' + (0, startup_js_1.errorText)(error));
        }
    };
    const changes = (0, change_notice_js_1.changeNotice)(globalThis.fetch, sdk);
    function closeToolbar() {
        if (outline.menu?.trigger?.matches('.ll-toolbar-trigger'))
            outline.menu.close(false);
    }
    function toolbarKey(event) {
        if (event.target.matches?.('.ll-toolbar-trigger') && ['Enter', ' ', 'ArrowDown'].includes(event.key)) {
            event.preventDefault();
            event.stopPropagation();
            void openToolbar();
        }
    }
    outline.doc?.addEventListener('keydown', toolbarKey, true);
    off.push(() => outline.doc?.removeEventListener('keydown', toolbarKey, true));
    off.push(changes.dispose);
    keepOff(() => sdk.DB.onChanged(event => {
        changes.notify(event);
        const scope = (0, refresh_scope_js_1.refreshScope)(event, outline.inventory?.definitions);
        if (!scope)
            runtimePromise = null;
        const refresh = outline.dataChanged(scope);
        authoring.notify(event, scope);
        if (!installer.busy) {
            decorator.dataChanged(scope);
            if (refresh)
                outline.scheduleEdit();
        }
    }));
    // The stylesheet is graph-wide. Navigation only changes the visible hosts.
    keepOff(() => sdk.App.onRouteChanged(() => {
        closeToolbar();
        if (decorator.lastError)
            decorator.schedule();
        outline.schedule(80, false);
    }));
    keepOff(() => sdk.App.onCurrentGraphChanged(handled(async () => {
        closeToolbar();
        changes.reset();
        hideInstallProgress();
        closeReview();
        setupResult('');
        currentGraph = null;
        renderSetupStatus();
        authoring.invalidate();
        ribbonSaves.invalidate();
        installer.graphChanged();
        runtimePromise = null;
        selection = null;
        selectionToken = null;
        migrationPreview = null;
        decorator.reset();
        outline.graphChanged();
        graphProbe = null;
        await probeGraph();
        if (document.getElementById('defaults').classList.contains('active'))
            await defaultsUI.load({ discard: true });
    })));
    keepOff(() => sdk.onSettingsChanged((next) => {
        const previous = settings;
        settings = { ...settings, ...next };
        if (previous.enableStyles !== settings.enableStyles || previous.showLabels !== settings.showLabels) {
            decorator.invalidate();
            outline.schedule();
        }
        if (previous.nativeAuthoring !== settings.nativeAuthoring) {
            authoring.invalidate();
            if (settings.nativeAuthoring)
                void authoring.prime().catch(e => append('Start-value tracking paused: ' + (0, startup_js_1.errorText)(e)));
        }
        if (previous.inlineControls !== settings.inlineControls || previous.showSlideReferences !== settings.showSlideReferences)
            outline.invalidate();
        if (previous.compactNativeControls !== settings.compactNativeControls || previous.nativeStructuralTags !== settings.nativeStructuralTags)
            outline.schedule();
        if (previous.nativeStructuralTags !== settings.nativeStructuralTags && document.activeElement !== $('native-structural-tags'))
            $('native-structural-tags').value = settings.nativeStructuralTags ?? native_controls_js_1.DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT;
        $('compact-native-controls').checked = settings.compactNativeControls;
        if (previous.outlineMode !== settings.outlineMode)
            outline.setDefaultMode(settings.outlineMode);
        $('inline-controls').checked = settings.inlineControls;
        $('outline-mode').value = settings.outlineMode;
        if (previous.tagPrefix !== settings.tagPrefix)
            $('prefix').value = settings.tagPrefix;
    }));
    async function probeGraph() {
        if (graphProbe)
            return graphProbe;
        graphProbe = (async () => {
            try {
                await updateGraphLabel();
                if (!disposed) {
                    note('DB graph connection verified.');
                    decorator.schedule();
                    await authoring.prime();
                }
            }
            catch (error) {
                if (!disposed) {
                    $('graph').textContent = (0, startup_js_1.errorText)(error);
                    note('Graph check: ' + (0, startup_js_1.errorText)(error));
                    $('setup-status-title').textContent = 'Graph not available';
                    $('setup-status-text').textContent = 'Open a DB graph in Logseq. Diagnostics can retry the connection.';
                }
            }
        })();
        try {
            await graphProbe;
        }
        finally {
            graphProbe = null;
        }
    }
    bind('retry-graph', () => probeGraph());
    renderSettings();
    renderSetupStatus();
    $('loaded-build').textContent = `Version ${startup_js_1.VERSION} · schema ${schema.version}`;
    $('build-identity').textContent = `Version ${startup_js_1.VERSION} / build ${globalThis.__logseqLecturerBuild?.fingerprint || 'source'} / ${globalThis.__logseqLecturerBuild?.entry || 'source entry'}`;
    if (!journal.storageAvailable)
        append('Local report storage unavailable. History remains readable for this session; use Copy report or Save report before reloading.');
    journal.routine(`Ready. Lecturer ${startup_js_1.VERSION}. Loading the extension has not changed the graph.`);
    updateGuards();
    // Deliberately detach the read-only probe from SDK startup. This is plugin
    // lifecycle work, not an automatic schema install. Every rejection is handled.
    const initialProbe = setTimeout(() => { if (!disposed)
        void probeGraph(); }, 100);
    return { open, close, dispose() {
            ribbonSaves.invalidate();
            disposed = true;
            clearTimeout(initialProbe);
            hideInstallProgress();
            for (const fn of off) {
                try {
                    fn();
                }
                catch { }
            }
            (0, property_help_js_1.disposePropertyHelp)(document);
            inspectorPicker?.dispose();
            authoring.dispose();
            outline.dispose();
            decorator.dispose();
            theme.dispose();
        } };
}
function formatPlan(p) {
    const lines = [`Graph: ${p.token}`, `Prefix: ${p.prefix}`];
    if (p.conflicts.length)
        lines.push('\nBLOCKED:', ...p.conflicts);
    lines.push('\nPlanned changes:', ...(p.changes.length ? p.changes.map(c => `${c.action}: ${c.title}`) : ['No new definitions or title changes.']));
    lines.push('Install also ensures configured tag inheritance and field associations.');
    if (p.notes.length)
        lines.push('\nNotes:', ...p.notes);
    return lines.join('\n');
}
window.__logseqLecturer = (0, startup_js_1.launch)(window.logseq, main, {
    report,
    diagnostics: text => { $('startup-diagnostics').textContent = text; },
    selectTab: name => {
        for (const tab of document.querySelectorAll('.tab'))
            tab.classList.toggle('active', tab.id === name);
    }
});

}, {"./browser-fields.js":"src/browser-fields.js","./refresh-scope.js":"src/refresh-scope.js","./change-notice.js":"src/change-notice.js","./ribbon-saves.js":"src/ribbon-saves.js","./structure-actions.js":"src/structure-actions.js","./ribbon-text-input.js":"src/ribbon-text-input.js","./formatting-presentation.js":"src/formatting-presentation.js","./ribbon-model.js":"src/ribbon-model.js","./ribbon-view.js":"src/ribbon-view.js","./ribbon-linking.js":"src/ribbon-linking.js","./property-picker.js":"src/property-picker.js","./native-structural-tags.js":"src/native-structural-tags.js","../config/native-controls.js":"config/native-controls.js","./native-diagnostics.js":"src/native-diagnostics.js","./property-glyph.js":"src/property-glyph.js","./default-settings.js":"src/default-settings.js","./defaults-ui.js":"src/defaults-ui.js","./theme.js":"src/theme.js","../config/appearance.js":"config/appearance.js","./outline-controls.js":"src/outline-controls.js","./authoring-controller.js":"src/authoring-controller.js","./authoring-defaults.js":"src/authoring-defaults.js","./native-type.js":"src/native-type.js","./publication-metadata.js":"src/publication-metadata.js","./visibility.js":"src/visibility.js","./tag-selector.js":"src/tag-selector.js","./field-ui.js":"src/field-ui.js","./property-help.js":"src/property-help.js","./content-context.js":"src/content-context.js","./authoring-contract.js":"src/authoring-contract.js","./authoring-scope.js":"src/authoring-scope.js","./authoring-presets.js":"src/authoring-presets.js","./outline-fields.js":"src/outline-fields.js","./artifact-list-control.js":"src/artifact-list-control.js","./app-component-display.js":"src/app-component-display.js","./report.js":"src/report.js","./errors.js":"src/errors.js","./startup.js":"src/startup.js","../config/schema.js":"config/schema.js","../config/styles.js":"config/styles.js","./model.js":"src/model.js","./api.js":"src/api.js","./installer.js":"src/installer.js","./setup-status.js":"src/setup-status.js","./store.js":"src/store.js","./style-engine.js":"src/style-engine.js","./node-candidates.js":"src/node-candidates.js"}],
"src/browser-fields.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.browserFieldHint = browserFieldHint;
exports.browserFieldAllowed = browserFieldAllowed;
exports.liveCodingPair = liveCodingPair;
exports.applyLiveCodingPreset = applyLiveCodingPreset;
/** The ribbon and field search explain the same containment and source rules used on save. */
function browserFieldHint(key, values) {
    if (key === 'browser_initial' || key === 'browser_locked') {
        if (!values.$context?.includes('browser')) {
            if (values.$insideBrowser)
                return 'Set Initial placement and Lock pane on the Group directly inside the Browser.';
            return 'Place this ' + (values.block_type === 'group' ? 'Group' : 'Browser Pane') +
                ' directly inside a Browser to set Initial placement and Lock pane.';
        }
        if (key === 'browser_locked' && values.browser_initial === 'tab' && values.browser_locked !== true)
            return 'Choose Shown under Initial placement before locking this tab.';
    }
    if (values.$insideBrowser && ['browser_display', 'browser_size', 'browser_height', 'browser_session'].includes(key))
        return 'Set this on the enclosing Browser.';
    const source = values.browser_source;
    if (key === 'browser_service' && source !== 'service')
        return 'Choose Service under Page source.';
    if (['project_source', 'project_key', 'project_action', 'project_step'].includes(key)) {
        if (source !== 'code-server')
            return 'Choose Code server under Page source.';
        if (key !== 'project_source' && values.project_source !== 'project')
            return 'Choose Workspace project under Project source.';
        if (key === 'project_step' && !['add', 'replace'].includes(values.project_action))
            return 'Choose Add or Replace under Project action.';
    }
    if (source === 'code-server' && values.project_source === 'project' && key === 'project_directory')
        return 'Choose Runtime directory under Project source.';
    if (!source)
        return '';
    if (key === 'browser_url' && source !== 'website')
        return 'Choose Website under Page source.';
    if ((key === 'port' || key === 'domain_preset') && source !== 'preview')
        return 'Choose Local preview under Page source, then open Connection.';
    if (key === 'project_directory' && source !== 'code-server')
        return 'Choose Code server under Page source, then open Connection.';
    return '';
}
function browserFieldAllowed(key, values) {
    return !browserFieldHint(key, values);
}
function liveCodingPair(project, port, mode = 'port') {
    project = project.trim();
    if (!project || /^(?:\/|[a-z]:)|\\|(?:^|\/)\.\.(?:\/|$)/i.test(project))
        throw Error('Choose a project relative to the code-server runtime.');
    if (mode === 'service' && !/^[a-z0-9_-]+$/.test(port))
        throw Error('Enter a runtime ID such as vite.');
    if (mode !== 'service' && (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535))
        throw Error('Enter the port of the separate preview (1–65535).');
    return [
        { title: 'Editor', values: { browser_source: 'code-server', project_directory: project, browser_locked: true } },
        { title: 'Preview', values: mode === 'service' ? { browser_source: 'service', browser_service: port } : { browser_source: 'preview', port: Number(port) } }
    ];
}
/** Each operation must re-read the parent and children. Never replace an existing value. */
async function applyLiveCodingPreset(pair, { read, create, tag, save }) {
    function verify(rows) {
        if (rows.length > pair.length)
            throw Error('Use an empty Browser.');
        for (const [index, row] of rows.entries()) {
            const expected = pair[index];
            if (row.title !== expected.title || row.kind && row.kind !== 'browser-pane' ||
                Object.entries(row.values).some(([k, v]) => v != null && v !== expected.values[k]))
                throw Error('Existing content differs from the preview. Review the Browser before retrying.');
        }
        return rows;
    }
    for (const [index, entry] of pair.entries()) {
        let rows = verify(await read());
        if (!rows[index]) {
            await create(entry.title);
            rows = verify(await read());
        }
        const uuid = rows[index]?.uuid;
        if (!uuid)
            throw Error('Could not verify the new block.');
        const check = async () => {
            const row = verify(await read())[index];
            if (row?.uuid !== uuid)
                throw Error('The child order changed.');
            return row;
        };
        if (!rows[index].kind)
            await tag(uuid);
        for (const [field, input] of Object.entries(entry.values)) {
            const row = await check();
            if (row.kind !== 'browser-pane')
                throw Error('Browser Pane tag was not stored.');
            if (row.values[field] == null)
                await save(row, field, input);
            if ((await check()).values[field] !== input)
                throw Error('Could not verify ' + field + '.');
        }
    }
    const final = verify(await read());
    if (!pair.every((entry, i) => final[i]?.kind === 'browser-pane' &&
        Object.entries(entry.values).every(([k, v]) => final[i].values[k] === v)))
        throw Error('The pair changed during creation.');
}

}, {}],
"src/refresh-scope.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshScope = refreshScope;
exports.parentFacts = parentFacts;
exports.changedDependencies = changedDependencies;
exports.sameParent = sameParent;
exports.plainParagraph = plainParagraph;
exports.unchangedTags = unchangedTags;
const model_js_1 = require("./model.js");
// DB builds can report only the post-image of a block. Accept the complete
// ordinary shape observed in Logseq DB. A partial patch is not a negative.
const fields = new Set([
    'updatedAt',
    'createdAt',
    'classPropertyIdents',
    'parent',
    'txId',
    'id',
    'positionedProperties',
    'refsCount',
    'rawTitle',
    'uuid',
    'order',
    'title',
    'page',
    'hasChildren?',
]);
const identity = (row) => Number.isSafeInteger(row?.id) && row.id > 0 && model_js_1.UUID_RE.test(row.uuid);
const empty = (items) => items == null || (Array.isArray(items) && !items.length);
function ordinary(row, typeIdent) {
    const journal = row.tags?.[0]?.ident === 'logseq.class/Journal' &&
        Number.isSafeInteger(row.journalDay) &&
        /^\d{8}$/.test(String(row.journalDay));
    const page = typeof row.name === 'string' &&
        !row.parent &&
        !row.page &&
        row.tags?.length === 1 &&
        (journal || row.tags[0]?.ident === 'logseq.class/Page');
    if (!page && (!identity(row.page) || !identity(row.parent) || typeof row.order !== 'string'))
        return false;
    return (Object.keys(row).every((key) => fields.has(key) || (page && (key === 'name' || key === 'tags' || (journal && key === 'journalDay')))) &&
        typeof row['hasChildren?'] === 'boolean' &&
        typeof row.title === 'string' &&
        row.title === row.rawTitle &&
        row.refsCount === 0 &&
        Array.isArray(row.classPropertyIdents) &&
        (!row.classPropertyIdents.length ||
            (typeIdent &&
                row.classPropertyIdents.every((ident) => typeof ident === 'string' &&
                    ident.startsWith('plugin.property.logseq-lecturer/') &&
                    ident !== typeIdent))) &&
        row.positionedProperties &&
        !Object.keys(row.positionedProperties).length);
}
// Opening a page can create the native "Unlinked references" view. The SDK
// reports its hidden system page alongside it. Verify the pair, including
// ownership and the absence of other tags or fields, before narrowing scope.
function nativeView(rows) {
    if (rows.length !== 2)
        return false;
    const page = rows.find((row) => row['builtIn?'] === true && row['hide?'] === true);
    const view = rows.find((row) => row.featureType === 'unlinked-references');
    if (!page ||
        !view ||
        page === view ||
        page.name !== '$$$views' ||
        !identity(view.viewFor) ||
        view.groupByProperty?.ident !== 'block/page' ||
        view.type?.ident !== 'logseq.property.view/type.list' ||
        ![view.page, view.parent].every((ref) => ref?.id === page.id && ref.uuid === page.uuid))
        return false;
    const parent = { ...page }, child = { ...view };
    for (const key of ['builtIn?', 'hide?'])
        delete parent[key];
    for (const key of ['featureType', 'viewFor', 'type', 'groupByProperty', 'sortGroupsDesc?'])
        delete child[key];
    return ordinary(parent) && ordinary(child);
}
// Unknown changes can affect definitions, including the first schema installed
// outside the plugin. Never infer absence from a page route or a missing model.
function refreshScope(event, definitions) {
    const rows = event?.blocks;
    if (!Array.isArray(rows) ||
        !rows.length ||
        rows.length > 100 ||
        !empty(event.txData) ||
        !empty(event.deletedBlockUuids) ||
        !empty(event['deleted-block-uuids']))
        return null;
    const ids = new Set(), uuids = new Set();
    for (const row of rows) {
        if (!identity(row) || ids.has(row.id) || uuids.has(row.uuid) || definitions?.has(row.uuid))
            return null;
        ids.add(row.id);
        uuids.add(row.uuid);
    }
    if (nativeView(rows))
        return { rows, ids, uuids, plain: true, nativeView: true };
    const tagged = rows.filter((row) => !ordinary(row));
    if (!tagged.length)
        return { rows, ids, uuids, plain: true };
    // Native tagged paragraph edits may have display metadata or custom fields.
    // Limit style reads to their projections only when these are content rows.
    if (tagged.every((row) => identity(row.page) &&
        identity(row.parent) &&
        typeof row.order === 'string' &&
        !(0, model_js_1.entityIdent)(row) &&
        !row.name &&
        Array.isArray(row.tags) &&
        row.tags.length &&
        row.tags.every((tag) => identity(tag) && (0, model_js_1.entityIdent)(tag).startsWith('plugin.class.logseq-lecturer/')))) {
        return { rows, ids, uuids, plain: false, tagged: new Set(tagged.map((row) => row.uuid)) };
    }
    return null;
}
// A move also reports stationary parents. Their child count can change without
// changing containment or the inputs read by their descendants.
function parentFacts(node) {
    if (!node || (0, model_js_1.entityIdent)(node) || (0, model_js_1.attr)(node, 'block/link'))
        return null;
    return {
        id: (0, model_js_1.entityId)(node),
        title: (0, model_js_1.entityTitle)(node),
        parent: (0, model_js_1.entityId)((0, model_js_1.attr)(node, 'block/parent')),
        order: (0, model_js_1.attr)(node, 'block/order'),
        tags: (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags')),
    };
}
function changedDependencies(scope, cache) {
    const changed = new Set(scope.ids);
    for (const row of scope.rows) {
        const entry = cache.get(row.uuid), before = entry?.facts;
        if (!before ||
            entry.model ||
            before.id !== row.id ||
            before.title !== row.title ||
            before.parent !== row.parent?.id ||
            before.order !== row.order)
            continue;
        const tags = row.tags ?? [];
        if (before.tags.length === tags.length && before.tags.every((id, i) => tags[i].id === id))
            changed.delete(row.id);
    }
    return changed;
}
// Compare actual native inputs of a tagged parent, never just expanded SDK
// tags. Updated timestamps do not affect ordering, content or eligibility.
function sameParent(before, after) {
    if (!before || !after || !Number.isSafeInteger((0, model_js_1.entityId)(before)) || (0, model_js_1.entityId)(before) !== (0, model_js_1.entityId)(after))
        return false;
    const inputs = (node) => Object.keys(node)
        .filter((key) => ![':block/updated-at', 'block/updated-at', 'updatedAt'].includes(key))
        .sort()
        .map((key) => [key, node[key]]);
    return JSON.stringify(inputs(before)) === JSON.stringify(inputs(after));
}
// A complete native paragraph with no formatting syntax can never expose
// contextual fields, even if its parent is a Slide. Only use this as a
// negative decision. Full native reads still supply every editable model.
function plainParagraph(row) {
    return row.parent && row.title.length <= 4096 && /^[\p{L}\p{M}\p{N}\p{Zs}.,!?():;'"’-]*$/u.test(row.title);
}
// A Slide reported alongside a moving paragraph does not need another
// defaults check if its complete post-image matches the tracked tag set.
function unchangedTags(row, before, typeIdent) {
    if (!before ||
        before.uuid !== row.uuid ||
        before.type.length ||
        before.tags.length !== row.tags.length ||
        !row.tags.every((tag) => before.tags.includes(tag.id)))
        return false;
    const { tags, ...rest } = row;
    // Logseq expands the identifiers of fields available on the class even
    // when none has a value. A class offering Block type still needs read-back.
    return ordinary(rest, typeIdent);
}

}, {"./model.js":"src/model.js"}],
"src/model.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.entityIdent = exports.authoredTitle = exports.entityTitle = exports.entityUuid = exports.entityId = exports.identity = exports.DEFAULT_TAG_PREFIX = exports.KEY_PREFIX = exports.PLUGIN_ID = exports.LECTURER_IDENTITY = exports.UUID_RE = void 0;
exports.uuidV5 = uuidV5;
exports.nativeIdentity = nativeIdentity;
exports.normalizePrefix = normalizePrefix;
exports.attr = attr;
exports.referenceIds = referenceIds;
exports.keyword = keyword;
exports.propertyType = propertyType;
exports.propertyCardinality = propertyCardinality;
exports.assertOwned = assertOwned;
exports.topologicalTags = topologicalTags;
exports.validateSchema = validateSchema;
exports.resolveSchema = resolveSchema;
exports.inheritedPropertyKeys = inheritedPropertyKeys;
exports.mergeSnapshots = mergeSnapshots;
const conditions_js_1 = require("./conditions.js");
const sha1_js_1 = require("./sha1.js");
exports.UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const URL_NAMESPACE = '6ba7b811-9dad-11d1-80b4-00c04fd430c8';
/** UUID v5 for stable schema identities; no secure-context/WebCrypto dependency. */
async function uuidV5(name, namespace) {
    if (!exports.UUID_RE.test(namespace))
        throw new Error('Invalid UUID namespace.');
    const bytes = Uint8Array.from(namespace.replaceAll('-', '').match(/../g), h => parseInt(h, 16));
    const text = new TextEncoder().encode(name);
    const input = new Uint8Array(bytes.length + text.length);
    input.set(bytes);
    input.set(text, bytes.length);
    const hash = (0, sha1_js_1.sha1)(input).slice(0, 16);
    hash[6] = (hash[6] & 15) | 80;
    hash[8] = (hash[8] & 63) | 128;
    const s = [...hash].map(x => x.toString(16).padStart(2, '0')).join('');
    return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
/**
 * Native identity of a plugin namespace: plugin ID (which the host uses to
 * namespace owned definitions), API-key prefix, deterministic UUID namespace
 * for tags and choices, and the default tag title prefix.
 */
function nativeIdentity({ pluginId, keyPrefix, uuidNamespace, defaultTagPrefix }) {
    let namespacePromise;
    return Object.freeze({
        pluginId, keyPrefix, uuidNamespace, defaultTagPrefix,
        propertyIdent: apiKey => `plugin.property.${pluginId}/${apiKey}`,
        classNamespace: `plugin.class.${pluginId}/`,
        async identity(key) {
            namespacePromise ?? (namespacePromise = uuidV5(uuidNamespace, URL_NAMESPACE));
            return uuidV5(key, await namespacePromise);
        },
    });
}
exports.LECTURER_IDENTITY = nativeIdentity({
    pluginId: 'logseq-lecturer', keyPrefix: 'logseq_lecturer_',
    uuidNamespace: 'urn:logseq-lecturer:schema', defaultTagPrefix: 'll.',
});
exports.PLUGIN_ID = exports.LECTURER_IDENTITY.pluginId;
exports.KEY_PREFIX = exports.LECTURER_IDENTITY.keyPrefix;
exports.DEFAULT_TAG_PREFIX = exports.LECTURER_IDENTITY.defaultTagPrefix;
const identity = key => exports.LECTURER_IDENTITY.identity(key);
exports.identity = identity;
function normalizePrefix(input) {
    const value = String(input ?? '').trim().replace(/\.$/, '');
    if (!/^[a-z][a-z0-9_-]{0,31}$/.test(value))
        throw new Error('Use 1-32 lowercase letters, digits, _ or -, starting with a letter (for example ll.).');
    return `${value}.`;
}
function attr(entity, key) {
    if (!entity || typeof entity !== 'object')
        return undefined;
    const k = key.replace(/^:/, '');
    for (const alias of [k, `:${k}`, k.split('/').at(-1)]) {
        if (Object.hasOwn(entity, alias))
            return entity[alias];
    }
    return undefined;
}
const entityId = e => typeof e === 'number' ? e : attr(e, 'db/id');
exports.entityId = entityId;
const entityUuid = e => attr(e, 'block/uuid');
exports.entityUuid = entityUuid;
const entityTitle = e => attr(e, 'block/title') ?? e?.originalName ?? e?.name ?? '';
exports.entityTitle = entityTitle;
/** The property title an author chose, or '' while the property still carries the key that the
 * host assigns as the title of a new property. That creation default is not a label. */
const authoredTitle = (spec, entity) => {
    const title = String((0, exports.entityTitle)(entity)), text = title.trim().toLowerCase();
    return text && ![spec?.apiKey, exports.KEY_PREFIX + spec?.key, spec?.key].some(key => key && String(key).toLowerCase() === text) ? title : '';
};
exports.authoredTitle = authoredTitle;
const entityIdent = e => String(attr(e, 'db/ident') ?? '').replace(/^:/, '');
exports.entityIdent = entityIdent;
function referenceIds(value) {
    return (Array.isArray(value) ? value : value == null ? [] : [value]).map(exports.entityId).filter(Number.isInteger);
}
function keyword(value) { return String(value ?? '').replace(/^:/, ''); }
function propertyType(e) { return keyword(attr(e, 'logseq.property/type') ?? e?.type); }
function propertyCardinality(e) {
    const value = attr(e, 'db/cardinality') ?? e?.schema?.cardinality;
    return value == null ? null : keyword(value).split('/').at(-1);
}
function assertOwned(entity, kind) {
    const expected = `plugin.${kind}.${exports.PLUGIN_ID}/`;
    if (!(0, exports.entityIdent)(entity).startsWith(expected))
        throw new Error(`Refusing to change an entity not owned by ${exports.PLUGIN_ID}: ${(0, exports.entityTitle)(entity)} (${(0, exports.entityIdent)(entity) || 'no ident'}). Python/API-created schema requires an explicit migration.`);
}
function topologicalTags(tags) {
    const map = new Map(tags.map(t => [t.key, t])), done = new Set(), active = new Set(), out = [];
    function visit(key) {
        if (done.has(key))
            return;
        if (active.has(key))
            throw new Error(`Tag inheritance cycle at ${key}.`);
        const tag = map.get(key);
        if (!tag)
            throw new Error(`Unknown parent tag: ${key}.`);
        active.add(key);
        for (const parent of tag.parents ?? [])
            visit(parent);
        active.delete(key);
        done.add(key);
        out.push(tag);
    }
    for (const tag of tags)
        visit(tag.key);
    return out;
}
function validateSchema(schema) {
    if (!schema || !Number.isInteger(schema.version) || !Array.isArray(schema.tags) || !Array.isArray(schema.properties))
        throw new Error('Schema needs version, tags[], and properties[].');
    const tagKeys = new Set(), names = new Set(), propertyKeys = new Set();
    for (const tag of schema.tags) {
        if (!/^[a-z][a-z0-9-]*$/.test(tag.key) || tagKeys.has(tag.key))
            throw new Error(`Invalid or duplicate tag key: ${tag.key}`);
        if (!/^[A-Za-z][A-Za-z0-9_.-]*$/.test(tag.name) || names.has(tag.name.toLowerCase()))
            throw new Error(`Invalid or duplicate tag name: ${tag.name}`);
        if (!Array.isArray(tag.parents) || !Array.isArray(tag.properties))
            throw new Error(`Tag ${tag.key} needs parents[] and properties[].`);
        tagKeys.add(tag.key);
        names.add(tag.name.toLowerCase());
    }
    for (const p of schema.properties) {
        if (!/^[a-z][a-z0-9_]*$/.test(p.key) || propertyKeys.has(p.key))
            throw new Error(`Invalid or duplicate property key: ${p.key}`);
        propertyKeys.add(p.key);
        if (!['default', 'number', 'node', 'date', 'checkbox', 'url'].includes(p.type))
            throw new Error(`Unsupported datatype: ${p.type}`);
        if (!['one', 'many'].includes(p.cardinality))
            throw new Error(`Invalid cardinality: ${p.key}`);
        if (typeof p.label !== 'string' || !p.label.trim())
            throw new Error(`Property ${p.key} needs a label.`);
        if (p.choices) {
            if (p.type !== 'default' || !Array.isArray(p.choices) || !p.choices.length)
                throw new Error(`Choices currently require a non-empty text choice list: ${p.key}`);
            const ids = new Set(), labels = new Set();
            for (const c of p.choices) {
                if (!/^[a-z0-9][a-z0-9-]*$/.test(c.key) || ids.has(c.key) || !c.label || labels.has(c.label.toLowerCase()))
                    throw new Error(`Invalid or duplicate choice in ${p.key}`);
                ids.add(c.key);
                labels.add(c.label.toLowerCase());
                if (c.kinds && (!Array.isArray(c.kinds) || c.kinds.some(k => !['content', 'table'].includes(k))))
                    throw new Error(`Invalid choice context: ${p.key}`);
            }
        }
        if (p.nodeTags && (p.type !== 'node' || p.nodeTags.some(k => !tagKeys.has(k))))
            throw new Error(`Invalid nodeTags for ${p.key}`);
    }
    for (const tag of schema.tags) {
        for (const key of tag.properties)
            if (!propertyKeys.has(key))
                throw new Error(`Unknown property ${key} on ${tag.key}`);
        for (const key of tag.contexts ?? [])
            if (!tagKeys.has(key))
                throw new Error(`Unknown context ${key}`);
    }
    for (const p of schema.properties) {
        if (p.ui?.showWhen)
            (0, conditions_js_1.validateCondition)(p.ui.showWhen, propertyKeys);
        for (const c of p.choices ?? [])
            if (c.when)
                (0, conditions_js_1.validateCondition)(c.when, propertyKeys);
        if (p.ui?.content && (!Array.isArray(p.ui.content) || p.ui.content.some(k => !schema.authoring?.contentKinds?.includes(k))))
            throw new Error(`Unknown content kind: ${p.key}`);
        if (p.export && (!['shared', 'presentation', 'document'].includes(p.export.target) || typeof p.export.path !== 'string' || !Array.isArray(p.export.legacy)))
            throw new Error(`Invalid export contract: ${p.key}`);
        if (p.ui?.hideWhenEmpty !== undefined && typeof p.ui.hideWhenEmpty !== 'boolean')
            throw new Error(`hideWhenEmpty must be boolean: ${p.key}`);
    }
    for (const p of schema.properties)
        if (p.nativeDefaultChoice !== undefined && (p.cardinality !== 'one' || !p.choices?.some(c => c.key === p.nativeDefaultChoice)))
            throw new Error(`Invalid native default choice: ${p.key}`);
    for (const tag of schema.tags)
        for (const [key, value] of Object.entries(tag.defaults ?? {})) {
            const p = schema.properties.find(p => p.key === key);
            if (!p || !inheritedPropertyKeys(schema, [tag.key]).includes(key))
                throw new Error(`Default on ${tag.key} refers to an unavailable property: ${key}`);
            const values = Array.isArray(value) ? value : [value];
            if (p.cardinality === 'one' && Array.isArray(value))
                throw new Error(`Multiple default values for single property: ${key}`);
            if (!p.choices || values.some(v => !p.choices.some(c => c.key === v)))
                throw new Error(`Invalid default choice: ${key}`);
        }
    const selectors = new Set();
    for (const selector of schema.selectors ?? []) {
        if (!/^[a-z][a-z0-9-]*$/.test(selector.key) || selectors.has(selector.key) || !tagKeys.has(selector.parentTag) || selector.selection !== 'single' || selector.source !== 'actual-tags')
            throw new Error(`Invalid tag selector: ${selector.key}`);
        if (selector.nativeProperty && !propertyKeys.has(selector.nativeProperty))
            throw new Error('Unknown native selector property.');
        selectors.add(selector.key);
    }
    for (const item of schema.retiredAssociations ?? [])
        if (!tagKeys.has(item.tag) || !Array.isArray(item.properties) || item.properties.some(k => !propertyKeys.has(k)))
            throw new Error('Invalid retired association.');
    const presetKeys = new Set();
    for (const preset of schema.presets ?? []) {
        if (presetKeys.has(preset.key) || !preset.label || !Array.isArray(preset.types) || !preset.values)
            throw new Error('Invalid authoring preset.');
        presetKeys.add(preset.key);
        for (const type of preset.types) {
            if (!tagKeys.has(type))
                throw new Error(`Unknown preset type: ${type}`);
            const allowed = inheritedPropertyKeys(schema, [type]);
            for (const [key, value] of Object.entries(preset.values)) {
                const p = schema.properties.find(p => p.key === key);
                if (!p || !allowed.includes(key) || p.choices && !p.choices.some(c => c.key === value))
                    throw new Error(`Invalid preset field: ${key}`);
            }
        }
    }
    topologicalTags(schema.tags);
    return schema;
}
async function resolveSchema(schema, native = exports.LECTURER_IDENTITY) {
    validateSchema(schema);
    const tags = await Promise.all(topologicalTags(schema.tags).map(async (t) => ({ ...t, uuid: await native.identity(`tag:${t.key}`) })));
    const properties = await Promise.all(schema.properties.map(async (p) => ({ ...p, apiKey: native.keyPrefix + p.key,
        choices: p.choices ? await Promise.all(p.choices.map(async (c) => ({ ...c, uuid: await native.identity(`choice:${p.key}:${c.key}`) }))) : undefined
    })));
    return { ...schema, tags, properties };
}
function inheritedPropertyKeys(schema, tagKeys) {
    const selected = new Set(tagKeys), result = new Set();
    const byKey = new Map(schema.tags.map(t => [t.key, t]));
    function visit(key) { const t = byKey.get(key); if (!t)
        return; for (const parent of t.parents)
        visit(parent); for (const p of t.properties)
        result.add(p); }
    for (const key of selected)
        visit(key);
    return [...result];
}
function mergeSnapshots(old, current) {
    const merge = (a = [], b = []) => [...new Map([...a, ...b].map(x => [x.key, x])).values()];
    return { version: current.version, tags: merge(old?.tags, current.tags), properties: merge(old?.properties, current.properties).map(p => {
            const prev = old?.properties?.find(x => x.key === p.key);
            return { ...p, choices: merge(prev?.choices, p.choices) };
        }) };
}

}, {"./conditions.js":"src/conditions.js","./sha1.js":"src/sha1.js"}],
"src/conditions.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateCondition = validateCondition;
exports.matches = matches;
exports.choiceAllowed = choiceAllowed;
const OPERATORS = ['equals', 'includes', 'exists', 'gt', 'gte', 'lt', 'lte'];
function validateCondition(c, propertyKeys) {
    if (!c || typeof c !== 'object')
        throw new Error('A condition must be an object.');
    if (Object.hasOwn(c, 'all') || Object.hasOwn(c, 'any')) {
        if (Object.hasOwn(c, 'all') && Object.hasOwn(c, 'any'))
            throw new Error('Choose either all or any at each condition level.');
        if (Object.hasOwn(c, 'property') || OPERATORS.some(op => Object.hasOwn(c, op)))
            throw new Error('Do not combine all/any and a direct comparison in one condition.');
        const list = c.all ?? c.any;
        if (!Array.isArray(list) || !list.length)
            throw new Error('all/any requires non-empty conditions.');
        for (const item of list)
            validateCondition(item, propertyKeys);
        return;
    }
    if (!propertyKeys.has(c.property))
        throw new Error(`Unknown condition property: ${c.property}`);
    if (OPERATORS.filter(op => Object.hasOwn(c, op)).length !== 1)
        throw new Error('Use exactly one comparison per style condition.');
    if (Object.hasOwn(c, 'exists') && typeof c.exists !== 'boolean')
        throw new Error('exists must be boolean.');
    for (const op of ['gt', 'gte', 'lt', 'lte'])
        if (Object.hasOwn(c, op) && !Number.isFinite(c[op]))
            throw new Error('Numeric comparisons require a finite number.');
}
function matches(c, values) {
    if (c.all)
        return c.all.every(x => matches(x, values));
    if (c.any)
        return c.any.some(x => matches(x, values));
    const value = values[c.property];
    if (Object.hasOwn(c, 'exists'))
        return (value !== undefined && value !== null && value !== '') === c.exists;
    if (Object.hasOwn(c, 'equals'))
        return value === c.equals;
    if (Object.hasOwn(c, 'includes'))
        return Array.isArray(value) ? value.includes(c.includes) : false;
    if (typeof value !== 'number' || !Number.isFinite(value))
        return false;
    if (Object.hasOwn(c, 'gt'))
        return value > c.gt;
    if (Object.hasOwn(c, 'gte'))
        return value >= c.gte;
    if (Object.hasOwn(c, 'lt'))
        return value < c.lt;
    if (Object.hasOwn(c, 'lte'))
        return value <= c.lte;
    return false;
}
/** Shared by the field editor and the read-only outline type menu. */
function choiceAllowed(choice, values, kind) {
    return !choice.legacy &&
        (!choice.contexts || choice.contexts.some(key => values.$context?.includes(key))) &&
        (!choice.kinds || choice.kinds.includes(kind)) &&
        (!choice.when || matches(choice.when, values));
}

}, {}],
"src/sha1.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sha1 = sha1;
/**
 * SHA-1 for UUID v5 identity generation ONLY; not for passwords or authentication.
 * Pure byte operations avoid crypto.subtle, which is absent in some iframe origins.
 * Compared against node:crypto and published UUID vectors in tests/sha1.test.js.
 */
function sha1(bytes) {
    if (!(bytes instanceof Uint8Array))
        throw new TypeError('sha1 expects Uint8Array');
    const size = Math.ceil((bytes.length + 9) / 64) * 64;
    const data = new Uint8Array(size);
    data.set(bytes);
    data[bytes.length] = 0x80;
    const view = new DataView(data.buffer);
    view.setUint32(size - 8, Math.floor(bytes.length / 0x20000000), false);
    view.setUint32(size - 4, (bytes.length * 8) >>> 0, false);
    const rot = (n, bits) => (n << bits) | (n >>> (32 - bits));
    let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    const w = new Uint32Array(80);
    for (let offset = 0; offset < size; offset += 64) {
        for (let t = 0; t < 16; t++)
            w[t] = view.getUint32(offset + t * 4, false);
        for (let t = 16; t < 80; t++)
            w[t] = rot(w[t - 3] ^ w[t - 8] ^ w[t - 14] ^ w[t - 16], 1);
        let a = h0, b = h1, c = h2, d = h3, e = h4;
        for (let t = 0; t < 80; t++) {
            let f, k;
            if (t < 20) {
                f = (b & c) | (~b & d);
                k = 0x5a827999;
            }
            else if (t < 40) {
                f = b ^ c ^ d;
                k = 0x6ed9eba1;
            }
            else if (t < 60) {
                f = (b & c) | (b & d) | (c & d);
                k = 0x8f1bbcdc;
            }
            else {
                f = b ^ c ^ d;
                k = 0xca62c1d6;
            }
            const next = (rot(a, 5) + f + e + k + w[t]) >>> 0;
            e = d;
            d = c;
            c = rot(b, 30);
            b = a;
            a = next;
        }
        h0 = (h0 + a) >>> 0;
        h1 = (h1 + b) >>> 0;
        h2 = (h2 + c) >>> 0;
        h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0;
    }
    const out = new Uint8Array(20), output = new DataView(out.buffer);
    [h0, h1, h2, h3, h4].forEach((v, i) => output.setUint32(i * 4, v, false));
    return out;
}

}, {}],
"src/change-notice.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.changeNotice = changeNotice;
const model_js_1 = require("./model.js");
const paired_edit_js_1 = require("./paired-edit.js");
function changeNotice(send = globalThis.fetch, sdk) {
    const pair = sdk && (0, paired_edit_js_1.pairedEdit)(sdk, send);
    let latest;
    // The random stream lives only until the plugin unloads. A range lets the
    // desktop distinguish intentional batching from an undelivered request.
    const stream = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('');
    // Send only a coarse, per-stream group. Collisions just cause extra reads.
    const salt = parseInt(stream.slice(0, 8), 16);
    let groups = new Set();
    function include(event) {
        const blocks = Array.isArray(event?.blocks) ? event.blocks : [];
        const edits = Array.isArray(event?.txData) ? event.txData : [];
        if (!groups || !blocks.length && !edits.length || blocks.length + edits.length > 256) {
            groups = null;
            return;
        }
        const ids = [...blocks.map(model_js_1.entityId), ...edits.map(d => Array.isArray(d) ? d[0] : d?.e)];
        for (const id of ids) {
            if (!Number.isSafeInteger(id) || id <= 0) {
                groups = null;
                return;
            }
            const group = Math.imul(id ^ salt, 0x9e3779b1) >>> 24;
            groups.add(group.toString(16).padStart(2, '0'));
            if (groups.size > 32) {
                groups = null;
                return;
            }
        }
    }
    let sequence = 0, sent = 0;
    let nextSend = 0, timer, pending = false, disposed = false;
    async function flush() {
        if (disposed)
            return;
        nextSend = Date.now() + 25;
        pending = false;
        const first = sent + 1;
        sent = sequence;
        const hint = groups?.size ? '&groups=' + [...groups].sort().join('') : '';
        groups = new Set();
        const event = latest;
        latest = undefined;
        const path = '/lecturer/v1/changed?stream=' + stream + '&first=' + first + '&last=' + sent + hint;
        try {
            if (pair && hint && event && first === sent && await pair.deliver(event, path))
                return;
            if (disposed)
                return;
            await send('http://127.0.0.1:12316' + path, {
                method: 'POST', mode: 'cors', credentials: 'omit', redirect: 'error',
                referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(1000)
            });
        }
        catch {
            nextSend = Date.now() + 500;
            // Auto Generate is optional. Its independent poll also covers lost notices.
        }
        finally {
            timer = undefined;
            if (pending && !disposed)
                schedule();
        }
    }
    function notify(event) {
        if (disposed)
            return;
        latest = event;
        include(event);
        sequence++;
        pending = true;
        schedule();
    }
    function schedule() {
        if (timer !== undefined)
            return;
        const wait = nextSend - Date.now();
        // Coalesce synchronous SDK bursts before the host starts the next render.
        if (wait <= 0) {
            timer = null;
            queueMicrotask(flush);
        }
        else {
            timer = setTimeout(flush, wait);
        }
    }
    return { notify, reset() { latest = undefined; pair?.reset(); }, dispose() { pair?.reset(); disposed = true; clearTimeout(timer); } };
}

}, {"./model.js":"src/model.js","./paired-edit.js":"src/paired-edit.js"}],
"src/paired-edit.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pairedEdit = pairedEdit;
const model_js_1 = require("./model.js");
const endpoint = 'http://127.0.0.1:12316/lecturer/v2/';
const marker = '[?e :db/ident :logseq.kv/local-graph-uuid]';
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const fields = new Set(['updatedAt', 'createdAt', 'classPropertyIdents', 'parent', 'txId', 'id',
    'positionedProperties', 'refsCount', 'rawTitle', 'uuid', 'order', 'title', 'page', 'hasChildren?']);
const encoder = new TextEncoder();
const hex = bytes => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, '0')).join('');
function simple(b) {
    return Object.keys(b).every(k => fields.has(k)) && b.refsCount === 0 &&
        b.classPropertyIdents?.length === 0 && !Object.keys(b.positionedProperties ?? {}).length &&
        typeof b.title === 'string' && b.rawTitle === b.title && !/[[#@]|\(\(|\{\{|logseq:\/\//i.test(b.title);
}
function pairedEdit(sdk, send) {
    let epoch = 0, graphRead;
    function reset() {
        epoch++;
        graphRead = undefined;
    }
    async function graphId() {
        const rows = await sdk.DB.datascriptQuery('[:find (pull ?e [*]) :where ' + marker + ']');
        const graph = rows?.[0]?.[0]?.[':kv/value'];
        return rows?.length === 1 && uuid.test(graph) ? graph : null;
    }
    async function deliver(event, hint) {
        const blocks = event?.blocks;
        if (!Array.isArray(blocks) || !blocks.length || blocks.length > 32 ||
            event.txData?.length || event.deletedBlockUuids?.length || !sdk.FileStorage)
            return false;
        const generation = epoch;
        const nonce = hex(crypto.getRandomValues(new Uint8Array(16)));
        const options = { mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
            signal: AbortSignal.timeout(1500) };
        const response = await send(endpoint + 'offer?nonce=' + nonce, options);
        if (response.status !== 200 || generation !== epoch)
            return false;
        const { name, ticket, ids, proof } = await response.json();
        if (typeof name !== 'string' || !/^preview-[0-9a-f]{32}$/.test(name) || !/^[0-9a-f]{32}$/.test(ticket) ||
            !Array.isArray(ids) || ids.length > 10000)
            return false;
        const [secret, graph] = await Promise.all([sdk.FileStorage.getItem(name), graphRead ?? (graphRead = graphId())]);
        if (!graph || typeof secret !== 'string' || !/^[0-9a-f]{64}$/.test(secret))
            return false;
        const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const sign = async (text) => hex(await crypto.subtle.sign('HMAC', key, encoder.encode(text)));
        const prefix = nonce + ':' + ticket + ':' + graph;
        if (proof !== await sign('offer:' + prefix + ':' + ids.join(',')))
            return false;
        const tracked = async (id, kind = 'block') => Number.isSafeInteger(id) && ids.includes(await sign(kind + ':' + prefix + ':' + id));
        async function submit(edit) {
            const payload = JSON.stringify({ ticket, graph, hint, ...edit });
            const body = await sign('edit:' + payload) + '\n' + payload;
            if (generation !== epoch || options.signal.aborted || encoder.encode(body).length > 128 * 1024)
                return false;
            return (await send(endpoint + 'edit', { ...options, method: 'POST', body })).status === 204;
        }
        if ((await Promise.all(blocks.map(b => tracked((0, model_js_1.entityId)(b), 'schema')))).some(Boolean))
            return submit({ schema: true });
        if (blocks.length > 2)
            return false;
        // Logseq reports the parent alongside an insertion. Never project two
        // unrelated changes, or forward any expanded SDK relationship.
        const child = blocks.length === 1 ? blocks[0] :
            blocks.find(b => blocks.some(p => p !== b && (0, model_js_1.entityId)(p) === (0, model_js_1.entityId)(b.parent)));
        if (!child || !uuid.test((0, model_js_1.entityUuid)(child)))
            return false;
        const id = (0, model_js_1.entityId)(child), parent = (0, model_js_1.entityId)(child.parent), page = (0, model_js_1.entityId)(child.page);
        const known = await tracked(id);
        if (!await tracked(parent) || (blocks.length === 2 && known))
            return false;
        let edit;
        if (known && simple(child)) {
            edit = { text: { id, uuid: child.uuid, title: child.title, parent, page, order: child.order, updated: child.updatedAt } };
        }
        else {
            // Logseq creates a slide with two writes. Let an immediate addBlockTag
            // settle before reading the inserted row. Text edits never wait here.
            if (!known)
                await new Promise(resolve => setTimeout(resolve, 150));
            if (generation !== epoch)
                return false;
            const term = '[?e :block/uuid #uuid "' + (0, model_js_1.entityUuid)(child) + '"]';
            const rows = (await sdk.DB.datascriptQuery('[:find (pull ?e [*]) :where (or ' +
                marker + ' ' + term + ')]')).map(([row]) => row);
            const row = rows.find(r => r.uuid === (0, model_js_1.entityUuid)(child));
            if (rows.length !== 2 || !rows.some(r => r[':kv/value'] === graph) ||
                row?.id !== id || row.parent?.id !== parent || row.page?.id !== page)
                return false;
            edit = { row };
        }
        return submit(edit);
    }
    return { async deliver(event, hint) {
            try {
                return await deliver(event, hint);
            }
            catch {
                graphRead = undefined;
                return false;
            }
        }, reset };
}

}, {"./model.js":"src/model.js"}],
"src/ribbon-saves.js": [function(module, exports, require) {
"use strict";
var __classPrivateFieldGet = (this && this.__classPrivateFieldGet) || function (receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
};
var __classPrivateFieldSet = (this && this.__classPrivateFieldSet) || function (receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return (kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value)), value;
};
var _RibbonSaves_tail, _RibbonSaves_pending, _RibbonSaves_generation;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RibbonSaves = void 0;
class RibbonSaves {
    constructor() {
        _RibbonSaves_tail.set(this, Promise.resolve());
        _RibbonSaves_pending.set(this, new WeakMap());
        _RibbonSaves_generation.set(this, 0);
    }
    invalidate() {
        var _a;
        __classPrivateFieldSet(this, _RibbonSaves_generation, (_a = __classPrivateFieldGet(this, _RibbonSaves_generation, "f"), _a++, _a), "f");
    }
    enqueue(run) {
        const generation = __classPrivateFieldGet(this, _RibbonSaves_generation, "f");
        const result = __classPrivateFieldGet(this, _RibbonSaves_tail, "f").then(() => {
            if (generation !== __classPrivateFieldGet(this, _RibbonSaves_generation, "f"))
                throw new Error('Graph changed before saving.');
            return run();
        });
        __classPrivateFieldSet(this, _RibbonSaves_tail, result.catch(() => { }), "f");
        return result;
    }
    requestSave(drafts, key, draft, write, acknowledge, automatic = false) {
        const pending = __classPrivateFieldGet(this, _RibbonSaves_pending, "f").get(draft);
        if (pending)
            return pending;
        const lineage = draft.lineage ?? (draft.lineage = {});
        const result = this.enqueue(async () => {
            if (!drafts.has(key) || drafts.get(key).lineage !== lineage)
                return false;
            if (automatic && lineage.failed)
                return false;
            try {
                lineage.verified = await write(lineage.verified);
            }
            catch (error) {
                lineage.failed = true;
                throw error;
            }
            lineage.failed = false;
            if (drafts.get(key) === draft)
                drafts.delete(key);
            acknowledge(lineage.verified);
            return true;
        });
        __classPrivateFieldGet(this, _RibbonSaves_pending, "f").set(draft, result);
        const clear = () => __classPrivateFieldGet(this, _RibbonSaves_pending, "f").delete(draft);
        result.then(clear, clear);
        return result;
    }
}
exports.RibbonSaves = RibbonSaves;
_RibbonSaves_tail = new WeakMap(), _RibbonSaves_pending = new WeakMap(), _RibbonSaves_generation = new WeakMap();

}, {}],
"src/structure-actions.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.structureAction = structureAction;
exports.assignStructureTag = assignStructureTag;
const model_js_1 = require("./model.js");
const conditions_js_1 = require("./conditions.js");
const formatting_context_js_1 = require("./formatting-context.js");
function ordinary(node) {
    return (0, model_js_1.entityUuid)(node) && !(0, model_js_1.entityIdent)(node) && !(0, model_js_1.attr)(node, 'block/link') &&
        !(0, model_js_1.attr)(node, 'block/closed-value-property') && !(0, model_js_1.attr)(node, 'logseq.property/created-from-property');
}
// Check cardinality before referenceIds discards unresolved entries.
function singleReference(value) {
    if (Array.isArray(value) && value.length !== 1)
        return null;
    const [id] = (0, model_js_1.referenceIds)(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}
async function structure(lecture, schema, inv, reads) {
    const property = inv.properties.get('structure');
    const spec = schema.properties.find(field => field.key === 'structure');
    if (!property || !spec)
        return null;
    const raw = (0, model_js_1.attr)(lecture, (0, model_js_1.entityIdent)(property));
    if (raw == null || (0, model_js_1.entityIdent)(raw) === 'logseq.property/empty-placeholder')
        return spec.nativeDefaultChoice;
    const id = singleReference(raw);
    if (id === null)
        return null;
    const choice = spec.choices.find(item => (0, model_js_1.entityId)(inv.choices.get(item.uuid)) === id);
    if (choice)
        return choice.key;
    // Logseq can store a reference to the empty placeholder after a reset.
    return (0, model_js_1.entityIdent)(await reads.pull(id)) === 'logseq.property/empty-placeholder' ? spec.nativeDefaultChoice : null;
}
function structuralRole(node, inv, edges) {
    const roles = (0, formatting_context_js_1.formattingTypes)(node, inv, edges).filter(key => key !== 'structure' && key !== 'node');
    // A concrete Group or Browser normally inherits Block. An unrelated
    // second role, or an unknown subtype, cannot establish containment.
    const concrete = roles.filter(key => key !== 'block');
    if (concrete.length !== 1)
        return null;
    const [role] = concrete;
    if (roles.includes('block') && role !== 'group' && role !== 'browser')
        return null;
    return (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags')).includes((0, model_js_1.entityId)(inv.tags.get(role))) ? role : null;
}
async function parent(node, reads) {
    const id = singleReference((0, model_js_1.attr)(node, 'block/parent') ?? (0, model_js_1.attr)(node, 'block/page'));
    if (id === null || id === (0, model_js_1.entityId)(node))
        return null;
    const row = await reads.pull(id);
    return ordinary(row) && (0, model_js_1.entityId)(row) === id ? row : null;
}
const commonTypes = ['block', 'group', 'quote', 'table', 'browser', 'browser-pane', 'app-component'];
const browserEntries = ['browser-pane', 'group'];
function blockOffer(schema, inv, browser, path, mode) {
    const preferred = browser ? browserEntries : commonTypes;
    const property = schema.properties.find(field => field.key === 'block_type');
    const values = { $context: ['slide'], $insideBrowser: browser };
    const choices = [];
    for (const choice of property?.choices ?? []) {
        const { key, label } = choice;
        if (browser && !preferred.includes(key))
            continue;
        const tag = inv.tags.get(key);
        if (!(0, model_js_1.entityUuid)(tag) || !(0, model_js_1.entityId)(tag) || !(0, conditions_js_1.choiceAllowed)(choice, values, 'content'))
            continue;
        const spec = schema.tags.find(item => item.key === key);
        if (!spec || spec.abstract || spec.legacy || spec.uuid !== (0, model_js_1.entityUuid)(tag) || !spec.contexts?.includes('slide'))
            continue;
        const rank = preferred.indexOf(key);
        choices.push({ key, label, id: (0, model_js_1.entityId)(tag), uuid: (0, model_js_1.entityUuid)(tag), rank: rank < 0 ? preferred.length : rank, more: rank < 0 });
    }
    if (!choices.length)
        return null;
    choices.sort((a, b) => a.rank - b.rank);
    const key = choices[0].key === preferred[0] ? preferred[0] : null;
    return { key, choices, scope: JSON.stringify([mode, path]) };
}
// Walk only actual container roles. Ordinary paragraphs, Browser Panes and
// reference surfaces are boundaries even if a Slide is further up the tree.
async function containment(node, inv, edges, reads) {
    const seen = new Set([(0, model_js_1.entityUuid)(node)]), path = [];
    let browser = false, slide = false, chapter = false;
    while (path.length < 128) {
        const row = await parent(node, reads);
        if (!row || seen.has((0, model_js_1.entityUuid)(row)))
            return null;
        const role = structuralRole(row, inv, edges);
        seen.add((0, model_js_1.entityUuid)(row));
        path.push([(0, model_js_1.entityUuid)(row), role]);
        if (role === 'publication') {
            if (!slide && !chapter && path.length > 1)
                return null;
            return { lecture: row, path, browser, slide, chapter };
        }
        if (chapter)
            return null;
        if (role === 'chapter') {
            if (!slide && path.length > 1)
                return null;
            chapter = true;
        }
        else if (slide)
            return null;
        else if (role === 'slide')
            slide = true;
        else if (role === 'browser' && !browser)
            browser = true;
        else if (role !== 'group')
            return null;
        node = row;
    }
    return null;
}
async function structureAction(node, schema, inv, edges, reads, page = false) {
    if (!ordinary(node) || !inv.tags.has('publication') || (0, formatting_context_js_1.formattingTypes)(node, inv, edges).length)
        return null;
    const uuid = (0, model_js_1.entityUuid)(node);
    if (page)
        return (0, model_js_1.attr)(node, 'block/name') ? { uuid, key: 'publication' } : null;
    if ((0, model_js_1.attr)(node, 'block/name') || !inv.properties.has('structure'))
        return null;
    const context = await containment(node, inv, edges, reads);
    if (!context)
        return null;
    const { lecture, path, browser, slide, chapter } = context;
    const mode = await structure(lecture, schema, inv, reads);
    if (mode !== 'chapters' && mode !== 'flat')
        return null;
    if (chapter && mode !== 'chapters')
        return null;
    const target = { uuid, parent: path[0][0], lecture: (0, model_js_1.entityUuid)(lecture) };
    if (slide) {
        if (chapter !== (mode === 'chapters'))
            return null;
        const offer = blockOffer(schema, inv, browser, path, mode);
        return offer ? { ...target, ...offer } : null;
    }
    const key = chapter || mode === 'flat' ? 'slide' : 'chapter';
    return inv.tags.has(key) ? { ...target, key } : null;
}
function stillOffered(current, action) {
    if (!current || !action.key || current.uuid !== action.uuid || current.parent !== action.parent ||
        current.lecture !== action.lecture || current.scope !== action.scope)
        return false;
    if (!current.choices)
        return current.key === action.key;
    const selected = action.choices?.find(c => c.key === action.key);
    return selected && current.choices.some(c => c.key === selected.key && c.uuid === selected.uuid && c.id === selected.id);
}
// A rendered offer is only a hint. Re-read all inputs inside the exclusive graph session.
async function assignStructureTag(action, schema, inv, reads, session) {
    if (session.token !== action.graph)
        throw new Error('Graph changed. Select the page or block again.');
    const { uuid, key } = action;
    const node = await reads.block(uuid);
    const current = await structureAction(node, schema, inv, await reads.parentEdges(), reads, key === 'publication');
    if (!stillOffered(current, action) || (key === 'publication' && await reads.currentPageUuid() !== uuid)) {
        throw new Error('The page or block changed. Check its position and tags before trying again.');
    }
    const tag = inv.tags.get(key);
    await session.write(() => reads.addBlockTag(uuid, tag));
    const after = await reads.block(uuid);
    await session.check();
    if ((0, model_js_1.entityUuid)(after) !== uuid || !(0, model_js_1.referenceIds)((0, model_js_1.attr)(after, 'block/tags')).includes((0, model_js_1.entityId)(tag))) {
        throw new Error('Could not verify the new tag. Check the block in Logseq.');
    }
    return after;
}

}, {"./model.js":"src/model.js","./conditions.js":"src/conditions.js","./formatting-context.js":"src/formatting-context.js"}],
"src/formatting-context.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formattingTypes = formattingTypes;
exports.contextualFieldKeys = contextualFieldKeys;
exports.formattingAncestor = formattingAncestor;
exports.resolveFormattingContext = resolveFormattingContext;
/** Derived editing scope, never native tag membership. All host reads are injected. */
const model_js_1 = require("./model.js");
function formattingTypes(node, inv, edges = []) {
    const known = new Map([...inv.tags].map(([key, e]) => [(0, model_js_1.entityId)(e), key]));
    const seen = new Set(), pending = [...(0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags'))], types = [];
    while (pending.length) {
        const id = pending.pop();
        if (seen.has(id))
            continue;
        seen.add(id);
        if (known.has(id))
            types.push(known.get(id));
        for (const [child, parent] of edges)
            if (child === id)
                pending.push(parent);
    }
    return types;
}
/** Content classification is independent of native Block schema membership.
 * Keep conditional fields in the set so drafts can disclose their dependants;
 * fieldIsRelevant still governs their current activation. */
function contextualFieldKeys(schema, values = {}) {
    const content = new Set(values.$content ?? []), available = new Set((0, model_js_1.inheritedPropertyKeys)(schema, ['block']));
    const media = ['image', 'video', 'diagram'].some(kind => content.has(kind));
    const figure = ['image', 'diagram', 'table'].some(kind => content.has(kind));
    const code = new Set(['code_line_numbers', 'code_highlights', 'code_width', 'code_max_height', 'code_break_lines']);
    return schema.properties.filter(p => available.has(p.key) && !p.deprecated && (content.has('code') && code.has(p.key) ||
        media && /^(?:(?:presentation_|document_)?media_)/.test(p.key) ||
        (content.has('image') || content.has('diagram')) && p.key === 'lightbox' ||
        content.has('video') && p.key === 'video_loop' ||
        content.has('diagram') && p.key.startsWith('drawio_') ||
        figure && ['figure_caption', 'presentation_figure_caption', 'document_figure_caption', 'figure_label', 'figure_reference'].includes(p.key))).map(p => p.key);
}
function formattingAncestor(types) {
    if (types.includes('publication'))
        return 'boundary';
    if (types.includes('slide'))
        return types.some(t => ['chapter', 'configuration', 'source', 'source-contributor'].includes(t)) ? 'boundary' : 'slide';
    return types.some(t => ['chapter', 'configuration', 'source', 'source-contributor'].includes(t)) ? 'boundary' : 'container';
}
async function resolveFormattingContext(node, inv, edges, reads, { maxDepth = 128 } = {}) {
    const unavailable = reason => ({ kind: 'unavailable', reason });
    if (!node || (0, model_js_1.entityIdent)(node) || (0, model_js_1.attr)(node, 'block/link'))
        return unavailable('unsupported-node');
    const visited = new Set([(0, model_js_1.entityId)(node)]);
    let current = node;
    try {
        for (let depth = 0; depth < maxDepth; depth++) {
            const raw = (0, model_js_1.attr)(current, 'block/parent'), items = Array.isArray(raw) ? raw : raw == null ? [] : [raw];
            const ids = (0, model_js_1.referenceIds)(raw);
            if (items.length !== 1 || ids.length !== 1)
                return unavailable('parent-unavailable');
            const id = ids[0];
            if (visited.has(id))
                return unavailable('parent-cycle');
            visited.add(id);
            current = await reads.pull(id);
            if (!current || (0, model_js_1.entityId)(current) !== id || (0, model_js_1.entityIdent)(current) || (0, model_js_1.attr)(current, 'block/link'))
                return unavailable('parent-unavailable');
            const role = formattingAncestor(formattingTypes(current, inv, edges));
            if (role === 'boundary')
                return unavailable('structural-boundary');
            if (role === 'slide')
                return { kind: 'contextual', slideId: id };
        }
        return unavailable('depth-limit');
    }
    catch (error) {
        return { ...unavailable('parent-read-failed'), error };
    }
}

}, {"./model.js":"src/model.js"}],
"src/ribbon-text-input.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveTextOnLeave = saveTextOnLeave;
const departureIntent = new WeakMap();
function trackDeparture(document) {
    let intent = departureIntent.get(document);
    if (intent)
        return intent;
    intent = { source: null, pointerTarget: null };
    departureIntent.set(document, intent);
    const record = event => {
        if (!event.isTrusted || event.type === 'keydown' && event.key !== 'Tab')
            return;
        const source = document.activeElement;
        intent.source = source;
        intent.pointerTarget = event.type === 'pointerdown' ? event.target : null;
        setTimeout(() => {
            if (intent.source === source)
                intent.source = null;
        }, 0);
    };
    document.addEventListener('pointerdown', record, true);
    document.addEventListener('keydown', record, true);
    return intent;
}
function saveTextOnLeave(input, save, isCurrent) {
    if (!['text', 'url', 'textarea'].includes(input.type))
        return;
    const intent = trackDeparture(input.ownerDocument);
    let composing = false;
    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => { composing = false; });
    input.addEventListener('blur', event => {
        const target = event.relatedTarget ?? intent.pointerTarget;
        if (intent.source !== input || composing || !target || !input.isConnected || !isCurrent())
            return;
        intent.source = null;
        const commit = intent.pointerTarget?.closest?.('[data-ll-explicit-commit]');
        const editor = input.closest('.ll-outline-controls, #property-editor');
        if (commit && editor?.contains(commit)) {
            const field = commit.closest('[data-ll-field]');
            if (!field || field.contains(input))
                return;
        }
        void save();
    });
}

}, {}],
"src/formatting-presentation.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formattingEntry = formattingEntry;
exports.codeDetail = codeDetail;
/** View-only content entry and detail grouping; no tag or value writes. */
function formattingEntry(model) {
    if (model.context?.kind !== 'contextual')
        return { label: 'Edit properties', tab: 'tag' };
    const kinds = (model.values.$content ?? []).filter(k => ['code', 'image', 'video', 'diagram', 'table'].includes(k));
    const labels = { code: 'Code', image: 'Image', video: 'Video', diagram: 'Diagram', table: 'Table' };
    return { label: kinds.length ? kinds.map(k => labels[k]).join(' / ') + ' formatting' : null, tab: kinds[0] ?? 'tag' };
}
function codeDetail(spec) {
    if (!spec.key.startsWith('code_') || ['code_line_numbers', 'code_highlights'].includes(spec.key))
        return null;
    return spec.export?.target === 'document' ? 'Document options' : 'Size and presentation';
}

}, {}],
"src/ribbon-model.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ribbonFieldUsesNativeEditor = ribbonFieldUsesNativeEditor;
exports.ribbonPlacement = ribbonPlacement;
exports.ribbonPosition = ribbonPosition;
exports.fieldValueState = fieldValueState;
exports.ribbonFieldLabel = ribbonFieldLabel;
exports.ribbonFieldSize = ribbonFieldSize;
exports.ribbonEmptyLabel = ribbonEmptyLabel;
exports.ribbonSelectState = ribbonSelectState;
exports.ribbonChoiceLabel = ribbonChoiceLabel;
exports.ribbonHelpProperty = ribbonHelpProperty;
exports.ribbonModel = ribbonModel;
exports.ribbonArrangement = ribbonArrangement;
exports.ribbonRetiredValues = ribbonRetiredValues;
exports.ribbonFieldScope = ribbonFieldScope;
exports.ribbonFallback = ribbonFallback;
exports.ribbonOutputsControl = ribbonOutputsControl;
exports.ribbonControl = ribbonControl;
const compact_values_js_1 = require("./compact-values.js");
const ribbon_js_1 = require("../config/ribbon.js");
const field_ui_js_1 = require("./field-ui.js");
const additional_fields_js_1 = require("./additional-fields.js");
const browser_fields_js_1 = require("./browser-fields.js");
const date_format_js_1 = require("./date-format.js");
const ribbon_linking_js_1 = require("./ribbon-linking.js");
function ribbonFieldUsesNativeEditor(key) {
    return key === 'chapter_contents_image' || key === 'chapter_contents_image_position';
}
/** One pure placement decision is consumed by outline, inspector, search and state indicators.
 * Slide, Group, Block and contextual content are grouped by task; output scope is shown
 * by output marks, never by a tab named after an output. */
function ribbonPlacement(property, values = {}, types = []) {
    const key = property.key, path = property.export?.path ?? '', scope = property.export?.target ?? 'shared', group = property.ui?.group;
    const element = !types.length || types.includes('slide') || types.includes('block');
    // A Lecture and a DesignProfile keep their design settings in one Design tab.
    const publication = types.includes('publication') || types.includes('design-profile');
    const at = (tab, label, detail = null, extra = {}) => ({ tab, key: tab + ':' + label, label, detail, target: scope, ...extra });
    const content = values.$content ?? [];
    const media = content.includes('image') ? 'image' : content.includes('video') ? 'video' : content.includes('diagram') ? 'diagram' : null;
    const arrange = types.includes('slide') ? 'slide' : 'layout';
    if (key === 'visibility')
        return at(types.includes('publication') ? 'recovery' : 'visibility', 'Visibility');
    if (['slide_type', 'block_type'].includes(key))
        return at('header', 'Type');
    if (path === 'layout.halign' || path === 'layout.valign')
        return at(arrange, 'Align');
    if (path.startsWith('layout.'))
        return at(arrange, 'Layout', ['layout_common', 'slide_layout', 'document_layout'].includes(key) ? null : 'Layout options');
    if (key === 'slide_variant')
        return publication ? at('appearance', 'Slides') : at('appearance', 'Background and frame');
    if (path.startsWith('appearance.'))
        return at('appearance', 'View and tone');
    if (key === 'block_background')
        return at('appearance', 'Block surface');
    if (key === 'include_in_toc')
        return at('more', 'Contents');
    if (group === 'Slide')
        return key.startsWith('hide_') ? at('slide', 'Show') : at('appearance', 'Background and frame', ['bare', 'expand_height'].includes(key) ? 'Frame' : null);
    if (group === 'Logo')
        return at('tag', 'Logo');
    if (group === 'Background')
        return at('tag', key.startsWith('background_video_') ? 'Playback' : 'Background media');
    if (key.startsWith('table_')) {
        if (['table_orientation', 'table_outputs', 'table_merge_rows', 'table_merge_columns', 'table_default_bullets'].includes(key))
            return at('tag', 'Structure', key.startsWith('table_merge_') || key === 'table_default_bullets' ? 'Structure options' : null);
        if (key.startsWith('table_image_') || key === 'table_soft_labels')
            return at('tag', 'Images');
        return at('tag', 'Dimensions');
    }
    if (path.startsWith('media.')) {
        const owner = media ?? 'diagram';
        if (key === 'video_loop')
            return at('video', 'Playback');
        if (key === 'media_align')
            return at(owner, 'Align');
        if (/shadow|border|blend/.test(key) || key === 'lightbox')
            return at(owner, 'Effects');
        // Media size keeps one row per output; the shared cropping option sits beside the
        // output whose fixed frame is complete.
        const row = scope === 'shared' ? (fixedFrame(values, 'presentation') || !fixedFrame(values, 'document') ? 'presentation' : 'document') : scope;
        return at(owner, 'Size', null, { row });
    }
    if (key.startsWith('code_'))
        return at('code', 'Display', ['code_line_numbers', 'code_highlights'].includes(key) ? null : scope === 'document' ? 'Document options' : 'Size and presentation');
    if (key.startsWith('drawio_'))
        return at('diagram', 'Layers', ['drawio_steps', 'drawio_viewport'].includes(key) ? null : 'Viewport options');
    if (/^(margin|padding)(_|$)/.test(key))
        return at('appearance', 'Spacing', key.includes('_') ? (key.startsWith('margin') ? 'Margin sides' : 'Padding sides') : null);
    if (path.startsWith('figure.')) {
        const tab = types.includes('table') ? 'tag' : media ?? (content.includes('table') ? 'table' : content.includes('code') ? 'code' : 'more');
        return at(tab, 'Caption', path === 'figure.caption' ? null : 'References');
    }
    if (ribbon_js_1.SOURCE_PUBLICATION.includes(key))
        return at('publication', ['source_container', 'source_publisher'].includes(key) ? 'Publication' : 'Volume and pages');
    if (ribbon_js_1.SOURCE_IDENTIFIERS.includes(key))
        return at('identifiers', ['source_url', 'source_accessed'].includes(key) ? 'Web' : 'Identifiers');
    if (key.startsWith('source_issued_'))
        return at('tag', 'Issued date');
    if (key.startsWith('source_'))
        return at('tag', 'Record');
    if (key.startsWith('contributor_'))
        return at('tag', 'Identity');
    if (['domain_preset', 'project_directory', 'project_source', 'project_key', 'project_action', 'project_step', 'port'].includes(key))
        return at('connection', 'Server');
    if (group === 'Browser') {
        if (['browser_initial', 'browser_locked'].includes(key))
            return at('tag', 'Tab');
        if (['browser_display', 'browser_size', 'browser_height'].includes(key))
            return at('tag', 'Display');
        if (['browser_session', 'browser_page_key'].includes(key))
            return at('tag', 'Session');
        return at('tag', 'Page', null, { note: (0, browser_fields_js_1.browserFieldHint)('browser_initial', values) });
    }
    if (key === 'preset_id')
        return at('composition', 'Template and assets');
    if (group === 'Composition') {
        if (['template_id', 'theme_id', 'asset_mode'].includes(key))
            return at('composition', 'Template and assets');
        const family = key.split('_')[0], label = family[0].toUpperCase() + family.slice(1);
        return at('composition', label, 'Edit ' + label.toLowerCase());
    }
    if (group === 'Theme')
        return at('theme', key === 'theme_font' ? 'Typography' : ['theme_spacing', 'theme_radius'].includes(key) ? 'Dimensions' : 'Colors', key === 'theme_extensions' ? 'Additional tokens' : path.startsWith('theme.tones.') ? 'Tone colors' : null);
    if (group === 'Design defaults')
        return at('appearance', key.endsWith('_layout') ? 'Default layout' : 'Default content');
    if (group === 'Contents' || key === 'numbering') {
        if (key === 'numbering')
            return at(types.includes('chapter') ? 'tag' : 'contents', types.includes('chapter') ? 'Heading' : 'Chapter numbering');
        if (key.startsWith('document_contents'))
            return at('contents', 'Document table of contents');
        if (key.startsWith('chapter_start_'))
            return at('contents', 'Presentation chapter-start slide');
        if (path.startsWith('contents.presentation.'))
            return at('contents', 'Placed presentation contents');
        return at('contents', 'Explicit contents');
    }
    if (group === 'Sources')
        return element ? at('more', 'Sources') : at('sources', key === 'bibliography_scope' ? 'Scope' : key === 'citation_style' ? 'Citations' : 'Bibliography');
    if (key === 'document_heading_numbering')
        return at('document', 'Headings');
    if (group === 'Document')
        return element && key !== 'document_language' ? at('more', 'Page flow') : at('document', key === 'document_language' ? 'Language' : 'Page and columns');
    if (group === 'Text')
        return key === 'font_size' ? at('more', 'Text') : at('appearance', 'Text');
    if (publication && (key.startsWith('transition') || key === 'auto_animate'))
        return at('appearance', 'Transition', key === 'transition' || key === 'auto_animate' ? null : 'Options');
    if (group === 'Animation' || group === 'Sequence')
        return at('behavior', group === 'Sequence' ? 'Sequence' : key.startsWith('transition') || key === 'auto_animate' ? 'Transition' : 'Reveal', ['transition', 'auto_animate', 'reveal_effect', 'sequence_mode'].includes(key) ? null : 'Options');
    if (group === 'Chapter')
        return at('tag', 'Heading');
    if (key === 'design_profile')
        return at('appearance', 'Design profile');
    if (key === 'outputs' || key === 'structure')
        return at('tag', key === 'outputs' ? 'Outputs' : 'Structure');
    if (key === 'date_format')
        return types.includes('design-profile') ? at('appearance', 'Date') : at('tag', 'Date');
    if (group === 'Footer')
        return at('appearance', 'Footer');
    if (['date_mode', 'publication_date', 'date_label'].includes(key))
        return at('tag', 'Date');
    if (group === 'Metadata')
        return at('tag', key === 'description' ? 'Description' : 'Title page');
    if (['Lecture', 'Profile', 'Content'].includes(group))
        return at('tag', group === 'Profile' ? 'Description' : group === 'Lecture' ? 'Outputs' : 'Content');
    return at(ribbon_js_1.RIBBON_GROUPS[group] ?? 'more', 'Additional settings');
}
function fixedFrame(values, output) { return values[output + '_media_size'] === 'fixed' && (0, compact_values_js_1.hasStoredValue)(values[output + '_media_width']) && (0, compact_values_js_1.hasStoredValue)(values[output + '_media_height']); }
function ribbonPosition(property, values = {}, types = []) { return ribbonPlacement(property, values, types).tab; }
function fieldValueState(model, key, pending = {}) {
    if (Object.hasOwn(pending, key))
        return 'draft';
    return (0, compact_values_js_1.hasStoredValue)(model.storedValues?.[key]) ? 'set' : 'unset';
}
// Short visual labels are qualified by their task/group. Search and accessible names
// retain the canonical property label; native user-renamed labels remain untouched.
const FIELD_LABELS = {
    footer_left: 'Left', footer_center: 'Center', footer_right: 'Right',
    slide_variant: 'Variant', chapter_start_variant: 'Variant', slide_background: 'Background color', background_size: 'Fit', background_opacity: 'Opacity', bare: 'Bare', expand_height: 'Expand height',
    background_fit: 'Fit', background_position: 'Position', background_media_opacity: 'Opacity', background_video_loop: 'Loop', background_video_autoplay: 'Autoplay',
    table_orientation: 'Structure', table_outputs: 'Outputs', table_density: 'Density', table_width: 'Width', table_columns: 'Column widths', table_gap: 'Spacing', table_image_position: 'Position', table_image_column_width: 'Column width', table_soft_labels: 'Soft labels', table_default_bullets: 'Default bullets',
    media_width: 'Width', media_height: 'Height', presentation_media_autoscale: 'Autoscale', presentation_media_size: 'Size', document_media_size: 'Size', presentation_media_preferred_height: 'Preferred height', presentation_media_min_height: 'Minimum height', document_media_max_height: 'Maximum height', media_align: 'Alignment', media_fit: 'Cropping', media_shadow: 'Shadow', media_border: 'Border', media_shadow_custom: 'Custom shadow', media_border_custom: 'Custom border', media_blend: 'Blend mode', lightbox: 'Lightbox', video_loop: 'Loop',
    code_line_numbers: 'Line numbers', code_highlights: 'Highlighted lines', code_width: 'Width', code_max_height: 'Maximum height',
    theme_font: 'Font family', theme_accent: 'Accent', theme_background: 'Background', theme_text: 'Text', theme_spacing: 'Spacing unit', theme_radius: 'Corner radius',
    source_issued_year: 'Year', source_issued_month: 'Month', source_issued_day: 'Day', source_type: 'Type', source_url: 'URL', contributor_role: 'Role',
    figure_caption: 'Caption', presentation_figure_caption: 'Caption', document_figure_caption: 'Caption', figure_label: 'Reference label', figure_reference: 'Reference text', figure_all_columns: 'Across document columns',
    drawio_steps: 'Reveal layers', drawio_viewport: 'Viewport', drawio_padding: 'Viewport padding', drawio_max_scale: 'Maximum zoom', drawio_min_scale: 'Minimum zoom', drawio_duration: 'Duration (ms)', drawio_easing: 'Easing',
    document_columns: 'Columns', document_language: 'Language', document_heading_numbering: 'Numbering', font_scale: 'Font scale', font_size: 'Font size', presentation_bullets: 'Bullets', document_bullets: 'Outline bullets', block_background: 'Color',
    margin: 'Margin', padding: 'Padding', note_outputs: 'Outputs',
    slide_bibliography: 'On each slide', bibliography_enabled: 'Bibliography', date_mode: 'Date', publication_date: 'Date', date_label: 'Text', slide_bibliography_style: 'Slide list style', all_columns: 'Span columns',
    chapter_heading: 'Heading', repeat_chapter_heading: 'Repeat heading',
    chapter_start_mode: 'Mode', chapter_start_layout: 'Layout', chapter_start_highlight: 'Highlight current chapter',
    presentation_contents_mode: 'Mode', presentation_contents_layout: 'Layout', presentation_contents_highlight: 'Highlight current chapter',
    document_contents: 'Show contents', document_contents_depth: 'Depth', chapter_contents_outputs: 'Outputs', chapter_contents_depth: 'Depth', chapter_contents_highlight: 'Highlight chapter', contents_scope: 'Scope', contents_outputs: 'Outputs', presentation_contents_depth: 'Presentation depth', toc_depth: 'Document depth'
};
function ribbonFieldLabel(property, fallback = property.label) {
    if (ribbon_js_1.SLIDE_ELEMENT_LABELS[property.key])
        return ribbon_js_1.SLIDE_ELEMENT_LABELS[property.key];
    if (fallback !== property.label)
        return fallback;
    if (/^(presentation|document)_(view|tone)$/.test(property.key))
        return property.key.endsWith('_view') ? 'View' : 'Tone';
    if (/^(presentation|document)_media_(width|height)$/.test(property.key))
        return property.key.endsWith('_width') ? 'Width' : 'Height';
    if (/^(margin|padding)_(top|right|bottom|left)$/.test(property.key))
        return property.key.split('_').at(-1).replace(/^./, c => c.toUpperCase());
    if (property.export?.path?.startsWith('theme.tones.'))
        return property.key.slice(6).replace(/^./, c => c.toUpperCase());
    if (property.export?.path?.startsWith('layout.'))
        return ({ mode: 'Layout', gap: 'Gap', gapCustom: 'Custom gap', ratio: 'Track ratio', columns: 'Column tracks', rows: 'Row tracks', place: 'Placement' })[property.export.path.slice(7)] ?? fallback;
    return FIELD_LABELS[property.key] ?? fallback;
}
const FIELD_HELP = {
    icon: 'Enter a symbol or choose favicon to request /favicon.ico from the site when the page first opens. If unavailable, the default symbol remains.',
    include_in_toc: 'Choose whether the Slide title appears in Chapter contents. Changing this leaves the Slide visible and preserves its Chapter in the Presentation roadmap.',
    chapter_start_mode: 'Choose Presentation roadmap for Chapter titles only, Chapter contents for Slide titles in the current Chapter, or Both for the two lists. Off skips the automatic presentation slide. Use defaults to follow the applicable defaults.',
    document_contents: 'Generate the main table of contents after the document title. Use a lecture-scoped Contents block if you want to place it elsewhere.',
    slide_background: 'Solid slide color, for example #e9c46a. For an image or video, place its media in a separate block inside the Slide and assign the ll.Slide.Background tag. Set fit, position and opacity on that background block. Clear this color before using a background block; the exporter rejects both providers together. Block surface color is a separate Design setting.',
    background_opacity: 'Opacity of the direct slide background, including its color. Use 0 for transparent, 1 for opaque, or 0.35 for 35% opacity. For media in an ll.Slide.Background block, set Opacity on that block instead.'
};
/** Width class of a ribbon input: code (a few characters), short (lengths, colours, numbers),
 * name (names and identifiers) or prose (a line of text that grows with the free width). */
const SHORT_FIELDS = new Set(['margin', 'padding', 'block_background', 'slide_background', 'document_language']);
const CODE_FIELDS = new Set(['port', 'code_language']);
const PROSE_FIELDS = new Set(['subtitle', 'footer_left', 'footer_center', 'footer_right', 'figure_caption', 'presentation_figure_caption', 'document_figure_caption', 'date_label', 'description', 'chapter_start_roadmap_heading', 'chapter_start_chapter_contents_heading', 'presentation_contents_roadmap_heading', 'presentation_contents_chapter_contents_heading', 'figure_reference', 'bibliography_style_custom', 'quote_author']);
function ribbonFieldSize(property) {
    if (CODE_FIELDS.has(property.key))
        return 'code';
    if (property.validation === 'length' || SHORT_FIELDS.has(property.key) || /^(margin|padding)_(top|right|bottom|left)$/.test(property.key) || property.type === 'number' || property.validation === 'color')
        return 'short';
    if (PROSE_FIELDS.has(property.key) || property.ui?.multiline)
        return 'prose';
    return ['default', 'url'].includes(property.type) || !property.type ? 'name' : null;
}
/** Display-only defaults: native keys and the application's save values are unchanged. */
function ribbonEmptyLabel(property, values = {}) {
    if (property.key === 'browser_initial')
        return 'Shown (default)';
    if (property.key === 'presentation_contents_mode')
        return 'Use saved scope';
    if (property.key === 'chapter_start_highlight' || property.key === 'presentation_contents_highlight')
        return 'Yes (default)';
    if (property.key === 'date_mode')
        return 'Auto';
    if (property.key === 'date_format')
        return 'Default';
    if (/^footer_(left|center|right)$/.test(property.key))
        return 'Template default';
    if (property.key === 'title_slide_style')
        return 'Inherit';
    if (property.key === 'slide_variant')
        return 'Use defaults';
    if (property.type === 'node' || property.type === 'checkbox')
        return 'Not set';
    if (['source_type', 'contributor_role'].includes(property.key))
        return 'Choose…';
    const output = /^(presentation|document)_(view|tone)$/.exec(property.key);
    if (output && values[output[2]] != null && values[output[2]] !== '' && values[output[2]] !== 'inherit')
        return 'As Shared';
    if (property.export?.path?.startsWith('appearance.') || property.export?.path?.startsWith('layout.'))
        return 'Design default';
    return 'Use defaults';
}
function ribbonSelectState(property, value, values = {}) {
    const choices = property.choices ? (0, field_ui_js_1.availableChoices)(property, values, value) : [{ key: 'true', label: 'Yes' }, { key: 'false', label: 'No' }];
    const concrete = ['slide_type', 'visibility'].includes(property.key) ? ribbonFallback(property, values) : null;
    const inherited = value === 'inherit' && choices.some(c => c.key === 'inherit');
    return { choices: choices.filter(c => c.key !== 'inherit' || inherited),
        empty: concrete || property.key === 'block_type' || inherited ? null : { key: '', label: ribbonEmptyLabel(property, values) },
        value: value == null ? concrete ?? '' : String(value) };
}
function ribbonChoiceLabel(property, key, fallback, value, values = {}) {
    if (property.key === 'visibility') {
        const label = ribbon_js_1.VISIBILITY_LABELS[key] ?? fallback;
        return value == null && key === ribbonSelectState(property, value, values).value ? `${label} (default)` : label;
    }
    if (key === 'inherit')
        return ribbonEmptyLabel(property);
    // add-date-format-setting: each format is shown by an example of today's date.
    if (property.key === 'date_format')
        return (0, date_format_js_1.formatDateExample)(values.$today ?? new Date(), key);
    if (property.key === 'slide_bibliography_style' && key === 'default' && fallback === property.choices?.find(c => c.key === key)?.label)
        return 'Standard';
    return ribbon_js_1.SLIDE_ELEMENT_LABELS[property.key] ? (key === 'true' ? 'Hide' : 'Show') : fallback;
}
function ribbonHelpProperty(property, values = {}) {
    if (property.validation === 'json-artifact-list')
        return { ...property, ui: { ...property.ui, emptyLabel: 'Inherit', help: 'Order is preserved when you save the list.' } };
    const defaults = property.key === 'slide_type' ? 'Standard is the normal export fallback. Showing it without a local marker writes nothing; an initialized Title stays local. Explicit template or Lecturer defaults may supply a different unset value. Reset removes the local override.' :
        ['block_type', 'visibility'].includes(property.key) ? '' :
            'An empty value follows the applicable defaults; this is not an effective-export preview. Depending on this field, declared Chapter or Lecture defaults, the referenced DesignProfile, template/preset settings and Lecturer fallbacks can apply. Ordinary parent local styles are not inherited. As Shared is shown only when a local Shared value is present. A stored Inherit follows the same resolution without being removed until an explicit edit or reset.';
    if (property.key === 'visibility')
        return { ...property, choices: property.choices?.map(c => ({ ...c, label: ribbon_js_1.VISIBILITY_LABELS[c.key] ?? c.label })), ui: { ...property.ui, emptyLabel: ribbon_js_1.VISIBILITY_LABELS[ribbonFallback(property, values)] + ' (default)', help: 'Local export visibility. Presentation only is the normal default for a Title Slide; Always is the normal default for other content. This is not an effective-output preview. Excluded ancestors and disabled lecture outputs still exclude this content; configured template or Lecturer defaults can also apply when unset. Export exclusion does not hide authored content in Logseq.' } };
    return { ...property, choices: property.choices?.map(c => ({ ...c, label: ribbonChoiceLabel(property, c.key, c.label) })), ui: { ...property.ui, emptyLabel: property.key === 'title_slide_style' ? 'Inherit' : property.key === 'slide_type' ? 'Standard (normal fallback; no local override)' : 'No local override. Follow the applicable configured defaults.', help: [FIELD_HELP[property.key] ?? property.ui?.help, defaults].filter(Boolean).join(' ') } };
}
function ribbonModel(schema, model, { active = 'tag', revealed = new Set(), showAll = false, pending = {}, split = new Set() } = {}) {
    const types = model.types ?? model.values.$types ?? [], values = model.values;
    const candidates = schema.tags.filter(t => types.includes(t.key) && !t.abstract);
    const mostSpecific = candidates.filter(t => !candidates.some(other => other.key !== t.key && typesIncludeParent(schema, other, t.key)));
    const label = mostSpecific.length === 1 ? (mostSpecific[0].key === 'app-component' ? 'App Component' : mostSpecific[0].name.split('.').at(-1)) :
        mostSpecific.length > 1 ? 'Type conflict' : 'Content';
    const contextual = model.context?.kind === 'contextual';
    const titleStyleApplies = !contextual && (types.includes('design-profile') || (types.includes('slide') && values.slide_type === 'title'));
    const all = model.all.filter(p => !p.deprecated && !ribbonFieldUsesNativeEditor(p.key) && (p.key !== 'title_slide_style' || titleStyleApplies));
    const position = p => ribbonPlacement(p, values, types);
    // Linked settings show one control until the outputs differ or the author splits them.
    const links = types.includes('logo') ? new Map() : (0, ribbon_linking_js_1.linkStates)(all, model.storedValues ?? {}, { split, revealed });
    const roles = new Map(), hiddenLinked = new Set();
    for (const link of links.values()) {
        const visible = (0, ribbon_linking_js_1.visibleLinkedKeys)(link);
        for (const property of [...link.members.shared, ...link.members.presentation, ...link.members.document]) {
            if (visible.has(property.key))
                roles.set(property.key, { link: link.setting.key, role: (0, ribbon_linking_js_1.linkedRole)(link, property) });
            else if (!revealed.has(property.key) && !showAll)
                hiddenLinked.add(property.key);
        }
    }
    const header = all.filter(p => !contextual && ['header', 'visibility'].includes(position(p).tab));
    const recovery = all.filter(p => position(p).tab === 'recovery');
    const fields = all.filter(p => !['header', 'visibility', 'recovery'].includes(position(p).tab) && !hiddenLinked.has(p.key) && (showAll || revealed.has(p.key) || (0, field_ui_js_1.fieldIsRelevant)(p, values) || roles.get(p.key)?.role === 'linear'));
    const count = (items, state) => items.filter(p => state === 'draft' ? Object.hasOwn(pending, p.key) : (0, compact_values_js_1.hasStoredValue)(model.storedValues?.[p.key])).length;
    const tabs = ribbon_js_1.RIBBON_TABS.map(t => ({ ...t, label: t.key === 'tag' ? label : t.label,
        setCount: count(all.filter(p => position(p).tab === t.key), 'set'), draftCount: count(all.filter(p => position(p).tab === t.key), 'draft'),
        fields: fields.filter(p => position(p).tab === t.key) })).filter(t => t.fields.length);
    const contextualTab = values.$content?.find(k => ['code', 'image', 'video', 'diagram', 'table'].includes(k));
    const preferred = contextual ? contextualTab ?? 'tag' : types.includes('slide') ? 'slide' : types.includes('group') ? 'layout' : types.includes('block') && !tabs.some(t => t.key === 'tag') ? 'appearance' : 'tag';
    const selected = tabs.some(t => t.key === active) ? active : tabs.some(t => t.key === preferred) ? preferred : tabs[0]?.key ?? null;
    const selectedFields = tabs.find(t => t.key === selected)?.fields ?? [], groups = [];
    for (const property of selectedFields) {
        const info = position(property);
        let group = groups.find(g => g.key === info.key);
        if (!group) {
            group = { ...info, fields: [], details: [], all: [] };
            groups.push(group);
        }
        group.all.push(property);
        group[info.detail ? 'details' : 'fields'].push(property);
    }
    const order = ribbon_js_1.RIBBON_GROUP_ORDER[selected] ?? [], rank = g => { const i = order.indexOf(g.label); return i < 0 ? order.length : i; };
    groups.sort((a, b) => rank(a) - rank(b));
    const arrangement = ribbonArrangement(groups, selected, types);
    const scopeOf = p => roles.get(p.key)?.role === 'linked' ? 'shared' : p.export?.target ?? 'shared';
    for (const group of groups) {
        group.setCount = count(group.details, 'set');
        group.draftCount = count(group.details, 'draft');
        const scopes = new Set(group.all.filter(p => roles.get(p.key)?.role !== 'linear').map(scopeOf));
        group.target = group.label === 'Size' ? 'rows' : scopes.size === 1 ? [...scopes][0] : 'mixed';
        // A group folded into one detail shows no title that could carry the mark; its fields carry their own.
        if (!group.fields.length && group.details.every(p => position(p).detail === group.label))
            group.target = 'mixed';
        // One Set per output or Join per linked setting; View and Tone share a group.
        group.links = [...new Set(group.all.map(p => roles.get(p.key)?.link).filter(Boolean))].map(key => { const link = links.get(key); return { key, state: link.state, differs: link.differs, joinValue: link.joinValue, linear: link.linear }; });
        if (group.links.length)
            group.link = group.links[0];
        group.line = ['image', 'video', 'diagram'].includes(selected) && group.label !== 'Size' ? (group.label === 'Caption' ? 2 : 1) : null;
    }
    return { label, tabs, active: selected, groups, arranged: arrangement, fields: groups.flatMap(g => [...g.fields, ...g.details]), header, recovery, visibility: header.find(p => p.key === 'visibility'), actions: [],
        roles, links, hiddenLinked,
        search: all.filter(p => position(p).tab !== 'recovery' && (!contextual || !['header', 'visibility'].includes(position(p).tab))).map(property => ({ property, label: property.label, active: (0, field_ui_js_1.fieldIsRelevant)(property, values), hint: (0, additional_fields_js_1.inactiveHint)(property, schema, values), tab: position(property).tab })) };
}
/** Places each group of the open tab in a numbered row or in the column beside the rows.
 * Groups that the tab's arrangement does not list follow in one further row, in their order.
 * Returns false for tabs without an arrangement; their groups flow as whole groups. */
function ribbonArrangement(groups, tab, types = []) {
    const publication = types.includes('publication') || types.includes('design-profile');
    const spec = (publication && ribbon_js_1.RIBBON_ROWS['publication:' + tab]) || ribbon_js_1.RIBBON_ROWS[tab];
    if (!spec)
        return false;
    const placed = new Map();
    spec.rows.forEach((labels, i) => labels.forEach((label, j) => placed.set(label, { row: i + 1, at: j })));
    (spec.column ?? []).forEach((label, j) => placed.set(label, { column: true, at: j }));
    const used = [...new Set(groups.map(g => placed.get(g.label)?.row).filter(Boolean))].sort((a, b) => a - b);
    // Empty rows close up, so that the rows that remain are numbered 1, 2, ...
    const renumber = new Map(used.map((row, i) => [row, i + 1])), extra = used.length + 1;
    for (const group of groups) {
        const at = placed.get(group.label);
        group.column = Boolean(at?.column);
        group.arrangedRow = at?.column ? null : at ? renumber.get(at.row) : extra;
        group.at = at?.at ?? 99;
    }
    groups.sort((a, b) => (a.column - b.column) || ((a.arrangedRow ?? 0) - (b.arrangedRow ?? 0)) || (a.at - b.at));
    return true;
}
/** Stored values of retired fields, retired choices and retired forms of a value, for the read-only notice. Display only:
 * the values stay in the graph and are removed only in Logseq's own property editor. */
function ribbonRetiredValues(schema, diagnostics = [], storedValues = {}) {
    const text = v => Array.isArray(v) ? v.map(text).join(', ') : v != null && typeof v === 'object' ? String(v.title ?? v['block/title'] ?? v.id ?? '') : String(v);
    return diagnostics.filter(d => ['RETIRED_NATIVE_FIELD', 'RETIRED_NATIVE_CHOICE', 'RETIRED_NATIVE_VALUE'].includes(d.code)).map(d => {
        const p = schema.properties.find(p => p.key === d.key);
        return { key: d.key, label: p?.label ?? d.key, value: d.choice ?? text(storedValues[d.key]), kind: d.code === 'RETIRED_NATIVE_CHOICE' ? 'choice' : 'field' };
    });
}
/** Output scope of a field as rendered: linked controls apply to both outputs. */
function ribbonFieldScope(ribbon, property) {
    const role = ribbon.roles?.get(property.key)?.role;
    return role === 'linked' ? 'shared' : role === 'linear' ? 'document' : property.export?.target ?? 'shared';
}
function typesIncludeParent(schema, tag, key, seen = new Set()) {
    if (seen.has(tag.key))
        return false;
    seen.add(tag.key);
    return tag.parents.some(p => p === key || typesIncludeParent(schema, schema.tags.find(t => t.key === p) ?? { key: p, parents: [] }, key, seen));
}
const GALLERY = new Set(['slide_layout', 'layout_common', 'document_layout']);
const SWATCHES = new Set(['tone', 'presentation_tone', 'document_tone', 'default_block_tone']);
const SYMBOL_TOGGLES = { page_break: 'page-break', column_break: 'column-break', all_columns: 'span-columns', hide_title: 'show-title', hide_header: 'show-header', hide_footer: 'show-footer', hide_chrome: 'show-decoration', presentation_bullets: 'bullets', document_bullets: 'bullets', media_fit: 'crop' };
// Media size modes are short words in a segmented control; help and search keep the full choice names.
// Header visibility segments are pictograms of the outputs; names stay in the accessible name, hover name and value word.
const SEGMENT_ICONS = { visibility: { show: 'output-both', presentation: 'output-presentation', document: 'output-document', hidden: 'eye-off' }, structure: { flat: 'structure-flat', chapters: 'structure-chapters' } };
const SEGMENT_WORDS = { date_mode: { generation: 'Auto', fixed: 'Date', custom: 'Text', none: 'None' }, presentation_media_size: { fit: 'Fit', fill: 'Fill', fixed: 'Fixed', original: 'Original' }, document_media_size: { text: 'Text width', original: 'Original', fixed: 'Fixed' } };
const asKey = v => v == null || v === '' ? null : typeof v === 'boolean' ? String(v) : String(v);
/** Normal fallback shown in neutral form, only where no configured scope can replace it. */
function ribbonFallback(property, values = {}) {
    if (property.key === 'browser_initial')
        return 'shown';
    if (property.key === 'slide_type')
        return 'standard';
    if (property.key === 'visibility')
        return values.$types?.includes('slide') && values.slide_type === 'title' ? 'presentation' : 'show';
    if (property.authoring?.defaultScopes?.length)
        return null;
    const effective = property.authoring?.defaults?.effective;
    return effective?.kind === 'value' && !Array.isArray(effective.value) ? asKey(effective.value) : null;
}
/** Control form, options and state for a choice or yes/no field. Display only. */
const OUTPUTS = [['presentation', 'Presentation'], ['document', 'Document']];
/** Outputs as two toggles. The last output that is on cannot be turned off, No outputs is not
 * offered, and a stored No outputs is disclosed with its Reset route. */
function ribbonOutputsControl(stored) {
    const list = Array.isArray(stored) ? stored.map(String) : stored == null || stored === '' ? [] : [String(stored)];
    const local = list.length > 0, none = list.includes('none'), current = local ? list.filter(k => k !== 'none') : OUTPUTS.map(([k]) => k);
    const unknown = list.filter(k => !['presentation', 'document', 'none'].includes(k));
    const options = OUTPUTS.map(([key, label]) => {
        const on = current.includes(key);
        return { key, label, icon: 'output-' + key, on,
            locked: on && current.length === 1 && !none ? 'At least one output stays on' : null };
    });
    const word = none ? 'No outputs' : current.length === 2 ? 'Both' : current[0] === 'presentation' ? 'Presentation only' : 'Document only';
    return { form: 'outputs', options, local, none, unknown, word: local ? word : word + ' · default',
        activate: key => { const next = current.includes(key) ? current.filter(k => k !== key) : [...current, key]; return none ? [key] : next.length ? OUTPUTS.map(([k]) => k).filter(k => next.includes(k)) : undefined; } };
}
function ribbonControl(property, values = {}, stored = values[property.key]) {
    const key = property.key, value = asKey(stored), fallback = ribbonFallback(property, values);
    if (key === 'outputs')
        return ribbonOutputsControl(stored);
    if (property.cardinality === 'many')
        return { form: 'list' };
    // A number with at most five integer values is a segmented control of those values.
    if (property.type === 'number' && property.integer && property.min != null && property.max != null && property.max - property.min <= 4) {
        const options = [];
        for (let n = property.min; n <= property.max; n++)
            options.push({ key: String(n), label: String(n), help: '' });
        const unknown = value != null && !options.some(o => o.key === value);
        return { form: 'segments', options, value, fallback: options.some(o => o.key === fallback) ? fallback : null, local: value != null, unknown, activate: choice => choice === value ? null : choice };
    }
    if (key === 'halign' || key === 'valign')
        return { form: 'grid', axis: key === 'halign' ? 'x' : 'y', value, fallback, local: value != null };
    if (key === 'media_fit')
        return { form: 'toggle', icon: SYMBOL_TOGGLES.media_fit, on: (value ?? fallback) === 'cover', value, fallback, local: value != null, label: 'Crop to fill',
            activate: () => value != null ? null : fallback === 'cover' ? 'contain' : 'cover', explicit: [{ input: 'cover', label: 'Fill frame and crop edges' }, { input: 'contain', label: 'Show whole image' }], unknown: value != null && !['cover', 'contain'].includes(value) };
    if (property.type === 'checkbox') {
        const invert = Boolean(ribbon_js_1.SLIDE_ELEMENT_LABELS[key]), current = value ?? fallback, flag = current == null ? null : current === 'true';
        return { form: 'toggle', icon: SYMBOL_TOGGLES[key] ?? null, invert, on: flag == null ? null : invert ? !flag : flag, value, fallback, local: value != null,
            activate: () => value != null ? null : String(!(fallback === 'true')),
            explicit: [{ input: 'true', label: ribbonChoiceLabel(property, 'true', 'Yes') }, { input: 'false', label: ribbonChoiceLabel(property, 'false', 'No') }] };
    }
    if (!property.choices || key === 'block_type')
        return { form: property.choices ? 'list' : null };
    const short = key === 'visibility' ? ribbon_js_1.VISIBILITY_LABELS : SEGMENT_WORDS[key] ?? {}, icons = SEGMENT_ICONS[key] ?? {};
    const options = (0, field_ui_js_1.availableChoices)(property, values, stored).filter(c => c.key !== 'inherit' && !c.legacy).map(c => ({ key: c.key, label: short[c.key] ?? ribbonChoiceLabel(property, c.key, c.label), help: c.help ?? '', ...icons[c.key] ? { icon: icons[c.key] } : {}, ...key === 'layout_common' && ribbon_linking_js_1.PRESENTATION_ONLY_LAYOUTS.has(c.key) ? { scope: 'presentation' } : {} }));
    const form = GALLERY.has(key) ? 'gallery' : SWATCHES.has(key) ? 'swatches' : options.length >= 2 && options.length <= 5 ? 'segments' : 'list';
    if (form === 'list')
        return { form };
    const unknown = value != null && !options.some(o => o.key === value);
    return { form, options, value, fallback: options.some(o => o.key === fallback) ? fallback : null, local: value != null, unknown,
        activate: choice => choice === value ? null : choice };
}

}, {"./compact-values.js":"src/compact-values.js","../config/ribbon.js":"config/ribbon.js","./field-ui.js":"src/field-ui.js","./additional-fields.js":"src/additional-fields.js","./browser-fields.js":"src/browser-fields.js","./date-format.js":"src/date-format.js","./ribbon-linking.js":"src/ribbon-linking.js"}],
"src/compact-values.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasStoredValue = hasStoredValue;
exports.displayStoredValue = displayStoredValue;
exports.compactValues = compactValues;
/** Minimal view uses stored, relevant values only, not inferred defaults. */
const model_js_1 = require("./model.js");
const field_ui_js_1 = require("./field-ui.js");
const artifact_list_js_1 = require("./artifact-list.js");
function hasStoredValue(value) {
    if (Array.isArray(value))
        return value.some(hasStoredValue);
    return value !== undefined && value !== null && !(typeof value === 'string' && value.trim() === '');
}
function displayStoredValue(spec, value, inv) {
    if (spec.validation === 'json-artifact-list') {
        const { kind, ids } = (0, artifact_list_js_1.readArtifactList)(spec, value);
        return kind === 'invalid' ? 'Invalid list' : kind === 'local' ? (ids.join(', ') || 'Empty list') : '';
    }
    const one = v => {
        if (spec.choices) {
            const c = spec.choices.find(x => x.key === v);
            if (c)
                return (0, model_js_1.entityTitle)(inv.choices.get(c.uuid)) || c.label;
        }
        if (spec.type === 'checkbox')
            return v === true ? 'Yes' : v === false ? 'No' : String(v);
        if (v != null && typeof v === 'object')
            return (0, model_js_1.entityTitle)(v) || '';
        return String(v ?? '');
    };
    return (Array.isArray(value) ? value.filter(hasStoredValue).map(one) : [one(value)]).filter(Boolean).join(', ');
}
function compactValues(model, inv) {
    return model.all.filter(p => !p.deprecated && (0, field_ui_js_1.fieldIsRelevant)(p, model.values) && !(p.key === 'slide_type' && model.values.$firstSlide !== true && model.values.slide_type === 'standard') && hasStoredValue(model.storedValues?.[p.key]))
        .map(p => ({ key: p.key, label: (0, model_js_1.authoredTitle)(p, inv.properties.get(p.key)) || p.label, text: displayStoredValue(p, model.storedValues[p.key], inv) })).filter(p => p.text);
}

}, {"./model.js":"src/model.js","./field-ui.js":"src/field-ui.js","./artifact-list.js":"src/artifact-list.js"}],
"src/field-ui.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fieldIsInline = fieldIsInline;
exports.fieldIsVisible = fieldIsVisible;
exports.editorGroup = editorGroup;
exports.fieldIsRelevant = fieldIsRelevant;
exports.availableChoices = availableChoices;
exports.orderedFields = orderedFields;
exports.emptyFieldLabel = emptyFieldLabel;
const browser_fields_js_1 = require("./browser-fields.js");
const conditions_js_1 = require("./conditions.js");
function fieldIsInline(property, values = {}) {
    if (values.browser_source && ['project_directory', 'port', 'domain_preset'].includes(property.key))
        return true;
    if (property.key === 'slide_type' && values.$firstSlide !== true)
        return false;
    return Boolean(property.ui?.inline) && (!property.ui.inlineTypes || property.ui.inlineTypes.some(t => (values.$types ?? []).includes(t)));
}
function fieldIsVisible(property, values = {}) {
    if (property.key === 'slide_type' && values.$firstSlide !== true && (!values.slide_type || values.slide_type === 'standard'))
        return false;
    return fieldIsRelevant(property, values) && (fieldIsInline(property, values) || values[property.key] != null && values[property.key] !== '' && (property.cardinality !== 'many' || values[property.key].length > 0));
}
function editorGroup(property, values = {}) {
    const path = property.export?.path ?? '', target = property.export?.target ?? 'shared';
    if (path.startsWith('layout.')) {
        const mode = values[target === 'presentation' ? 'slide_layout' : target === 'document' ? 'document_layout' : 'layout_common'];
        const scope = target === 'presentation' ? 'Presentation' : target === 'document' ? 'Document' : 'Shared';
        return { key: `layout-${target}`, label: `${scope} layout${mode ? ' · ' + mode.replaceAll('-', ' ') : ''}` };
    }
    const name = property.ui?.group ?? 'Other';
    return { key: name, label: name };
}
function fieldIsRelevant(property, values, { showAll = false } = {}) {
    if (!(0, browser_fields_js_1.browserFieldAllowed)(property.key, values))
        return false;
    if (showAll)
        return true;
    if ((values.$types ?? []).includes('logo') && property.key !== 'block_type' && !property.export?.path?.startsWith('logo.'))
        return false;
    const background = (values.$types ?? []).some(t => ['slide-background', 'block-background'].includes(t));
    if (background && !['block_type', 'visibility'].includes(property.key) && !property.export?.path?.startsWith('background.'))
        return false;
    const ui = property.ui ?? {};
    if (ui.content && !ui.content.some(kind => (values.$content ?? []).includes(kind)))
        return false;
    if (ui.types && !ui.types.some(type => (values.$types ?? []).includes(type)))
        return false;
    if (ui.contentContainer && ['table', 'output-note', 'contents', 'bibliography', 'browser-pane', 'slide-background', 'block-background', 'logo'].includes(values.block_type))
        return false;
    return !ui.showWhen || (0, conditions_js_1.matches)(ui.showWhen, values);
}
/** Keep a stored legacy/inactive value visible, without offering it for new use. */
function availableChoices(property, values = {}, current = values[property.key]) {
    const selected = new Set(Array.isArray(current) ? current : [current]);
    if (property.key === 'browser_initial' && values.browser_locked)
        return property.choices.filter(c => c.key !== 'tab' || selected.has(c.key));
    const kind = property.export?.path === 'defaults.table.view' ? 'table' : property.export?.path?.startsWith('defaults.block.') ? 'content' : values.$kind ?? (values.block_type === 'table' ? 'table' : 'content');
    if (['slide_layout', 'layout_common'].includes(property.key) &&
        (values.block_type === 'browser' || values.block_type === 'group' && values.$insideBrowser))
        return property.choices.filter(c => ['columns', 'rows'].includes(c.key) || selected.has(c.key));
    return (property.choices ?? []).filter(c => selected.has(c.key) ||
        (0, conditions_js_1.choiceAllowed)(c, values, kind));
}
function orderedFields(schema, keys) {
    const groups = schema.ui?.groups ?? [];
    const groupOrder = p => { const i = groups.indexOf(p.ui?.group ?? 'Other'); return i < 0 ? groups.length : i; };
    return [...new Set(keys)].map(k => schema.properties.find(p => p.key === k)).filter(Boolean).sort((a, b) => (a.ui?.order ?? 100) - (b.ui?.order ?? 100) || groupOrder(a) - groupOrder(b));
}
/** Compact display only; the property help retains the full default semantics. */
function emptyFieldLabel(property) {
    const label = property.ui?.emptyLabel;
    if (!label || ['Standard / no local override', 'Unset / no local override'].includes(label))
        return 'Default';
    if (label === 'Use parent setting')
        return 'Inherit';
    if (label === 'Generated (automatic)')
        return 'Auto';
    return label;
}

}, {"./browser-fields.js":"src/browser-fields.js","./conditions.js":"src/conditions.js"}],
"src/artifact-list.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readArtifactList = readArtifactList;
const authoring_contract_js_1 = require("./authoring-contract.js");
function readArtifactList(spec, value) {
    if (value == null || value === '')
        return { kind: 'inherit', ids: [] };
    if (typeof value !== 'string')
        return { kind: 'invalid', ids: [] };
    try {
        (0, authoring_contract_js_1.validateAuthoringValue)(spec, value);
        return { kind: 'local', ids: JSON.parse(value) };
    }
    catch {
        return { kind: 'invalid', ids: [] };
    }
}

}, {"./authoring-contract.js":"src/authoring-contract.js"}],
"src/authoring-contract.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AUTHORING_VECTORS = void 0;
exports.isColor = isColor;
exports.validateAuthoringValue = validateAuthoringValue;
exports.completeLength = completeLength;
exports.authoringContract = authoringContract;
exports.normalizeAuthoringValue = normalizeAuthoringValue;
exports.resolveDraftField = resolveDraftField;
exports.expandDraftSpacing = expandDraftSpacing;
exports.resolveDraftSpacing = resolveDraftSpacing;
exports.draftFieldIsActive = draftFieldIsActive;
/** Shared validation and a serializable contract for the future export adapter. */
const model_js_1 = require("./model.js");
/** What the Slide background field accepts. The same colours as `color` in the app's app/authoring/styling.py;
 * apps/lecturer-app/tests/fixtures/slide-background-colors.json holds the shared examples. */
const COLOR_NAMES = new Set(['black', 'white', 'red', 'green', 'blue', 'gray', 'grey', 'orange', 'purple', 'yellow', 'transparent', 'navy', 'teal', 'lime', 'maroon', 'silver', 'aqua', 'fuchsia', 'olive']);
function isColor(value) {
    const text = String(value).trim().toLowerCase(), rgb = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/.exec(text);
    return COLOR_NAMES.has(text) || /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}(?:[0-9a-f]{2})?)$/.test(text) || Boolean(rgb && rgb.slice(1).every(n => Number(n) <= 255));
}
function validateAuthoringValue(spec, value) {
    if (value == null || value === '')
        return;
    if (Array.isArray(value) && value.length > 1 && value.some(v => spec.exclusiveChoices?.includes(v)))
        throw new Error(`${spec.label}: No outputs must be selected alone.`);
    const s = String(value).trim();
    if (spec.key === 'slide_background' && !isColor(s))
        throw new Error(`${spec.label}: use a color such as #e9c46a. An image or video is a separate ll.Slide.Background block.`);
    if (spec.validation === 'json-artifact-list') {
        let data;
        try {
            data = JSON.parse(s);
        }
        catch {
            throw new Error(`${spec.label}: use a JSON array of artifact IDs.`);
        }
        if (!Array.isArray(data) || new Set(data).size !== data.length || data.some(v => typeof v !== 'string' || !/^[a-z0-9][a-z0-9._-]*$/.test(v)))
            throw new Error(`${spec.label}: use unique exact artifact IDs in a JSON array.`);
    }
    if (spec.validation === 'json-object') {
        let data;
        try {
            data = JSON.parse(s);
        }
        catch {
            throw new Error(`${spec.label} must be a JSON object.`);
        }
        if (!data || typeof data !== 'object' || Array.isArray(data))
            throw new Error(`${spec.label} must be a JSON object.`);
    }
    if (spec.validation === 'line-ranges' && !/^\d+(?:\s*-\s*\d+)?(?:\s*[,|]\s*\d+(?:\s*-\s*\d+)?)*$/.test(s))
        throw new Error(`${spec.label}: use line numbers, ranges and | between steps, for example 1-3|5,7.`);
    if (spec.validation === 'length' && !/^(?:auto|none|fit-content|max-content|min-content|0|(?:\d+(?:\.\d*)?|\.\d+)(?:%|px|pt|pc|mm|cm|in|em|rem|vw|vh|vmin|vmax)|(?:calc|min|max|clamp|var)\([^;{}]+\))$/i.test(s))
        throw new Error(`${spec.label}: enter a length such as 80%, 12cm or 2rem, or auto.`);
}
/** A plain number committed to a single-length field is read as em in every output.
 * Zero, keywords, units and expressions are returned unchanged for the normal validation. */
function completeLength(spec, text) {
    if (spec?.validation !== 'length' || typeof text !== 'string')
        return text;
    const s = text.trim();
    return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s) && Number(s) > 0 ? s + 'em' : text;
}
function authoringContract(schema) {
    return { ...schema.authoring, schemaVersion: schema.version,
        types: schema.tags.map(t => ({ key: t.key, uuid: t.uuid, legacy: Boolean(t.legacy), abstract: Boolean(t.abstract), parents: t.parents, contexts: t.contexts ?? [], contextPolicy: 'nearest structure ancestor; ordinary content containers are transparent', nativeObjects: ['page', 'block'], initialValues: t.defaults ?? {}, properties: (0, model_js_1.inheritedPropertyKeys)(schema, [t.key]) })),
        fields: schema.properties.map(p => ({ key: p.key, apiKey: p.apiKey, type: p.type, cardinality: p.cardinality, ...p.export,
            allowedTypes: schema.tags.filter(t => !t.abstract && (0, model_js_1.inheritedPropertyKeys)(schema, [t.key]).includes(p.key)).map(t => t.key),
            constraints: { min: p.min ?? null, max: p.max ?? null, integer: Boolean(p.integer), nodeTags: p.nodeTags ?? [], validation: p.validation ?? null, exclusiveChoices: p.exclusiveChoices ?? [] },
            nativeDefaultChoice: p.nativeDefaultChoice ?? null,
            initialValues: Object.fromEntries(schema.tags.filter(t => Object.hasOwn(t.defaults ?? {}, p.key)).map(t => [t.key, t.defaults[p.key]])),
            semantics: p.authoring,
            choices: p.choices?.map(c => ({ key: c.key, uuid: c.uuid, label: c.label, help: c.help, legacy: Boolean(c.legacy), kinds: c.kinds, when: c.when, activation: c.when ?? { always: true } })),
            validation: p.validation, ui: p.ui })), presets: schema.presets, vectors: exports.AUTHORING_VECTORS };
}
/** Draft boundary: values already decoded to stable keys by a future native adapter.
 * No graph reads or writes, parent traversal, or renderer support is implied.
 */
function normalizeAuthoringValue(field, value, { present = true } = {}) {
    if (!present)
        return { state: 'missing' };
    const fail = message => { throw new Error(`${field.key}: ${message}`); };
    if (value == null || value === '')
        fail('EMPTY_NATIVE_VALUE');
    const constraints = field.constraints ?? field;
    if (field.choices) {
        const values = field.cardinality === 'many' ? value : [value];
        if (!Array.isArray(values) || !values.length)
            fail('AMBIGUOUS_EMPTY_SELECTION');
        if (values.some(v => !field.choices.some(c => c.key === v)))
            fail('UNKNOWN_CHOICE');
        if (new Set(values).size !== values.length)
            fail('DUPLICATE_CHOICE');
        if (values.some(v => constraints.exclusiveChoices?.includes(v))) {
            if (values.length !== 1)
                fail('EXCLUSIVE_CHOICE');
            return { state: 'value', value: [] };
        }
        if (field.cardinality === 'one' && value === 'inherit')
            return { state: 'inherit' };
        return { state: 'value', value: field.cardinality === 'many' ? field.choices.filter(c => values.includes(c.key)).map(c => c.key) : value };
    }
    if (field.type === 'number') {
        if (typeof value !== 'number' || !Number.isFinite(value) || constraints.integer && !Number.isInteger(value) || constraints.min != null && value < constraints.min || constraints.max != null && value > constraints.max)
            fail('NUMBER_CONSTRAINT');
    }
    else if (field.type === 'checkbox') {
        if (typeof value !== 'boolean')
            fail('BOOLEAN_REQUIRED');
    }
    else if (field.type === 'node') {
        if (!value || typeof value !== 'object' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value.uuid) || !Array.isArray(value.tags) || constraints.nodeTags.length && !value.tags.some(t => constraints.nodeTags.includes(t)))
            fail('NODE_TARGET');
    }
    else {
        if (typeof value !== 'string' || !value.trim())
            fail('TEXT_REQUIRED');
        if (field.type === 'date') {
            const date = new Date(`${value}T00:00:00Z`);
            if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value)
                fail('CALENDAR_DATE');
        }
        if (field.type === 'url') {
            let url;
            try {
                url = new URL(value);
            }
            catch {
                fail('ABSOLUTE_URL');
            }
            if (!['http:', 'https:'].includes(url.protocol))
                fail('HTTP_URL');
        }
        validateAuthoringValue({ ...field, label: field.key, validation: constraints.validation ?? field.validation }, value);
        if ((constraints.validation ?? field.validation) === 'json-artifact-list')
            return { state: 'value', value: JSON.parse(value) };
    }
    return { state: 'value', value: structuredClone(value) };
}
function resolveDraftField(contract, key, candidates, { kind = 'block' } = {}) {
    const field = contract.fields.find(f => f.key === key);
    if (!field)
        throw new Error(`Unknown field: ${key}`);
    const ranked = candidates.map(c => ({ ...c, rank: contract.resolution.indexOf(c.level) }));
    if (ranked.some(c => c.rank < 0))
        throw new Error('Unknown precedence level');
    if (new Set(ranked.map(c => c.rank)).size !== ranked.length)
        throw new Error('Duplicate precedence level');
    for (const c of ranked.sort((a, b) => a.rank - b.rank)) {
        const normalized = normalizeAuthoringValue(field, c.value, { present: c.present ?? true });
        if (normalized.state === 'value')
            return { ...normalized, provenance: c.level };
    }
    const fallback = field.semantics.defaults.effective;
    if (fallback.kind === 'by-node-kind')
        return { state: 'value', value: structuredClone(fallback.values[kind] ?? fallback.otherwise), provenance: 'lecturer' };
    return fallback.kind === 'value' ? { state: 'value', value: structuredClone(fallback.value), provenance: 'lecturer' } : { state: 'missing', provenance: 'unset' };
}
function expandDraftSpacing(shorthand, sides = {}, box = 'margin') {
    const parts = shorthand == null ? [] : String(shorthand).trim().split(/\s+/);
    const valid = value => /^(?:0|-?(?:\d+(?:\.\d*)?|\.\d+)(?:px|pt|pc|mm|cm|in|em|rem|%))$/.test(value) && !(box === 'padding' && value.startsWith('-'));
    if (parts.length > 4 || parts.some(v => !valid(v)))
        throw new Error('NONPORTABLE_SPACING');
    const [top, right = top, bottom = top, left = right] = parts;
    const result = parts.length ? { top, right, bottom, left } : {};
    for (const side of ['top', 'right', 'bottom', 'left'])
        if (Object.hasOwn(sides, side)) {
            if (!valid(String(sides[side])))
                throw new Error('NONPORTABLE_SPACING');
            result[side] = String(sides[side]);
        }
    return result;
}
function resolveDraftSpacing(contract, candidates, box = 'margin') {
    const ranked = candidates.map(c => ({ ...c, rank: contract.resolution.indexOf(c.level) }));
    if (ranked.some(c => c.rank < 0) || new Set(ranked.map(c => c.rank)).size !== ranked.length)
        throw new Error('Invalid spacing precedence');
    const result = {};
    for (const c of ranked.sort((a, b) => a.rank - b.rank))
        for (const [side, value] of Object.entries(expandDraftSpacing(c.shorthand, c.sides, box)))
            if (!Object.hasOwn(result, side))
                result[side] = { value, provenance: c.level };
    return result;
}
function matches(condition, values) {
    if (condition.always)
        return true;
    if (condition.all)
        return condition.all.every(c => matches(c, values));
    if (condition.any)
        return condition.any.some(c => matches(c, values));
    const present = Object.hasOwn(values, condition.property) && values[condition.property] != null;
    if (Object.hasOwn(condition, 'exists'))
        return present === condition.exists;
    if (!present)
        return false;
    const value = values[condition.property];
    if (condition.oneOf)
        return condition.oneOf.includes(value);
    if (condition.notOneOf)
        return !condition.notOneOf.includes(value);
    return value === condition.equals;
}
function draftFieldIsActive(contract, key, { target, kind, values = {}, contentKinds = [] }) {
    const field = contract.fields.find(f => f.key === key);
    if (!field)
        throw new Error(`Unknown field: ${key}`);
    return field.semantics.status !== 'retired' && field.allowedTypes.includes(kind) && field.semantics.targets.includes(target) &&
        (!field.semantics.contentKinds.length || field.semantics.contentKinds.some(k => contentKinds.includes(k))) && matches(field.semantics.activation, values);
}
exports.AUTHORING_VECTORS = { normalization: [
        { field: 'outputs', present: false, expected: { state: 'missing' } },
        { field: 'outputs', value: ['none'], expected: { state: 'value', value: [] } },
        { field: 'outputs', value: [], error: 'AMBIGUOUS_EMPTY_SELECTION' },
        { field: 'outputs', value: ['none', 'presentation'], error: 'EXCLUSIVE_CHOICE' },
        { field: 'outputs', value: ['document', 'presentation'], expected: { state: 'value', value: ['presentation', 'document'] } },
        { field: 'page_break', value: false, expected: { state: 'value', value: false } },
        { field: 'reveal_step', value: 0, expected: { state: 'value', value: 0 } },
        { field: 'reveal_step', value: -1, error: 'NUMBER_CONSTRAINT' },
        { field: 'transition', value: 'inherit', expected: { state: 'inherit' } },
        { field: 'transition', value: 'none', expected: { state: 'value', value: 'none' } },
        { field: 'tone', value: 'neutral', expected: { state: 'value', value: 'neutral' } },
        { field: 'layout_common', value: 'flow', expected: { state: 'value', value: 'flow' } },
        { field: 'publication_date', value: '2024-02-29', expected: { state: 'value', value: '2024-02-29' } },
        { field: 'publication_date', value: '2025-02-29', error: 'CALENDAR_DATE' },
        { field: 'port', value: 65536, error: 'NUMBER_CONSTRAINT' },
        { field: 'plugins', value: '[]', expected: { state: 'value', value: [] } },
        { field: 'plugins', value: '["revealjs"]', expected: { state: 'value', value: ['revealjs'] } },
        { field: 'design_profile', value: { uuid: '48d6a98c-9256-5d1f-b19c-ba8054d7ed02', tags: ['publication'] }, error: 'NODE_TARGET' }
    ], precedence: [
        { field: 'page_break', candidates: [{ level: 'design-profile', value: true }, { level: 'local-target', value: false }], expected: { state: 'value', value: false, provenance: 'local-target' } },
        { field: 'transition', candidates: [{ level: 'local-target', value: 'inherit' }, { level: 'local-shared', value: 'none' }, { level: 'template', value: 'fade' }], expected: { state: 'value', value: 'none', provenance: 'local-shared' } },
        { field: 'outputs', candidates: [], expected: { state: 'value', value: ['presentation', 'document'], provenance: 'lecturer' } },
        { field: 'outputs', candidates: [{ level: 'local-shared', value: ['none'] }], expected: { state: 'value', value: [], provenance: 'local-shared' } },
        { field: 'reveal_step', candidates: [{ level: 'local-target', value: 0 }, { level: 'lecturer', value: 2 }], expected: { state: 'value', value: 0, provenance: 'local-target' } }
    ], spacing: [{ shorthand: '1pt 2pt 3pt', sides: { left: '0' }, expected: { top: '1pt', right: '2pt', bottom: '3pt', left: '0' } }] };

}, {"./model.js":"src/model.js"}],
"config/ribbon.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SLIDE_ELEMENT_LABELS = exports.VISIBILITY_LABELS = exports.SOURCE_IDENTIFIERS = exports.SOURCE_PUBLICATION = exports.RIBBON_ACTIONS = exports.RIBBON_ROWS = exports.RIBBON_GROUP_ORDER = exports.RIBBON_GROUPS = exports.RIBBON_TABS = void 0;
/** Presentation metadata only. Native schema identities and export semantics stay owned by schema. */
exports.RIBBON_TABS = [['tag', ''], ['slide', 'Slide'], ['layout', 'Layout'], ['appearance', 'Design'], ['table', 'Table'], ['image', 'Image'], ['video', 'Video'], ['code', 'Code'], ['diagram', 'Diagram'], ['behavior', 'Animation'], ['document', 'Document'], ['contents', 'Contents'], ['sources', 'Sources'], ['theme', 'Theme'], ['composition', 'Composition'], ['publication', 'Publication details'], ['identifiers', 'Identifiers'], ['connection', 'Connection'], ['more', 'More']].map(([key, label]) => ({ key, label }));
exports.RIBBON_GROUPS = { Animation: 'behavior', Sequence: 'behavior', Code: 'code', Diagram: 'diagram', Sources: 'sources', Theme: 'theme', 'Design defaults': 'appearance', Composition: 'composition', 'Legacy visibility': 'more', Document: 'document', Contents: 'contents' };
/** Group order inside a task tab; unlisted groups keep their field order after these. */
exports.RIBBON_GROUP_ORDER = { slide: ['Layout', 'Show', 'Align'], layout: ['Layout', 'Align'], appearance: ['View and tone', 'Background and frame', 'Block surface', 'Text', 'Spacing'], image: ['Size', 'Align', 'Effects', 'Caption'], video: ['Size', 'Align', 'Effects', 'Playback', 'Caption'], diagram: ['Size', 'Align', 'Effects', 'Layers', 'Caption'], more: ['Contents', 'Sources', 'Text', 'Page flow', 'Caption', 'Additional settings'],
    tag: ['Outputs', 'Structure', 'Date', 'Title page', 'Tab', 'Page', 'Display', 'Session'], sources: ['Bibliography', 'Citations', 'Scope'] };
/** Row arrangement per tab: each row lists its groups in order; `column` names groups that stand
 * as one column beside the rows. A key `publication:<tab>` applies to Publications and
 * DesignProfiles. Groups that a row does not list follow in rows of their own. */
exports.RIBBON_ROWS = {
    slide: { rows: [['Layout'], ['Show']], column: ['Align'] },
    layout: { rows: [['Layout']], column: ['Align'] },
    appearance: { rows: [['View and tone'], ['Background and frame', 'Block surface'], ['Text', 'Spacing']] },
    more: { rows: [['Contents', 'Sources', 'Text'], ['Page flow'], ['Caption']] },
    'publication:tag': { rows: [['Outputs', 'Structure', 'Date'], ['Title page']] },
    'publication:appearance': { rows: [['Design profile', 'Text', 'Transition'], ['Default content', 'View and tone'], ['Default layout', 'Slides']] }
};
exports.RIBBON_ACTIONS = [];
exports.SOURCE_PUBLICATION = ['source_container', 'source_publisher', 'source_volume', 'source_issue', 'source_pages', 'source_edition'];
exports.SOURCE_IDENTIFIERS = ['source_doi', 'source_isbn', 'source_url', 'source_accessed'];
exports.VISIBILITY_LABELS = { show: 'Always', presentation: 'Presentation only', document: 'Document only', hidden: 'Hidden' };
exports.SLIDE_ELEMENT_LABELS = { hide_title: 'Title', hide_header: 'Chapter header', hide_footer: 'Footer', hide_chrome: 'Decoration' };

}, {}],
"src/additional-fields.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.editorFields = editorFields;
exports.describeCondition = describeCondition;
exports.inactiveHint = inactiveHint;
exports.additionalFields = additionalFields;
/** View-only disclosure. Selecting a field never changes a value or prerequisite. */
const field_ui_js_1 = require("./field-ui.js");
const browser_fields_js_1 = require("./browser-fields.js");
function editorFields(model, revealed = new Set()) {
    const visible = new Set(model.visible.map(p => p.key));
    return model.all.filter(p => !p.deprecated && (visible.has(p.key) || revealed.has(p.key)));
}
function describeCondition(condition, schema) {
    if (!condition)
        return '';
    if (condition.all || condition.any)
        return '(' + (condition.all ?? condition.any).map(c => describeCondition(c, schema)).join(condition.all ? ' and ' : ' or ') + ')';
    const p = schema.properties.find(p => p.key === condition.property), label = p?.label ?? condition.property;
    const display = v => p?.choices?.find(c => c.key === v)?.label ?? String(v);
    if (Object.hasOwn(condition, 'equals'))
        return `${label} = ${display(condition.equals)}`;
    if (Object.hasOwn(condition, 'includes'))
        return `${label} includes ${display(condition.includes)}`;
    if (Object.hasOwn(condition, 'exists'))
        return `${label} ${condition.exists ? 'is set' : 'is unset'}`;
    const symbols = { gt: '>', gte: '>=', lt: '<', lte: '<=' };
    for (const [op, symbol] of Object.entries(symbols))
        if (Object.hasOwn(condition, op))
            return `${label} ${symbol} ${display(condition[op])}`;
    return 'its configured condition matches';
}
function inactiveHint(spec, schema, values) {
    if ((0, field_ui_js_1.fieldIsRelevant)(spec, values))
        return '';
    const browserHint = (0, browser_fields_js_1.browserFieldHint)(spec.key, values);
    if (browserHint)
        return browserHint;
    const requirements = [];
    if (spec.ui?.content)
        requirements.push(`the block contains ${spec.ui.content.join(' or ')}`);
    if (spec.ui?.types)
        requirements.push(`the type is ${spec.ui.types.join(' or ')}`);
    if (spec.ui?.contentContainer)
        requirements.push('this type supports a child layout');
    if (spec.ui?.showWhen)
        requirements.push(describeCondition(spec.ui.showWhen, schema));
    return `Inactive for this selection. Used when ${requirements.join(' and ')}. Revealing this field does not change those settings.`;
}
function additionalFields(model, schema, revealed = new Set()) {
    const shown = new Set(editorFields(model, revealed).map(p => p.key));
    return model.all.filter(p => !p.deprecated && !shown.has(p.key)).map(p => ({ property: p, active: (0, field_ui_js_1.fieldIsRelevant)(p, model.values), hint: inactiveHint(p, schema, model.values) }));
}

}, {"./field-ui.js":"src/field-ui.js","./browser-fields.js":"src/browser-fields.js"}],
"src/date-format.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MONTHS = exports.DATE_FORMATS = void 0;
exports.formatDateExample = formatDateExample;
/** Examples of the Date format choices (add-date-format-setting). The Lecturer app
 * writes the dates (app/authoring/dates.py); these month names must equal its own,
 * which tests/date-format.test.js checks. */
exports.DATE_FORMATS = ['numeric', 'iso', 'long-de', 'long-en', 'month-year-de', 'month-year-en'];
exports.MONTHS = {
    de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const pad = n => String(n).padStart(2, '0');
function formatDateExample(date, format) {
    const day = date.getDate(), month = date.getMonth(), year = date.getFullYear();
    if (format === 'numeric')
        return `${pad(day)}.${pad(month + 1)}.${year}`;
    if (format === 'iso')
        return `${year}-${pad(month + 1)}-${pad(day)}`;
    const name = exports.MONTHS[format.slice(-2)]?.[month];
    if (format === 'long-de')
        return `${day}. ${name} ${year}`;
    if (format === 'long-en')
        return `${day} ${name} ${year}`;
    if (format === 'month-year-de' || format === 'month-year-en')
        return `${name} ${year}`;
    return format;
}

}, {}],
"src/ribbon-linking.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRESENTATION_ONLY_LAYOUTS = exports.LINKED_SETTINGS = void 0;
exports.isLayoutOption = isLayoutOption;
exports.linkMembership = linkMembership;
exports.linkStates = linkStates;
exports.visibleLinkedKeys = visibleLinkedKeys;
exports.linkedRole = linkedRole;
exports.linkedEdit = linkedEdit;
exports.linearInDocument = linearInDocument;
exports.linearControl = linearControl;
exports.captionDraftOpen = captionDraftOpen;
exports.joinPlan = joinPlan;
exports.joinDescription = joinDescription;
/** Linked and split presentation of settings that exist for both outputs and per output.
 * Pure presentation rules: no host access, no graph writes. Callers submit the returned
 * write lists through their existing guarded save path, in the returned order.
 */
const compact_values_js_1 = require("./compact-values.js");
exports.LINKED_SETTINGS = [
    { key: 'layout', label: 'Layout', shared: 'layout_common', presentation: 'slide_layout', document: 'document_layout', options: true },
    { key: 'view', label: 'View', shared: 'view', presentation: 'presentation_view', document: 'document_view' },
    { key: 'tone', label: 'Tone', shared: 'tone', presentation: 'presentation_tone', document: 'document_tone' },
    { key: 'bullets', label: 'Bullets', shared: null, presentation: 'presentation_bullets', document: 'document_bullets' },
    { key: 'caption', label: 'Caption', shared: 'figure_caption', presentation: 'presentation_figure_caption', document: 'document_figure_caption' }
];
const MODES = new Set(['slide_layout', 'layout_common', 'document_layout']);
const ROLE_KEYS = ['shared', 'presentation', 'document'];
/** halign, valign and the Stack position are presentation alignment, not linked layout options. */
function isLayoutOption(property) {
    const path = property.export?.path ?? '';
    return path.startsWith('layout.') && !MODES.has(property.key) && !['layout.halign', 'layout.valign', 'layout.position'].includes(path);
}
/** Which linked setting a field belongs to and its role in it, or null. */
function linkMembership(property) {
    for (const setting of exports.LINKED_SETTINGS) {
        for (const role of ROLE_KEYS)
            if (setting[role] === property.key)
                return { setting, role, option: false };
        if (setting.options && isLayoutOption(property)) {
            const role = property.export?.target ?? 'shared';
            return { setting, role, option: true };
        }
    }
    return null;
}
const stored = (values, key) => key != null && (0, compact_values_js_1.hasStoredValue)(values?.[key]);
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
function members(setting, all) {
    const byRole = { shared: [], presentation: [], document: [] };
    for (const property of all) {
        const m = linkMembership(property);
        if (m?.setting === setting)
            byRole[m.role].push(property);
    }
    return byRole;
}
/** Layouts the document renders as natural flow with a diagnostic when they are shared
 * (export probe of 2026-12-06). A linked Layout writes them for the presentation only, and
 * the document stays linear (author decision of 2026-12-07): the setting remains linked. */
exports.PRESENTATION_ONLY_LAYOUTS = new Set(['rows', 'split-y', 'centered-stack']);
/** Link state of every available linked setting, keyed by setting key. Display only. */
function linkStates(all, storedValues = {}, { split = new Set(), revealed = new Set() } = {}) {
    const states = new Map();
    for (const setting of exports.LINKED_SETTINGS) {
        const byRole = members(setting, all), present = k => all.some(p => p.key === k);
        if (!present(setting.presentation) || !present(setting.document) || setting.shared && !present(setting.shared))
            continue;
        // A presentation-only layout without a shared value is the linked value, not a difference.
        const presentationOnly = setting.key === 'layout' && !stored(storedValues, setting.shared) && exports.PRESENTATION_ONLY_LAYOUTS.has(storedValues[setting.presentation]) ? storedValues[setting.presentation] : null;
        const presentationLocal = byRole.presentation.some(p => stored(storedValues, p.key) && !(presentationOnly && p.key === setting.presentation));
        const linear = setting.key === 'layout' && storedValues[setting.document] === 'flow';
        const documentLocal = byRole.document.some(p => stored(storedValues, p.key) && !(p.key === setting.document && linear));
        let differs;
        if (setting.shared)
            differs = presentationLocal || documentLocal;
        else
            differs = !same(storedValues[setting.presentation], storedValues[setting.document]);
        const requested = split.has(setting.key) || [...byRole.presentation, ...byRole.document].some(p => revealed.has(p.key));
        const state = differs || requested ? 'split' : 'linked';
        const joinValue = stored(storedValues, setting.presentation) ? storedValues[setting.presentation] : setting.shared ? storedValues[setting.shared] ?? null : null;
        states.set(setting.key, { setting, state, differs, linear, presentationOnly, joinValue, members: byRole });
    }
    return states;
}
/** Fields shown for a setting in its current state. Hidden members stay stored and searchable. */
function visibleLinkedKeys(link) {
    const { setting, state, members: m } = link;
    if (state === 'split')
        return new Set([...m.presentation, ...m.document].map(p => p.key));
    const keys = new Set(setting.shared ? m.shared.map(p => p.key) : [setting.presentation]);
    if (setting.key === 'layout')
        keys.add(setting.document);
    return keys;
}
/** Role a visible field plays in the rendered control: linked, linear, presentation or document. */
function linkedRole(link, property) {
    const m = linkMembership(property);
    if (!m || m.setting !== link.setting)
        return null;
    if (link.state === 'split')
        return m.role;
    if (link.setting.key === 'layout' && property.key === link.setting.document)
        return 'linear';
    return 'linked';
}
/** Writes for one edit of a linked control. A null value removes the local values. */
function linkedEdit(setting, value, storedValues = {}) {
    if (setting.key === 'layout') {
        if (exports.PRESENTATION_ONLY_LAYOUTS.has(value))
            return [{ key: setting.presentation, input: value }, ...stored(storedValues, setting.shared) ? [{ key: setting.shared, input: null }] : []];
        const presentationOnly = exports.PRESENTATION_ONLY_LAYOUTS.has(storedValues[setting.presentation]);
        const writes = value != null || stored(storedValues, setting.shared) || !presentationOnly ? [{ key: setting.shared, input: value }] : [];
        return presentationOnly ? [...writes, { key: setting.presentation, input: null }] : writes;
    }
    if (setting.shared)
        return [{ key: setting.shared, input: value }];
    return [{ key: setting.presentation, input: value }, { key: setting.document, input: value }];
}
/** Linear in document stores the existing document layout value Flow. */
function linearInDocument(on) { return [{ key: 'document_layout', input: on ? 'flow' : null }]; }
/** The Linear in document toggle as rendered. It is fixed on while the linked Layout holds a
 * presentation-only layout, because the document cannot render that layout otherwise. */
function linearControl(link, documentValue) {
    const activate = () => null;
    if (link?.presentationOnly)
        return { form: 'toggle', icon: 'document-lines', on: true, local: false, explicit: [], activate, locked: 'Always linear in the document for this layout' };
    return { form: 'toggle', icon: 'document-lines', on: documentValue === 'flow', local: documentValue != null, explicit: [], activate };
}
function captionDraftOpen(link, drafts) {
    const { key, shared, presentation, document } = link.setting;
    return key === 'caption' && [shared, presentation, document].some(field => drafts.has(field));
}
/** Join applies the presentation's value to both outputs: writes first, then clears. */
function joinPlan(link, storedValues = {}) {
    const { setting, members: m } = link, writes = [], clears = [];
    const has = key => stored(storedValues, key);
    if (!setting.shared) {
        const value = has(setting.presentation) ? storedValues[setting.presentation] : null;
        if (!same(value, storedValues[setting.document]))
            writes.push({ key: setting.document, input: value });
        return writes;
    }
    // A presentation-only layout stays the presentation's value; the joined setting is linked.
    const keep = setting.key === 'layout' && exports.PRESENTATION_ONLY_LAYOUTS.has(storedValues[setting.presentation]) ? setting.presentation : null;
    if (has(setting.presentation)) {
        if (!keep)
            writes.push({ key: setting.shared, input: storedValues[setting.presentation] });
        for (const option of m.presentation.filter(p => p.key !== setting.presentation && has(p.key))) {
            const target = m.shared.find(s => s.export?.path === option.export?.path);
            if (target)
                writes.push({ key: target.key, input: storedValues[option.key] });
        }
    }
    if (keep && has(setting.shared))
        clears.push({ key: setting.shared, input: null });
    for (const property of [...m.presentation, ...m.document]) {
        if (!has(property.key) || property.key === keep)
            continue;
        if (setting.key === 'layout' && property.key === setting.document && storedValues[property.key] === 'flow')
            continue;
        clears.push({ key: property.key, input: null });
    }
    return [...writes, ...clears];
}
/** The value Join will apply, described for its label and accessible name. */
function joinDescription(link, label = v => String(v)) {
    const value = link.joinValue;
    if (link.setting.key === 'caption' && !value)
        return 'Join: remove the caption from both outputs';
    if (value == null || value === '')
        return link.setting.shared ? 'Join: use the shared value for both outputs' : 'Join: use the presentation default for both outputs';
    return `Join: use ${label(value)} for both outputs`;
}

}, {"./compact-values.js":"src/compact-values.js"}],
"src/ribbon-view.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RIBBON_CONTROL_STYLE = exports.RIBBON_STYLE = void 0;
exports.suggestSiteIcon = suggestSiteIcon;
exports.disposeRibbonDetails = disposeRibbonDetails;
exports.ribbonNavigation = ribbonNavigation;
exports.updateTabIndicator = updateTabIndicator;
exports.markFieldValue = markFieldValue;
exports.ribbonGroup = ribbonGroup;
exports.ribbonFieldContainer = ribbonFieldContainer;
exports.updateDetailIndicators = updateDetailIndicators;
exports.openExplicitMenu = openExplicitMenu;
exports.ribbonChoiceControl = ribbonChoiceControl;
exports.placeValueWord = placeValueWord;
exports.ribbonAlignGrid = ribbonAlignGrid;
exports.retiredValuesNotice = retiredValuesNotice;
exports.outputMark = outputMark;
exports.linkTool = linkTool;
exports.decorateRibbonGroup = decorateRibbonGroup;
exports.markFieldScope = markFieldScope;
exports.arrangeRibbonGroups = arrangeRibbonGroups;
const tone_icons_js_1 = require("../config/tone-icons.js");
const glyphs_js_1 = require("../config/glyphs.js");
let serial = 0;
function suggestSiteIcon(input) {
    const list = input.ownerDocument.createElement('datalist');
    list.id = 'll-icon-suggestions-' + (++serial);
    const option = input.ownerDocument.createElement('option');
    option.value = 'favicon';
    option.label = 'Site favicon';
    list.append(option);
    input.after(list);
    input.placeholder = 'e.g. ∿ or favicon';
    input.setAttribute('list', list.id);
}
const detailManagers = new WeakMap();
function detailManager(doc) {
    let manager = detailManagers.get(doc);
    if (manager)
        return manager;
    manager = { active: null, close() { if (this.active) {
            const { detail, state } = this.active;
            this.active = null;
            state.detail = null;
            const body = detail.lastElementChild;
            if (body?.matches(':popover-open'))
                body.hidePopover();
            detail.open = false;
        } }, activate(detail, state, place) { if (this.active?.detail !== detail)
            this.close(); this.active = { detail, state, place }; state.detail = detail.dataset.llDetail; } };
    manager.outside = e => { if (manager.active && !manager.active.detail.contains(e.target))
        manager.close(); };
    manager.resize = () => manager.close();
    manager.scroll = () => { if (manager.active?.detail.isConnected)
        manager.active.place(); };
    manager.keydown = e => { if (e.key === 'Escape' && manager.active) {
        const summary = manager.active.detail.firstElementChild;
        e.preventDefault();
        e.stopPropagation();
        manager.close();
        if (summary.isConnected)
            summary.focus();
    } };
    doc.addEventListener('keydown', manager.keydown, true);
    doc.addEventListener('pointerdown', manager.outside, true);
    doc.addEventListener('scroll', manager.scroll, true);
    doc.defaultView.addEventListener('resize', manager.resize);
    detailManagers.set(doc, manager);
    return manager;
}
function disposeRibbonDetails(doc) { const manager = detailManagers.get(doc); if (!manager)
    return; manager.close(); doc.removeEventListener('keydown', manager.keydown, true); doc.removeEventListener('pointerdown', manager.outside, true); doc.removeEventListener('scroll', manager.scroll, true); doc.defaultView.removeEventListener('resize', manager.resize); detailManagers.delete(doc); }
exports.RIBBON_STYLE = `
.ll-ribbon{display:flex;flex-wrap:nowrap;overflow:hidden;gap:0 2px;align-items:center;max-width:100%;margin:4px 0 8px;border-bottom:1px solid var(--ll-c-border,var(--ls-border-color,GrayText))}
.ll-ribbon button{font:inherit;color:var(--ll-c-muted,inherit);background:transparent;border:0;border-bottom:2px solid transparent;border-radius:0;padding:5px 9px;margin:0;white-space:normal;overflow-wrap:anywhere;box-shadow:none}
.ll-ribbon button:hover{background:var(--ll-c-hover,var(--ls-menu-hover-color,ButtonFace));color:var(--ll-c-text,inherit)}
.ll-ribbon button[aria-selected=true]{border-bottom-color:var(--ll-c-focus,Highlight);color:var(--ll-c-text,inherit);font-weight:600;background:transparent}
.ll-ribbon button[data-ll-value-state=set]::after,.ll-ribbon button[data-ll-value-state=draft]::after{content:'';display:inline-block;width:5px;height:5px;margin-inline-start:5px;vertical-align:middle;border-radius:50%;background:var(--ll-c-focus,var(--ll-panel-accent,Highlight))}
.ll-ribbon button[data-ll-value-state=draft]::after{background:transparent;outline:1px solid var(--ll-c-focus,var(--ll-panel-accent,Highlight));outline-offset:1px}
.ll-control-field[data-ll-value-state=set] input,.ll-control-field[data-ll-value-state=set] select,.ll-control-field[data-ll-value-state=set] textarea,
.field-row[data-ll-value-state=set]>input,.field-row[data-ll-value-state=set]>select,.field-row[data-ll-value-state=set]>textarea{border-color:color-mix(in srgb,var(--ll-c-focus,Highlight) 35%,var(--ll-c-border,GrayText));background:color-mix(in srgb,var(--ll-c-focus,Highlight) 5%,var(--ll-c-bg,Canvas))}
.ll-control-field[data-ll-value-state=draft] input,.ll-control-field[data-ll-value-state=draft] select,.ll-control-field[data-ll-value-state=draft] textarea,
.field-row[data-ll-value-state=draft]>input,.field-row[data-ll-value-state=draft]>select,.field-row[data-ll-value-state=draft]>textarea{border-style:dashed}
.ll-value-state-description{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(forced-colors:active){.ll-ribbon button[data-ll-value-state=set]::after{background:CanvasText}.ll-ribbon button[data-ll-value-state=draft]::after{outline-color:CanvasText}.ll-control-field[data-ll-value-state=set],.field-row[data-ll-value-state=set]{border-inline-start:2px solid CanvasText}}
.ll-ribbon-actions button{font:inherit;color:inherit;background:transparent;border:1px solid var(--ll-c-border,var(--ls-border-color,GrayText));border-radius:4px;padding:4px 7px;white-space:normal;overflow-wrap:anywhere}
.ll-ribbon button:focus-visible,.ll-ribbon-actions button:focus-visible{outline:2px solid var(--ll-c-focus,Highlight);outline-offset:-2px}
.ll-ribbon button[data-ll-pointer-focus]:focus-visible{outline:none}
.ll-ribbon button{flex:none;white-space:nowrap;overflow-wrap:normal}.ll-ribbon button[hidden]{display:none}.ll-ribbon .ll-tab-overflow{margin-inline-start:auto;font-weight:600;letter-spacing:.1em}
.ll-ribbon-actions{display:flex;flex-wrap:wrap;gap:5px;flex-basis:100%;margin-bottom:5px}
.ll-ribbon-actions:empty{display:none}
.ll-ribbon-panel{min-width:0;max-width:100%}
.ll-ribbon-panel[hidden]{display:none!important}
@media(pointer:coarse){.ll-ribbon button,.ll-ribbon-actions button{min-height:44px}}
.ll-ribbon-panel,.ll-control-grid,.ll-outline-controls .ll-control-grid.ll-ribbon-panel{align-items:flex-end;gap:10px 30px}
/* A group title stands in front of its controls on the same line; groups are separated by space, not rules. */
.ll-task-group{display:flex;flex-wrap:wrap;width:max-content;flex:0 0 auto;flex-direction:row;align-items:flex-end;gap:8px;min-width:0;max-width:100%;margin:0;padding:0;border:0;border-radius:0}
/* Group title leads; field labels stay muted beneath it. Controls of one row share a bottom edge. */
.ll-task-group>legend,.ll-outline-controls .ll-control-group.ll-task-group>legend{float:inline-start;display:flex;align-items:center;gap:4px;flex:none;white-space:nowrap;padding:0;margin:0;font:inherit;font-weight:600;line-height:1.3;min-height:26px;text-transform:none;color:var(--ll-c-text,var(--ll-panel-text,CanvasText))}
.ll-task-group>legend>.ll-output-mark{margin-inline:0;font-weight:400}
.ll-task-group[data-ll-folded]:not(:has(.ll-group-fields>:nth-child(2)))>legend{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ll-group-fields{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 10px;min-width:0;max-width:100%}
.ll-task-group>.ll-group-note{flex-basis:100%;font-size:max(.92em,12px);line-height:1.35;color:var(--ll-c-muted,var(--ll-panel-muted,GrayText))}
.ll-group-fields:has([data-ll-form=swatches]){align-items:flex-start}
.ll-task-group:has([data-ll-form=swatches])>legend{align-self:center}
.ll-task-group .ll-field-label,.ll-task-group .field-row>label{font-size:max(.92em,12px);line-height:1.3;color:var(--ll-c-muted,var(--ll-panel-muted,GrayText))}
.ll-task-group .ll-field-label>.ll-property-glyph,.ll-task-group .field-row>label>.ll-property-glyph{display:none}
.ll-task-group [data-ll-repeats-group]>span:not(.ll-choice-value):not(.ll-output-mark){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ll-task-group [data-ll-repeats-group]:not(:has(.ll-choice-value,.ll-output-mark)){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ll-task-group [data-ll-repeats-group] .ll-choice-value.ll-label-value{margin:0}.ll-task-group [data-ll-repeats-group] .ll-choice-value.ll-label-value::before{content:none}
.ll-task-group [data-ll-size=code] input:not([type=checkbox]),.ll-task-group .field-row[data-ll-size=code]>input{width:7ch;min-width:0}
.ll-task-group [data-ll-size=short] input:not([type=checkbox]),.ll-task-group .field-row[data-ll-size=short]>input{width:12ch;min-width:0}
.ll-task-group [data-ll-size=name] input:not([type=checkbox]),.ll-task-group .field-row[data-ll-size=name]>input{width:24ch;min-width:0;max-width:100%}
/* A line of prose grows with the free width of its row up to its useful length. */
.ll-task-group:has([data-ll-size=prose]),.ll-outline-controls .ll-control-group.ll-task-group:has([data-ll-size=prose]){flex:1 1 auto;width:auto}
.ll-task-group:has([data-ll-size=prose]) .ll-group-fields{flex:1 1 auto}
.ll-task-group [data-ll-size=prose],.ll-task-group .ll-control-field[data-ll-size=prose],.ll-outline-controls .ll-task-group .ll-control-field[data-ll-size=prose],.ll-task-group .field-row[data-ll-size=prose]{flex:1 1 auto;min-width:16ch;max-width:62ch}
.ll-task-group [data-ll-size=prose] input:not([type=checkbox]),.ll-task-group .field-row[data-ll-size=prose]>input{width:100%;min-width:16ch;max-width:60ch;box-sizing:border-box}
.ll-outline-controls .ll-control-group.ll-task-group{display:flex;flex-wrap:wrap;align-items:flex-end;padding:0;border:0;border-radius:0;gap:8px}
.ll-task-group .ll-control-field{min-width:0;flex:0 0 auto}
.ll-outline-controls .ll-task-group .ll-control-field{min-width:0}
.ll-outline-controls .ll-task-group .ll-control-field input[type=number],.ll-task-group .field-row>input[type=number]{width:9ch;min-width:0}
.ll-task-group .ll-field-label{white-space:normal;overflow-wrap:anywhere}
.ll-ribbon-detail{align-self:flex-end;min-width:0}
.ll-ribbon-detail>summary{cursor:pointer;white-space:nowrap;list-style:none;padding:3px 6px;min-height:24px;border-radius:3px;color:var(--ll-c-text,var(--ll-panel-text,CanvasText));background:var(--ll-c-hover,var(--ll-panel-hover,ButtonFace));font:inherit}
.ll-ribbon-detail>summary::after{content:'';display:inline-block;width:.42em;height:.42em;margin-inline-start:.55em;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-.18em) rotate(45deg)}
.ll-ribbon-detail>summary::-webkit-details-marker{display:none}
.ll-detail-body{position:fixed;inset:auto;margin:0;z-index:2147482900;display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;width:max-content;min-width:min(300px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:65vh;overflow:auto;padding:14px;background:var(--ll-c-popover,var(--ll-panel-surface,Canvas));color:var(--ll-c-text,var(--ll-panel-text,CanvasText));border:1px solid var(--ll-c-border,var(--ll-panel-border,GrayText));border-radius:5px;box-shadow:0 5px 18px #0002}
.ll-detail-body[popover]:not(:popover-open){display:none}
.ll-detail-body textarea{width:30ch;min-height:7em;max-width:100%;font:inherit}
.ll-detail-body .ll-control-field{max-width:100%}
.ll-task-group .field-row{padding:0;border:0;display:flex;flex-direction:column;gap:4px;flex:0 0 auto;min-width:0;max-width:100%}
.ll-task-group .field-row>label{margin:0;font-size:max(.9em,12px);font-weight:400;white-space:nowrap}
.ll-task-group .field-row>input,.ll-task-group .field-row>select{width:auto;max-width:22ch;padding:3px 5px;min-height:26px}
.ll-task-group .field-row .actions{gap:4px;margin:0}.ll-task-group .field-row .actions button{padding:2px 5px;font-size:max(.85em,12px);min-height:24px}
.ll-task-group .field-row textarea{min-height:6em;max-width:100%}
.ll-inspector-ribbon{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:stretch}
.ll-header-tools{display:flex;gap:5px;margin-inline-start:auto}.ll-header-tools button{padding:3px 6px}.ll-ribbon-header{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:8px 0}
.ll-ribbon-header .field-row{padding:0;border:0;display:flex;align-items:center;gap:5px;flex-wrap:wrap}.ll-ribbon-header .field-row>select{width:auto;padding:3px 6px}.ll-ribbon-header .field-row .actions{display:flex;gap:4px;margin:0}.ll-ribbon-header .field-row .actions button{padding:3px 6px}.ll-ribbon-header .field-row>label{margin:0;font-size:max(.85em,12px)}
.ll-ribbon-header .type-selector{padding:0;border:0;background:transparent;display:flex;gap:5px;align-items:center}
.ll-ribbon-header .type-selector p.muted{display:none}.ll-ribbon-header .type-selector .note{flex-basis:100%;margin:0}.ll-ribbon-header .type-selector label{margin:0}
.ll-ribbon-header .type-selector button{margin:0;padding:3px 6px}.ll-ribbon-header .type-selector select{width:auto;padding:3px 6px}
.ll-type-label[data-ll-heading]::before{content:none!important}.ll-topline>.ll-control-field .ll-field-label{display:none}
.ll-topline>.ll-control-field{flex-direction:row;align-items:center;gap:6px}
/* Visibility is its own unit in the header: a rule separates it from the type, and its name and current value are words. */
.ll-topline>[data-ll-field=visibility]{margin-inline-start:4px;padding-inline-start:12px;border-inline-start:1px solid var(--ll-c-border,GrayText)}
.ll-topline>[data-ll-field=visibility] .ll-field-label{display:flex;align-items:center;gap:4px;color:var(--ll-c-muted,GrayText)}.ll-topline>[data-ll-field=visibility] .ll-property-glyph{width:14px;height:14px;min-width:14px}
.ll-topline .ll-choice{flex-wrap:nowrap}
/* Compact header: 24 px controls with 14 px pictograms, never below the 24 x 24 px target. */
.ll-topline .ll-choice button,.ll-ribbon-header .ll-choice button{min-height:24px;height:24px;min-width:24px;padding:0 6px}.ll-topline .ll-choice button svg,.ll-ribbon-header .ll-choice button svg{width:14px;height:14px}.ll-topline .ll-choice>.ll-choice-value{flex-basis:auto;contain:none;overflow:visible;margin:0 0 0 8px;font-size:max(.95em,12px)}
.ll-slide-reference{flex:none;font-size:max(.75em,12px);font-weight:600;line-height:1.4;padding:0 5px;border-radius:999px;border:1px solid currentColor;opacity:.7;font-variant-numeric:tabular-nums}
.ll-visibility-reset{font:inherit;font-size:max(.85em,12px);background:transparent;color:inherit;border:0;text-decoration:underline;cursor:pointer}
.ll-publication-restriction{font-size:max(.9em,12px);max-width:100%;margin:5px 0}
.ll-task-group .ll-ribbon-detail[data-ll-value-state=draft]>summary{border:1px dashed currentColor}
.ll-task-group .ll-ribbon-detail[data-ll-value-state=set]>summary{box-shadow:inset 0 -2px var(--ll-c-focus,var(--ll-panel-accent,Highlight))}
@media(max-width:540px){.ll-group-fields{flex-wrap:wrap}.ll-task-group .ll-field-label,.ll-task-group .field-row>label{white-space:normal}.ll-task-group{flex-shrink:1}}
/* Rows defined per tab; a column (such as Align) stands beside the rows and moves below them as a whole when it does not fit. */
.ll-ribbon-arranged{display:flex;flex-wrap:wrap;align-items:flex-start;gap:10px 30px;flex-basis:100%;min-width:0;max-width:100%}
.ll-ribbon-rows{display:flex;flex-direction:column;gap:10px;flex:1 1 auto;min-width:0;max-width:100%}
.ll-ribbon-row{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 30px;min-width:0;max-width:100%}
.ll-ribbon-arranged:has(>.ll-ribbon-column)>.ll-ribbon-rows{flex:0 1 auto}
.ll-ribbon-column{display:flex;flex-direction:column;gap:10px;flex:none;max-width:100%}
.ll-ribbon-column>.ll-task-group,.ll-outline-controls .ll-ribbon-column>.ll-control-group.ll-task-group{align-items:flex-start}
`;
/** Whether the last tab activation came from a pointer: the re-rendered tab then keeps
 * focus without a ring, which appears again after the next key press. */
let pointerSelect = false;
/** Navigation owns no graph access. Selection is an entirely local operation. */
function ribbonNavigation(doc, model, panel, onSelect) {
    const nav = doc.createElement('div');
    nav.className = 'll-ribbon';
    nav.setAttribute('role', 'tablist');
    nav.setAttribute('aria-label', 'Lecturer settings');
    const style = doc.createElement('style');
    style.textContent = exports.RIBBON_STYLE + exports.RIBBON_CONTROL_STYLE;
    nav.append(style);
    const id = 'll-ribbon-' + ++serial;
    panel.id = id + '-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.classList.add('ll-ribbon-panel');
    for (const tab of model.tabs) {
        const button = doc.createElement('button');
        button.type = 'button';
        button.textContent = tab.label;
        button.dataset.llTab = tab.key;
        button.id = id + '-' + tab.key;
        updateTabIndicator(button, tab);
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-controls', panel.id);
        button.setAttribute('aria-selected', String(tab.key === model.active));
        button.tabIndex = tab.key === model.active ? 0 : -1;
        if (tab.key === model.active) {
            panel.setAttribute('aria-labelledby', button.id);
            if (pointerSelect)
                button.dataset.llPointerFocus = 'true';
        }
        button.addEventListener('click', e => { pointerSelect = e.detail > 0; onSelect(tab.key); });
        nav.append(button);
    }
    // Tabs that do not fit stay reachable through one overflow control at the end of the bar.
    const overflow = doc.createElement('button');
    overflow.type = 'button';
    overflow.className = 'll-tab-overflow';
    overflow.textContent = '…';
    overflow.hidden = true;
    overflow.setAttribute('aria-label', 'More tabs');
    overflow.setAttribute('aria-haspopup', 'menu');
    overflow.title = 'More tabs';
    overflow.addEventListener('click', () => {
        const hidden = [...nav.querySelectorAll('button[role=tab][hidden]')];
        openExplicitMenu(doc, overflow, hidden.map(b => ({ input: b.dataset.llTab, label: b.textContent })), key => { pointerSelect = false; onSelect(key); });
    });
    nav.append(overflow);
    const fit = () => {
        const tabs = [...nav.querySelectorAll('button[role=tab]')];
        for (const b of tabs)
            b.hidden = false;
        overflow.hidden = true;
        if (!nav.isConnected || nav.scrollWidth <= nav.clientWidth + 1)
            return;
        overflow.hidden = false;
        for (const b of [...tabs].reverse()) {
            if (nav.scrollWidth <= nav.clientWidth + 1)
                break;
            if (b.getAttribute('aria-selected') !== 'true')
                b.hidden = true;
        }
    };
    nav._llFit = fit;
    if (typeof ResizeObserver === 'function') {
        const observer = new ResizeObserver(() => fit());
        observer.observe(nav);
    }
    nav.addEventListener('keydown', e => {
        pointerSelect = false;
        for (const b of nav.querySelectorAll('[data-ll-pointer-focus]'))
            delete b.dataset.llPointerFocus;
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key))
            return;
        const buttons = [...nav.querySelectorAll('button[role=tab]:not([hidden])')], index = buttons.indexOf(doc.activeElement);
        if (index < 0)
            return;
        e.preventDefault();
        e.stopPropagation();
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (index + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next].click();
    });
    return nav;
}
function updateTabIndicator(button, tab) {
    const state = tab.draftCount ? 'draft' : tab.setCount ? 'set' : 'unset';
    button.dataset.llValueState = state;
    const description = [tab.setCount ? `${tab.setCount} locally set field${tab.setCount === 1 ? '' : 's'}` : '', tab.draftCount ? `${tab.draftCount} unsaved change${tab.draftCount === 1 ? '' : 's'}` : ''].filter(Boolean).join('; ');
    if (description) {
        button.setAttribute('aria-description', description);
        button.title = description;
    }
    else {
        button.removeAttribute('aria-description');
        button.removeAttribute('title');
    }
}
function markFieldValue(field, state) {
    field.dataset.llValueState = state;
    let description = field.querySelector('.ll-value-state-description');
    if (!description) {
        description = field.ownerDocument.createElement('span');
        description.className = 'll-value-state-description';
        description.id = 'll-value-state-' + ++serial;
        field.append(description);
    }
    description.textContent = state === 'set' ? 'Locally set value' : state === 'draft' ? 'Unsaved change' : '';
    for (const control of field.querySelectorAll('input,select,textarea,.ll-choice button')) {
        const ids = new Set((control.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean));
        ids.add(description.id);
        control.setAttribute('aria-describedby', [...ids].join(' '));
    }
}
/** Group construction is shared by both driving adapters; no host capabilities. */
function ribbonGroup(doc, info) {
    const group = doc.createElement('fieldset');
    group.className = 'll-control-group ll-task-group';
    group.dataset.llGroup = info.key;
    group.dataset.ribbonTab = info.tab;
    const legend = doc.createElement('legend');
    legend.textContent = info.label;
    const fields = doc.createElement('div');
    fields.className = 'll-group-fields';
    group.append(legend, fields);
    if (info.note) {
        const note = doc.createElement('small');
        note.className = 'll-group-note';
        note.textContent = info.note;
        group.append(note);
    }
    return group;
}
function ribbonFieldContainer(doc, group, info, state) {
    let fields = group.querySelector('.ll-group-fields');
    if (info.row) {
        let row = [...fields.children].find(n => n.dataset.llRow === info.row);
        if (!row) {
            row = doc.createElement('div');
            row.className = 'll-group-row';
            row.dataset.llRow = info.row;
            if (info.target !== 'shared' || info.row)
                row.append(outputMark(doc, info.row));
            const rows = [...fields.querySelectorAll(':scope>.ll-group-row')];
            if (info.row === 'presentation' && rows.length)
                fields.insertBefore(row, rows[0]);
            else
                fields.append(row);
        }
        fields = row;
    }
    if (!info.detail)
        return fields;
    // A detail named like its group stands for the group; the title is then shown once, on the detail.
    if (info.detail === info.label)
        group.dataset.llFolded = 'true';
    const id = info.key + ':' + info.detail;
    let detail = [...fields.children].find(n => n.dataset.llDetail === id);
    if (!detail) {
        detail = doc.createElement('details');
        detail.className = 'll-ribbon-detail';
        detail.dataset.llDetail = id;
        detail.open = state.detail === id;
        const summary = doc.createElement('summary');
        summary.textContent = info.detail;
        summary.dataset.llDetailLabel = info.detail;
        const body = doc.createElement('div');
        body.className = 'll-detail-body';
        if (typeof body.showPopover === 'function')
            body.setAttribute('popover', 'manual');
        body.setAttribute('role', 'group');
        body.setAttribute('aria-label', info.detail === info.label ? info.label : info.label + ' · ' + info.detail);
        detail.append(summary, body);
        fields.append(detail);
        const place = () => { const r = summary.getBoundingClientRect(), view = doc.defaultView, w = view.innerWidth, h = view.innerHeight; body.style.left = Math.max(12, Math.min(r.left, w - body.offsetWidth - 12)) + 'px'; body.style.top = Math.max(12, Math.min(r.bottom + 5, h - body.offsetHeight - 12)) + 'px'; };
        const open = () => {
            if (!detail.isConnected || !detail.open)
                return;
            detailManager(doc).activate(detail, state, place);
            // The top layer escapes Logseq's transformed/clipped block ancestors while
            // retaining DOM ownership for field search, draft state and host guards.
            if (body.hasAttribute('popover') && !body.matches(':popover-open'))
                body.showPopover();
            place();
        };
        detail._lpOpen = open;
        detail.addEventListener('toggle', () => { if (!detail.isConnected)
            return; const manager = detailManager(doc); if (detail.open)
            open();
        else if (manager.active?.detail === detail)
            manager.close(); });
        detail.addEventListener('keydown', e => { if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            detailManager(doc).close();
            detail.open = false;
            state.detail = null;
            summary.focus();
        } });
        if (detail.open)
            doc.defaultView.requestAnimationFrame(open);
    }
    return detail.lastElementChild;
}
function updateDetailIndicators(root, errorField) {
    for (const detail of root.querySelectorAll('.ll-ribbon-detail[open]'))
        detail._lpOpen?.();
    for (const detail of root.querySelectorAll('.ll-ribbon-detail')) {
        const fields = [...detail.querySelectorAll('[data-ll-field]')], set = fields.filter(f => f.dataset.llValueState === 'set').length, draft = fields.filter(f => f.dataset.llValueState === 'draft').length;
        const invalid = fields.some(f => f.dataset.llInvalid === 'true' || f.dataset.llField === errorField);
        detail.dataset.llValueState = invalid ? 'error' : draft ? 'draft' : set ? 'set' : 'unset';
        const summary = detail.firstElementChild;
        summary.textContent = summary.dataset.llDetailLabel + (invalid ? ' · Review error' : draft ? ' · ' + draft + ' unsaved' : set ? ' · ' + set + ' set' : '');
        summary.setAttribute('aria-description', draft ? draft + ' unsaved fields' : set ? set + ' locally set fields' : 'No local overrides');
    }
}
/* streamline-content-ribbons: shared control forms. Both editors pass a commit callback
 * that submits through their own guarded save or draft path; these views own no I/O. */
exports.RIBBON_CONTROL_STYLE = `
.ll-choice{display:inline-flex;flex-wrap:wrap;align-items:center;gap:3px;max-width:100%}
.ll-choice button{font:inherit;font-size:max(.9em,12px);line-height:1.2;min-height:26px;min-width:26px;padding:2px 7px;margin:0;border:1px solid var(--ll-c-border,GrayText);border-radius:4px;background:transparent;color:var(--ll-c-muted,inherit);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;box-shadow:none}
.ll-choice button:hover{color:var(--ll-c-text,inherit);background:var(--ll-c-hover,ButtonFace)}
.ll-choice button:focus-visible{outline:2px solid var(--ll-c-focus,Highlight);outline-offset:1px}
.ll-choice[role=radiogroup]{gap:0}
.ll-choice[role=radiogroup]>button{border-radius:0;margin-inline-start:-1px}
.ll-choice[role=radiogroup]>button:first-of-type{border-start-start-radius:4px;border-end-start-radius:4px;margin-inline-start:0}
.ll-choice[role=radiogroup]>button:last-of-type{border-start-end-radius:4px;border-end-end-radius:4px}
.ll-choice button[data-ll-state^=fallback-on],.ll-choice [role=radio][data-ll-state=fallback]{background:var(--ll-c-hover,ButtonFace);color:var(--ll-c-text,inherit);border-style:dashed}
.ll-choice button[data-ll-state^=fallback-off],.ll-choice button[data-ll-state=fallback-mixed]{border-style:dotted}
.ll-choice button[data-ll-state=local-on],.ll-choice [role=radio][data-ll-state=local]{position:relative;z-index:1;border:2px solid var(--ll-c-focus,Highlight);background:color-mix(in srgb,var(--ll-c-focus,Highlight) 14%,transparent);color:var(--ll-c-text,inherit);font-weight:600}
.ll-choice button[data-ll-state=local-off],.ll-choice button[data-ll-state=local-unknown]{border:2px solid var(--ll-c-focus,Highlight);color:var(--ll-c-text,inherit)}
.ll-choice button[data-ll-state=local-off]>span:not(.ll-visually-hidden){text-decoration:line-through}
.ll-choice button[data-ll-state$=-off] svg{opacity:.5}
.ll-choice button[data-ll-state$=-off]:has(svg)::after{content:'';position:absolute;width:18px;border-top:1.5px solid currentColor;transform:rotate(-45deg);pointer-events:none}
.ll-choice button{position:relative}
.ll-choice[data-ll-form=swatches][role=radiogroup]{display:inline-grid;grid-template-columns:repeat(7,28px);gap:2px;overflow-x:auto;padding:3px;box-sizing:border-box;vertical-align:middle}
.ll-choice[data-ll-form=swatches][role=radiogroup]>button{border-radius:5px;margin:0;height:28px;border-color:transparent}
.ll-choice[data-ll-form=swatches] svg{width:19px;height:19px;stroke-width:2;color:color-mix(in srgb,var(--tone-color) 85%,var(--ll-c-text,CanvasText))}
.ll-choice[data-ll-form=swatches][role=radiogroup]>button:hover{background:color-mix(in srgb,var(--tone-color) 12%,transparent)}
.ll-choice[data-ll-form=swatches][role=radiogroup]>button[aria-checked=true]{border-color:var(--ll-c-text,CanvasText);background:color-mix(in srgb,var(--tone-color) 20%,transparent)}
.ll-choice[data-ll-form=swatches] :is(.ll-choice-value,.ll-choice-unknown){grid-column:1/-1}
html:is([data-theme=dark],[data-ll-theme=dark],.dark,.dark-theme) .ll-choice[data-ll-form=swatches] svg{color:color-mix(in srgb,var(--tone-color) 50%,white)}
@media(forced-colors:active){.ll-choice[data-ll-form=swatches] svg{color:ButtonText}}
.ll-choice[data-ll-form=gallery] svg{width:18px;height:18px}
.ll-toggle[data-ll-locked]{opacity:.6;cursor:default}
.ll-choice [data-ll-scope=presentation]{background-image:linear-gradient(225deg,currentColor 0 4px,transparent 4px)}
.ll-choice[data-ll-form=gallery] button,.ll-choice[data-ll-form=swatches] button{padding:2px 3px}
.ll-choice[data-ll-form=segments] button:has(>svg){padding:2px 7px}
.ll-choice .ll-stretch button[data-ll-state]{padding:2px 3px}.ll-choice .ll-stretch button[data-ll-state] svg{width:14px;height:14px;opacity:1}.ll-choice .ll-stretch button[data-ll-state]::after{content:none}
.ll-choice-value{flex-basis:100%;contain:inline-size;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:max(.8em,12px);color:var(--ll-c-muted,GrayText);margin-top:2px}
.ll-choice-value.ll-label-value{flex-basis:auto;contain:none;margin:0 0 0 .45em;font-size:inherit;display:inline}
.ll-choice-value.ll-label-value::before{content:'· '}
.ll-choice-unknown{font-style:italic}
.ll-retired-notice{margin:4px 0 6px;font-size:max(.92em,12px);color:var(--ll-c-text,CanvasText)}
.ll-retired-notice>summary{cursor:pointer;min-height:24px;display:inline-flex;align-items:center;gap:6px}
.ll-retired-notice>summary::before{content:'!';display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;border:1.5px solid currentColor;font-weight:700;font-size:11px;line-height:1}
.ll-retired-body p{margin:4px 0;color:var(--ll-c-muted,GrayText)}.ll-retired-body ul{margin:0;padding-inline-start:1.2em}.ll-retired-body code{font-size:inherit;overflow-wrap:anywhere}
.ll-reference-line{display:inline-flex;align-items:center;gap:6px}.ll-reference-chip{display:inline-flex;align-items:center;min-height:24px;padding:0 8px;border:1px solid var(--ll-c-border,GrayText);border-radius:999px;max-width:24ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ll-reference-chip[data-ll-empty=true]{color:var(--ll-c-muted,GrayText);border-style:dashed}
/* A text toggle leads with a state mark: filled with a check when on, empty when off, dashed when unknown. */
.ll-state-mark{position:relative;display:inline-block;flex:none;width:12px;height:12px;box-sizing:border-box;border:1.5px solid currentColor;border-radius:3px}
.ll-choice button[data-ll-state$=-on]>.ll-state-mark{background:currentColor}
.ll-choice button[data-ll-state$=-on]>.ll-state-mark::after{content:'';position:absolute;left:3px;top:0;width:3px;height:6px;border:solid var(--ll-c-bg,Canvas);border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}
.ll-choice button[data-ll-state$=-mixed]>.ll-state-mark,.ll-choice button[data-ll-state=local-unknown]>.ll-state-mark{border-style:dashed}
.ll-choice button[data-ll-state=local-off]>.ll-state-mark{text-decoration:none}
.ll-choice[data-ll-form=outputs]{gap:3px}
.ll-stored-notice{flex-basis:100%;font-size:max(.85em,12px);color:var(--ll-c-text,CanvasText)}
@media(forced-colors:active){.ll-state-mark{forced-color-adjust:none;border-color:currentColor;background:transparent}.ll-choice button[data-ll-state$=-on]>.ll-state-mark{background:currentColor}.ll-choice button[data-ll-state$=-on]>.ll-state-mark::after{border-color:Canvas}.ll-choice button[data-ll-state=local-on]>.ll-state-mark::after{border-color:Highlight}}
.ll-visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.ll-align-grid{display:grid;grid-template-columns:repeat(3,24px);grid-template-rows:repeat(3,24px);gap:2px}
.ll-choice[data-ll-form=grid]{align-items:flex-end;gap:6px}
.ll-choice[data-ll-form=grid] .ll-align-grid>button{min-width:0;min-height:0;width:24px;height:24px;padding:0;border-radius:3px}
.ll-choice[data-ll-form=grid] .ll-align-grid>button::before{content:'';width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.45}
.ll-choice[data-ll-form=grid] .ll-align-grid>button[aria-checked=true]::before{opacity:1;width:7px;height:7px}
.ll-choice[data-ll-form=grid] .ll-align-grid>button[data-ll-axis]{border-style:solid;border-width:2px}
.ll-stretch{display:flex;flex-direction:column;gap:2px}.ll-choice .ll-stretch button[data-ll-state]{min-width:24px;min-height:24px}
.ll-output-mark{display:inline-flex;align-items:center;color:var(--ll-c-muted,GrayText);margin-inline-end:3px;vertical-align:middle}
.ll-output-mark svg{width:13px;height:13px}
.ll-link-tool{font:inherit;font-weight:400;font-size:max(.8em,12px);display:inline-flex;align-items:center;justify-content:center;gap:3px;padding:1px 5px;min-height:24px;min-width:24px;border:1px solid transparent;border-radius:3px;background:transparent;color:var(--ll-c-muted,GrayText);cursor:pointer}
.ll-link-tool:hover,.ll-link-tool:focus-visible{border-color:var(--ll-c-border,GrayText);color:var(--ll-c-text,inherit)}
.ll-link-tool svg{width:13px;height:13px}
.ll-group-row{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px;flex-basis:100%}
.ll-group-row>.ll-output-mark{align-self:center}
.ll-group-fields:has(>.ll-group-row){flex-direction:column;align-items:stretch;flex-wrap:nowrap}
.ll-group-column{display:flex;flex-direction:column;gap:10px;min-width:min(100%,24rem);flex:1 1 0;max-width:100%}
/* The panel aligns its groups at the bottom; on a media tab the Size group starts at the top, level with the column beside it. */
.ll-ribbon-panel>.ll-task-group:has(~.ll-group-column){align-self:flex-start}
.ll-group-line{display:flex;flex-wrap:wrap;align-items:stretch;gap:10px 14px;min-width:0}
.ll-group-line>.ll-task-group:last-child{border-inline-end:0}
.ll-group-line[data-ll-line="2"]>.ll-task-group,.ll-outline-controls .ll-group-line[data-ll-line="2"]>.ll-control-group.ll-task-group{flex:1 1 auto;width:auto}
.ll-group-line[data-ll-line="2"] .ll-group-fields{flex-wrap:nowrap;align-items:flex-end;width:100%}
.ll-group-line[data-ll-line="2"] .ll-control-field[data-ll-field$=figure_caption]{flex:1 1 auto;min-width:16ch;max-width:52ch}
.ll-group-line[data-ll-line="2"] .ll-control-field[data-ll-field$=figure_caption] input,.ll-task-group .field-row[data-ll-field$=figure_caption]>input{width:100%;max-width:50ch;min-width:16ch;box-sizing:border-box}
.ll-explicit-menu{position:fixed;z-index:2147483000;display:flex;flex-direction:column;min-width:160px;padding:4px;background:var(--ll-c-popover,Canvas);color:var(--ll-c-text,CanvasText);border:1px solid var(--ll-c-border,GrayText);border-radius:5px;box-shadow:0 5px 18px #0002}
.ll-explicit-menu button{font:inherit;text-align:start;padding:4px 8px;border:0;background:transparent;color:inherit;border-radius:3px;cursor:pointer}
.ll-explicit-menu button:hover,.ll-explicit-menu button:focus-visible{background:var(--ll-c-hover,Highlight);outline:none}
@media(forced-colors:active){.ll-choice button[data-ll-state=local-on],.ll-choice [role=radio][data-ll-state=local]{border:2px solid CanvasText;forced-color-adjust:none;background:Highlight;color:HighlightText}.ll-choice button[data-ll-state=local-off]{border:2px solid CanvasText}}
@media(pointer:coarse){.ll-choice button,.ll-link-tool{min-height:44px;min-width:44px}}
`;
const svg = (doc, name, g = glyphs_js_1.GLYPHS[name] ?? glyphs_js_1.GLYPHS.property) => {
    const el = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: '16', height: '16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false', 'data-ll-glyph': name }))
        el.setAttribute(k, v);
    for (const d of g) {
        const p = doc.createElementNS(el.namespaceURI, 'path');
        p.setAttribute('d', d);
        el.append(p);
    }
    return el;
};
const hiddenText = (doc, text) => { const span = doc.createElement('span'); span.className = 'll-visually-hidden'; span.textContent = text; return span; };
const visibleText = (doc, text) => { const span = doc.createElement('span'); span.textContent = text; return span; };
let openMenu = null;
function closeExplicitMenu() { if (!openMenu)
    return; const { menu, doc, outside, trigger } = openMenu; openMenu = null; menu.remove(); doc.removeEventListener('pointerdown', outside, true); if (trigger.isConnected)
    trigger.focus({ preventScroll: true }); }
/** Keyboard- and pointer-reachable route to store an explicit value or reset it. */
function openExplicitMenu(doc, trigger, items, commit) {
    closeExplicitMenu();
    const menu = doc.createElement('div');
    menu.className = 'll-explicit-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', (trigger.dataset.llName ?? 'Value') + ' options');
    for (const item of items) {
        const b = doc.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'menuitem');
        b.textContent = item.label;
        b.addEventListener('click', () => { closeExplicitMenu(); commit(item.input); });
        menu.append(b);
    }
    menu.addEventListener('keydown', e => {
        const all = [...menu.querySelectorAll('button')], i = all.indexOf(doc.activeElement);
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            closeExplicitMenu();
        }
        else if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault();
            all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
        }
    });
    const outside = e => { if (!menu.contains(e.target))
        closeExplicitMenu(); };
    doc.body.append(menu);
    const r = trigger.getBoundingClientRect(), w = doc.defaultView;
    menu.style.left = Math.max(8, Math.min(r.left, w.innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(r.bottom + 4, w.innerHeight - menu.offsetHeight - 8)) + 'px';
    openMenu = { menu, doc, outside, trigger };
    doc.addEventListener('pointerdown', outside, true);
    menu.querySelector('button')?.focus({ preventScroll: true });
    return menu;
}
function roving(doc, root, selector) {
    root.addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key))
            return;
        const items = [...root.querySelectorAll(selector)], i = items.indexOf(doc.activeElement);
        if (i < 0)
            return;
        e.preventDefault();
        e.stopPropagation();
        const step = root.dataset.llColumns && ['ArrowUp', 'ArrowDown'].includes(e.key) ? Number(root.dataset.llColumns) : 1;
        const vertical = root.dataset.llForm === 'swatches' && step > 1;
        const next = vertical ? (i >= step ? i - step : Math.min(i + step, items.length - 1)) :
            e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + (['ArrowRight', 'ArrowDown'].includes(e.key) ? step : -step) + items.length) % items.length;
        for (const item of items)
            item.tabIndex = -1;
        items[next].tabIndex = 0;
        items[next].focus();
    });
}
/** Toggle, segmented control, gallery or swatch row for one field. */
function ribbonChoiceControl(doc, control, { label, commit: apply, valueWord = false, unsetLabel = 'Use defaults' }) {
    // An activation that changes nothing (undefined) writes nothing.
    const commit = input => input === undefined ? undefined : apply(input);
    const root = doc.createElement('div');
    root.className = 'll-choice';
    root.dataset.llForm = control.form;
    if (control.form === 'outputs') {
        root.setAttribute('role', 'group');
        root.setAttribute('aria-label', label);
        for (const option of control.options) {
            const b = doc.createElement('button');
            b.type = 'button';
            b.className = 'll-toggle';
            b.dataset.llOption = option.key;
            b.dataset.llName = option.label;
            b.dataset.llHelpTarget = 'option';
            b.setAttribute('aria-pressed', String(option.on));
            b.dataset.llState = (control.local && !control.none ? 'local' : 'fallback') + '-' + (option.on ? 'on' : 'off');
            b.append(svg(doc, option.icon), hiddenText(doc, option.label));
            if (option.locked) {
                b.setAttribute('aria-disabled', 'true');
                b.dataset.llLocked = 'true';
                b.setAttribute('aria-description', option.locked);
            }
            else
                b.addEventListener('click', () => commit(control.activate(option.key)));
            root.append(b);
        }
        const word = doc.createElement('span');
        word.className = 'll-choice-value';
        word.setAttribute('aria-hidden', 'true');
        word.textContent = control.word;
        root.append(word);
        if (control.none || control.unknown?.length) {
            const notice = doc.createElement('span');
            notice.className = 'll-stored-notice';
            notice.setAttribute('role', 'note');
            notice.textContent = control.none ? 'Stored: No outputs. ' : 'Stored: ' + control.unknown.join(', ') + '. ';
            const reset = doc.createElement('button');
            reset.type = 'button';
            reset.className = 'll-visibility-reset';
            reset.textContent = 'Reset';
            reset.setAttribute('aria-label', 'Reset Outputs to the default of both outputs');
            // Outputs holds a list; an empty list removes the stored value.
            reset.addEventListener('click', () => commit([]));
            notice.append(reset);
            root.append(notice);
        }
        return root;
    }
    if (control.form === 'toggle') {
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'll-toggle';
        button.dataset.llName = label;
        button.dataset.llHelpTarget = 'control';
        button.setAttribute('aria-pressed', control.on == null ? 'mixed' : String(control.on));
        button.dataset.llState = control.unknown ? 'local-unknown' : (control.local ? 'local' : 'fallback') + '-' + (control.on == null ? 'mixed' : control.on ? 'on' : 'off');
        if (control.icon) {
            button.append(svg(doc, control.icon), hiddenText(doc, label));
        }
        else {
            const mark = doc.createElement('span');
            mark.className = 'll-state-mark';
            mark.setAttribute('aria-hidden', 'true');
            button.append(mark, visibleText(doc, label));
        }
        // The help manager shows the name on hover; a native title would duplicate it.
        if (control.on == null && !control.local)
            button.setAttribute('aria-description', unsetLabel);
        // A locked toggle shows a state the current values determine; it explains why and writes nothing.
        if (control.locked) {
            button.setAttribute('aria-disabled', 'true');
            button.dataset.llLocked = 'true';
            button.setAttribute('aria-description', control.locked);
            root.append(button);
            return root;
        }
        button.setAttribute('aria-keyshortcuts', 'Shift+F10');
        button.addEventListener('click', () => commit(control.activate()));
        const menu = () => openExplicitMenu(doc, button, [...control.explicit, ...control.local ? [{ input: null, label: 'Reset to default' }] : []], commit);
        button.addEventListener('contextmenu', e => { e.preventDefault(); menu(); });
        button.addEventListener('keydown', e => { if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
            e.preventDefault();
            e.stopPropagation();
            menu();
        } });
        root.append(button);
        return root;
    }
    root.setAttribute('role', 'radiogroup');
    root.setAttribute('aria-label', label);
    const current = control.value ?? control.fallback;
    for (const option of control.options) {
        const b = doc.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.dataset.llOption = option.key;
        b.dataset.llName = option.label;
        b.dataset.llHelpTarget = 'option';
        const checked = current === option.key;
        b.setAttribute('aria-checked', String(checked));
        b.dataset.llState = checked ? (control.value === option.key ? 'local' : 'fallback') : '';
        if (control.form === 'gallery') {
            b.append(svg(doc, 'layout-' + option.key), hiddenText(doc, option.label));
        }
        else if (control.form === 'swatches') {
            const icon = tone_icons_js_1.TONE_ICONS[option.key];
            root.dataset.llColumns = '7';
            b.style.setProperty('--tone-color', icon.color);
            b.append(svg(doc, 'tone-' + option.key, icon.paths), hiddenText(doc, option.label));
        }
        else if (option.icon) {
            b.append(svg(doc, option.icon), hiddenText(doc, option.label));
        }
        else
            b.append(visibleText(doc, option.label));
        if (option.scope) {
            b.dataset.llScope = option.scope;
            b.setAttribute('aria-description', 'Presentation only');
        }
        if (checked && control.value !== option.key)
            b.setAttribute('aria-description', [b.getAttribute('aria-description'), 'Normal default'].filter(Boolean).join('. '));
        b.addEventListener('click', () => commit(control.activate(option.key)));
        root.append(b);
    }
    const radios = [...root.querySelectorAll('[role=radio]')];
    for (const b of radios)
        b.tabIndex = -1;
    (radios.find(b => b.getAttribute('aria-checked') === 'true') ?? radios[0]).tabIndex = 0;
    roving(doc, root, '[role=radio]');
    if (control.unknown) {
        const b = doc.createElement('button');
        b.type = 'button';
        b.className = 'll-choice-unknown';
        b.dataset.llState = 'local-unknown';
        b.dataset.llName = unsetLabel;
        b.dataset.llHelpTarget = 'control';
        b.append(visibleText(doc, unsetLabel));
        b.setAttribute('aria-label', unsetLabel + ', locally stored. Activate to reset.');
        b.addEventListener('click', () => commit(null));
        root.append(b);
    }
    if (valueWord) {
        const word = doc.createElement('span');
        word.className = 'll-choice-value';
        word.setAttribute('aria-hidden', 'true');
        const chosen = control.options.find(o => o.key === current);
        word.textContent = chosen ? chosen.label + (control.value === current ? '' : ' · default') : control.unknown ? unsetLabel : unsetLabel;
        root.append(word);
    }
    return root;
}
const AXES = { x: ['left', 'center', 'right'], y: ['top', 'center', 'bottom'] };
const AXIS_NAMES = { left: 'left', center: 'center', right: 'right', top: 'Top', bottom: 'Bottom' };
/** Shows the current value word beside the field label so that control rows stay aligned. */
function placeValueWord(label, control) {
    const word = control.querySelector(':scope>.ll-choice-value');
    if (!word || !label)
        return;
    label.querySelector('.ll-choice-value')?.remove();
    word.classList.add('ll-label-value');
    label.append(word);
}
/** One alignment grid for horizontal and vertical placement; a position stores both axes. */
function ribbonAlignGrid(doc, { h, v }, commit) {
    const root = doc.createElement('div');
    root.className = 'll-choice';
    root.dataset.llForm = 'grid';
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Align');
    const grid = doc.createElement('div');
    grid.className = 'll-align-grid';
    grid.setAttribute('role', 'radiogroup');
    grid.setAttribute('aria-label', 'Position');
    grid.dataset.llColumns = '3';
    const hx = h.value ?? h.fallback, vy = v.value ?? v.fallback;
    for (const y of AXES.y)
        for (const x of AXES.x) {
            const name = y === 'center' && x === 'center' ? 'Center' : y === 'center' ? `Center ${AXIS_NAMES[x]}` : `${AXIS_NAMES[y]} ${AXIS_NAMES[x]}`;
            const b = doc.createElement('button');
            b.type = 'button';
            b.setAttribute('role', 'radio');
            b.dataset.llOption = x + '-' + y;
            b.dataset.llName = name;
            b.dataset.llHelpTarget = 'option';
            b.setAttribute('aria-label', name);
            const checked = hx === x && vy === y;
            b.setAttribute('aria-checked', String(checked));
            const axis = (h.local && h.value === x ? 'x' : '') + (v.local && v.value === y ? 'y' : '');
            if (axis)
                b.dataset.llAxis = axis;
            b.dataset.llState = checked && h.local && v.local ? 'local' : '';
            b.addEventListener('click', () => commit(h.value === x && v.value === y ? [{ key: 'halign', input: null }, { key: 'valign', input: null }] : [{ key: 'halign', input: x }, { key: 'valign', input: y }]));
            grid.append(b);
        }
    const radios = [...grid.children];
    for (const b of radios)
        b.tabIndex = -1;
    (radios.find(b => b.getAttribute('aria-checked') === 'true') ?? radios[4]).tabIndex = 0;
    roving(doc, grid, '[role=radio]');
    const stretch = doc.createElement('div');
    stretch.className = 'll-stretch';
    for (const [axis, key, label] of [['x', 'halign', 'Stretch width'], ['y', 'valign', 'Stretch height']]) {
        const c = axis === 'x' ? h : v, on = (c.value ?? c.fallback) === 'stretch', b = doc.createElement('button');
        b.type = 'button';
        b.dataset.llName = label;
        b.dataset.llHelpTarget = 'control';
        b.setAttribute('aria-pressed', String(on));
        b.dataset.llState = (c.value === 'stretch' ? 'local' : 'fallback') + '-' + (on ? 'on' : 'off');
        b.append(svg(doc, axis === 'x' ? 'stretch-x' : 'stretch-y'), hiddenText(doc, label));
        b.addEventListener('click', () => commit([{ key, input: c.value === 'stretch' ? null : 'stretch' }]));
        stretch.append(b);
    }
    root.append(grid, stretch);
    return root;
}
/** Read-only notice of stored retired values. It offers no editing or removal action and writes nothing. */
function retiredValuesNotice(doc, items) {
    if (!items?.length)
        return null;
    const details = doc.createElement('details');
    details.className = 'll-retired-notice';
    const summary = doc.createElement('summary');
    summary.textContent = items.length === 1 ? '1 retired value stored' : items.length + ' retired values stored';
    const body = doc.createElement('div');
    body.className = 'll-retired-body';
    const note = doc.createElement('p');
    note.textContent = 'These values are kept in the graph and ignored on export. Remove them in Logseq\u2019s own property editor if you no longer need them.';
    const list = doc.createElement('ul');
    for (const item of items) {
        const li = doc.createElement('li'), name = doc.createElement('span'), value = doc.createElement('code');
        name.textContent = item.label + (item.kind === 'choice' ? ' (retired choice)' : '');
        value.textContent = item.value;
        li.append(name, doc.createTextNode(': '), value);
        list.append(li);
    }
    body.append(note, list);
    details.append(summary, body);
    return details;
}
/** Output mark: names the only output that a group, row or control applies to. */
function outputMark(doc, target) {
    const span = doc.createElement('span');
    span.className = 'll-output-mark';
    span.dataset.llOutput = target;
    const name = target === 'presentation' ? 'Presentation' : 'Document';
    span.setAttribute('role', 'img');
    span.setAttribute('aria-label', name);
    span.title = name;
    span.append(svg(doc, 'output-' + target));
    return span;
}
/** Set per output on a linked setting, Join on a split one. Both are local or explicit operations. */
function linkTool(doc, { state, label, joinLabel, named = false }, { onSplit, onJoin }) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'll-link-tool';
    b.dataset.llExplicitCommit = 'true';
    b.dataset.llSetting = label;
    if (state === 'linked') {
        b.dataset.llLink = 'split';
        b.append(svg(doc, 'split'));
        if (named)
            b.append(visibleText(doc, label));
        b.setAttribute('aria-label', `Set ${label} per output`);
        b.title = `Set ${label} per output`;
        b.addEventListener('click', onSplit);
    }
    else {
        b.dataset.llLink = 'join';
        b.append(svg(doc, 'join'), visibleText(doc, named ? 'Join ' + label : 'Join'));
        b.setAttribute('aria-label', `${joinLabel} (${label})`);
        b.title = joinLabel;
        b.addEventListener('click', onJoin);
    }
    return b;
}
/** Output mark on a group legend where every control applies to the same single output. */
function decorateRibbonGroup(doc, group, info) {
    const legend = group.querySelector(':scope>legend');
    if (!legend)
        return;
    legend.querySelector('.ll-output-mark')?.remove();
    // The mark follows the title so that group titles share one left edge.
    if (['presentation', 'document'].includes(info.target)) {
        const mark = outputMark(doc, info.target);
        if (legend.firstChild)
            legend.firstChild.after(mark);
        else
            legend.append(mark);
    }
}
/** Field-level output mark inside a group whose controls apply to different outputs. */
function markFieldScope(doc, field, scope, groupTarget) {
    for (const mark of field.querySelectorAll(':scope>.ll-output-mark,:scope>.ll-field-label>.ll-output-mark,:scope>label>.ll-output-mark'))
        mark.remove();
    if (groupTarget !== 'mixed' || !['presentation', 'document'].includes(scope))
        return;
    // The mark leads the field label so that it does not open a line of its own.
    const label = field.querySelector(':scope>.ll-field-label,:scope>label');
    (label ?? field).prepend(outputMark(doc, scope));
}
/** Tabs with an arrangement place their groups in numbered rows and an optional column beside
 * the rows. Media tabs keep their size group first and stack the other groups in two lines beside it. */
function arrangeRibbonGroups(doc, panel, entries) {
    for (const column of panel.querySelectorAll(':scope>.ll-group-column,:scope>.ll-ribbon-arranged'))
        column.remove();
    const rowed = entries.filter(e => e.info.arrangedRow || e.info.column);
    if (rowed.length) {
        for (const e of entries)
            if (!rowed.includes(e))
                panel.append(e.element);
        const arranged = doc.createElement('div');
        arranged.className = 'll-ribbon-arranged';
        const rows = doc.createElement('div');
        rows.className = 'll-ribbon-rows';
        arranged.append(rows);
        for (const e of rowed.filter(e => e.info.arrangedRow)) {
            let row = [...rows.children].find(r => r.dataset.llArrangedRow === String(e.info.arrangedRow));
            if (!row) {
                row = doc.createElement('div');
                row.className = 'll-ribbon-row';
                row.dataset.llArrangedRow = String(e.info.arrangedRow);
                rows.append(row);
            }
            row.append(e.element);
        }
        const column = rowed.filter(e => e.info.column);
        if (column.length) {
            const box = doc.createElement('div');
            box.className = 'll-ribbon-column';
            for (const e of column)
                box.append(e.element);
            arranged.append(box);
        }
        panel.append(arranged);
        return;
    }
    const lined = entries.filter(e => e.info.line);
    for (const e of entries)
        if (!e.info.line)
            panel.append(e.element);
    if (!lined.length)
        return;
    const column = doc.createElement('div');
    column.className = 'll-group-column';
    for (const n of [1, 2]) {
        const groups = lined.filter(e => e.info.line === n);
        if (!groups.length)
            continue;
        const line = doc.createElement('div');
        line.className = 'll-group-line';
        line.dataset.llLine = String(n);
        for (const e of groups)
            line.append(e.element);
        column.append(line);
    }
    panel.append(column);
}

}, {"../config/tone-icons.js":"config/tone-icons.js","../config/glyphs.js":"config/glyphs.js"}],
"config/tone-icons.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TONE_ICONS = void 0;
/*! Generated by scripts/tone_icons.py from Tabler Icons 3.35.0
MIT License

Copyright (c) 2020-2025 Paweł Kuna

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
exports.TONE_ICONS = {
    "neutral": {
        "icon": "circle",
        "color": "#707681",
        "paths": [
            "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"
        ]
    },
    "info": {
        "icon": "info-circle",
        "color": "#2463ad",
        "paths": [
            "M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0",
            "M12 9h.01",
            "M11 12h1v4h1"
        ]
    },
    "success": {
        "icon": "circle-check",
        "color": "#187847",
        "paths": [
            "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0",
            "M9 12l2 2l4 -4"
        ]
    },
    "warning": {
        "icon": "alert-triangle",
        "color": "#966000",
        "paths": [
            "M12 9v4",
            "M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z",
            "M12 16h.01"
        ]
    },
    "danger": {
        "icon": "alert-octagon",
        "color": "#b02b2b",
        "paths": [
            "M12.802 2.165l5.575 2.389c.48 .206 .863 .589 1.07 1.07l2.388 5.574c.22 .512 .22 1.092 0 1.604l-2.389 5.575c-.206 .48 -.589 .863 -1.07 1.07l-5.574 2.388c-.512 .22 -1.092 .22 -1.604 0l-5.575 -2.389a2.036 2.036 0 0 1 -1.07 -1.07l-2.388 -5.574a2.036 2.036 0 0 1 0 -1.604l2.389 -5.575c.206 -.48 .589 -.863 1.07 -1.07l5.574 -2.388a2.036 2.036 0 0 1 1.604 0z",
            "M12 8v4",
            "M12 16h.01"
        ]
    },
    "important": {
        "icon": "exclamation-circle",
        "color": "#7941a2",
        "paths": [
            "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0",
            "M12 9v4",
            "M12 16v.01"
        ]
    },
    "tip": {
        "icon": "bulb",
        "color": "#946c00",
        "paths": [
            "M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7",
            "M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3",
            "M9.7 17l4.6 0"
        ]
    },
    "question": {
        "icon": "help-circle",
        "color": "#007874",
        "paths": [
            "M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0",
            "M12 16v.01",
            "M12 13a2 2 0 0 0 .914 -3.782a1.98 1.98 0 0 0 -2.414 .483"
        ]
    },
    "exercise": {
        "icon": "pencil",
        "color": "#5046b9",
        "paths": [
            "M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4",
            "M13.5 6.5l4 4"
        ]
    },
    "solution": {
        "icon": "key",
        "color": "#187847",
        "paths": [
            "M16.555 3.843l3.602 3.602a2.877 2.877 0 0 1 0 4.069l-2.643 2.643a2.877 2.877 0 0 1 -4.069 0l-.301 -.301l-6.558 6.558a2 2 0 0 1 -1.239 .578l-.175 .008h-1.172a1 1 0 0 1 -.993 -.883l-.007 -.117v-1.172a2 2 0 0 1 .467 -1.284l.119 -.13l.414 -.414h2v-2h2v-2l2.144 -2.144l-.301 -.301a2.877 2.877 0 0 1 0 -4.069l2.643 -2.643a2.877 2.877 0 0 1 4.069 0z",
            "M15 9h.01"
        ]
    },
    "definition": {
        "icon": "book",
        "color": "#2463ad",
        "paths": [
            "M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0",
            "M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0",
            "M3 6l0 13",
            "M12 6l0 13",
            "M21 6l0 13"
        ]
    },
    "example": {
        "icon": "flask",
        "color": "#007874",
        "paths": [
            "M9 3l6 0",
            "M10 9l4 0",
            "M10 3v6l-4 11a.7 .7 0 0 0 .5 1h11a.7 .7 0 0 0 .5 -1l-4 -11v-6"
        ]
    },
    "summary": {
        "icon": "list-check",
        "color": "#7941a2",
        "paths": [
            "M3.5 5.5l1.5 1.5l2.5 -2.5",
            "M3.5 11.5l1.5 1.5l2.5 -2.5",
            "M3.5 17.5l1.5 1.5l2.5 -2.5",
            "M11 6l9 0",
            "M11 12l9 0",
            "M11 18l9 0"
        ]
    }
};

}, {}],
"config/glyphs.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROPERTY_GLYPHS = exports.GLYPHS = void 0;
/** Local monochrome SVG glyphs. No fonts, remote resources or graph metadata.
 * Keys are used by property.ui.glyph. Geometry is fixed trusted source data;
 * graph labels and values are never interpreted as SVG/HTML.
 */
exports.GLYPHS = {
    tag: ['M3 3h9l9 9a1.5 1.5 0 0 1 0 2l-7 7a1.5 1.5 0 0 1-2 0l-9-9z', 'M9 7.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0'],
    image: ['M3 4h18v16H3z', 'm3 17 5-5 4 4 3-3 6 5', 'M15 8h1'],
    code: ['m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18'],
    book: ['M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3z', 'M12 6v16'],
    property: ['M5 5h14v14H5z', 'M9 5v14', 'M9 10h10'],
    user: ['M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8', 'M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2'],
    calendar: ['M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2', 'M7 3v4M17 3v4M3 11h18M8 15h2M14 15h2'],
    'calendar-check': ['M5 5h14v15H3V5h2M7 3v4M17 3v4M3 10h18', 'm9 15 2 2 4-4'],
    text: ['M4 6h16M4 12h16M4 18h10'],
    heading: ['M5 4v16M19 4v16M5 12h14'],
    outputs: ['M3 3h14v11H3zM7 18h6M10 14v4', 'M19 9h3v12H12v-3'],
    profile: ['M4 5h16M4 12h16M4 19h16', 'M8 3v4M16 10v4M10 17v4'],
    structure: ['M3 3h6v5H3zM13 10h8v5h-8zM13 18h8v4h-8z', 'M6 8v12h7M6 12h7'],
    layout: ['M3 4h18v16H3z', 'M3 9h18M10 9v11'],
    slide: ['M3 4h18v13H3z', 'M12 17v4M7 21h10'],
    align: ['M3 3v18M21 3v18M7 6h10v12H7z'],
    columns: ['M3 4h18v16H3z', 'M10 4v16M14 4v16'],
    rows: ['M3 4h18v16H3z', 'M3 10h18M3 14h18'],
    eye: ['M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12', 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6'],
    animation: ['M3 6h6M3 12h4M3 18h6', 'm13 4 8 8-8 8V4'],
    step: ['M3 20h6v-6h6V8h6V2'],
    children: ['M10 3h4v5h-4zM3 17h6v4H3zM15 17h6v4h-6z', 'M12 8v4M6 17v-5h12v5'],
    sequence: ['M3 4h12v12H3zM8 20h12V8'],
    arrow: ['M4 12h16m-6-6 6 6-6 6'],
    back: ['M20 12H4m6-6-6 6 6 6'],
    'chevron-down': ['M5 9l7 7 7-7'],
    clock: ['M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18', 'M12 7v5l4 2'],
    block: ['M4 4h16v16H4z', 'M4 9h16'],
    info: ['M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18', 'M12 7v1M11 11h1v6M10 17h4'],
    quote: ['M4 5h6v7H6v5H3v-7a5 5 0 0 1 1-5', 'M15 5h6v7h-4v5h-3v-7a5 5 0 0 1 1-5'],
    link: ['m9 15 6-6', 'M7 13l-2 2a4 4 0 0 0 6 6l3-3M10 6l3-3a4 4 0 0 1 6 6l-2 2'],
    globe: ['M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18', 'M3 12h18M12 3c-5 6-5 12 0 18 5-6 5-12 0-18'],
    folder: ['M3 6h6l2 3h10v11H3z'],
    plug: ['M8 3v5M16 3v5M5 8h14M7 8v4a5 5 0 0 0 10 0V8M12 17v4'],
    hash: ['M9 3 7 21M17 3l-2 18M4 8h17M3 16h17'],
    repeat: ['m17 2 4 4-4 4M3 11V8a2 2 0 0 1 2-2h16', 'm7 22-4-4 4-4M21 13v3a2 2 0 0 1-2 2H3'],
    'page-break': ['M6 3h12v5M6 16v5h12v-5', 'M3 12h4m3 0h4m3 0h4'],
    edit: ['M16 3a2 2 0 0 1 3 3L8 17l-4 1 1-4L16 3', 'm14 5 3 3'],
    done: ['m5 12 4 4L19 6'],
    plus: ['M12 5v14M5 12h14'],
    more: ['M12 4v1M12 11v1M12 18v1'],
    // streamline-content-ribbons: control pictograms (fixed trusted geometry).
    'show-title': ['M3 4h18v16H3z', 'M6 8h12'],
    'show-header': ['M3 4h18v16H3z', 'M3 8h18', 'M6 6h4'],
    'show-footer': ['M3 4h18v16H3z', 'M3 16h18', 'M6 18h4'],
    'show-decoration': ['M3 4h18v16H3z', 'M17 6h2v2h-2zM5 16h2v2H5z'],
    bullets: ['M9 6h11M9 12h11M9 18h11', 'M4 6h1M4 12h1M4 18h1'],
    crop: ['M6 2v16h16', 'M2 6h16v16'],
    'layout-flow': ['M4 5h16M4 9h16M4 13h16M4 17h10'],
    'document-lines': ['M6 3h9l4 4v14H6z', 'M9 11h7M9 14h7M9 17h5'],
    'column-break': ['M3 4h7v16H3z', 'M14 4h7v16h-7z', 'M6.5 16v-4h11V8'],
    'span-columns': ['M3 4h7v6H3z', 'M14 4h7v6h-7z', 'M3 14h18v6H3z'],
    'structure-flat': ['M3 8h5v8H3z', 'M9.5 8h5v8h-5z', 'M16 8h5v8h-5z'],
    'structure-chapters': ['M3 3h7v4H3z', 'M6 7v12h5M6 13h5', 'M11 11h9v4h-9z', 'M11 17h9v4h-9z'],
    'layout-stack': ['M4 4h16v6H4zM4 14h16v6H4z'],
    'layout-columns': ['M3 4h8v16H3zM13 4h8v16h-8z'],
    'layout-rows': ['M3 4h18v7H3zM3 13h18v7H3z'],
    'layout-split-x': ['M3 4h11v16H3zM16 4h5v16h-5z'],
    'layout-split-y': ['M3 4h18v11H3zM3 17h18v3H3z'],
    'layout-centered-stack': ['M3 3h18v18H3z', 'M7 8h10v3H7zM7 13h10v3H7z'],
    'output-presentation': ['M3 4h18v12H3z', 'M12 16v4M8 20h8'],
    'output-document': ['M6 3h9l4 4v14H6z', 'M15 3v4h4', 'M9 12h7M9 16h7'],
    'output-both': ['M2 4h13v9H2z', 'M8.5 13v3M5.5 16h6', 'M14 9h8v12h-8z', 'M16.5 13h3M16.5 17h3'],
    'eye-off': ['M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12', 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6', 'M4 4l16 16'],
    'stretch-x': ['M3 12h18', 'm7 8-4 4 4 4', 'm17 8 4 4-4 4'],
    'stretch-y': ['M12 3v18', 'm8 7 4-4 4 4', 'm8 17 4 4 4-4'],
    split: ['M12 3v6', 'm12 9-6 6v6M12 9l6 6v6'],
    join: ['M6 3v6l6 6v6M18 3v6l-6 6']
};
exports.PROPERTY_GLYPHS = {
    theme_id: "profile",
    title_slide_style: "slide",
    slide_variant: "slide",
    logo_use: "structure",
    logo_slides: "slide",
    outputs: 'outputs', design_profile: 'profile', structure: 'structure', author: 'user', subtitle: 'text',
    date_mode: 'calendar', publication_date: 'calendar-check', date_label: 'calendar', preset_id: 'profile', description: 'text',
    numbering: 'hash', chapter_heading: 'heading', repeat_chapter_heading: 'repeat', slide_type: 'slide', slide_layout: 'layout',
    placement: 'align', transition: 'arrow', column_tracks: 'columns', row_tracks: 'rows', visibility: 'eye',
    presentation_visibility: 'eye', document_visibility: 'eye', reveal_effect: 'animation', reveal_step: 'step', child_reveal: 'children',
    sequence_mode: 'sequence', advance_mode: 'arrow', advance_interval: 'clock', animation_duration: 'clock',
    block_type: 'block', callout_kind: 'info', quote_author: 'quote', note_outputs: 'outputs', browser_url: 'link', domain_preset: 'globe',
    app_component_app_id: 'plug', app_component_id: 'block',
    project_directory: 'folder', port: 'plug', icon: 'property', document_columns: 'columns', page_break: 'page-break'
};

}, {}],
"src/property-picker.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PropertyPicker = void 0;
/** Searchable, view-only field disclosure popover. Uses the proven menu lifecycle
 * for theme/position/cleanup, but dialog semantics for its search + button list. */
const outline_menu_js_1 = require("./outline-menu.js");
const property_glyph_js_1 = require("./property-glyph.js");
let serial = 0;
class PropertyPicker extends outline_menu_js_1.OutlineMenu {
    open(trigger, items, source, onPick) {
        super.open(trigger, [], source);
        const menu = this.menu, doc = this.doc;
        menu.classList.add('ll-property-picker');
        menu.setAttribute('role', 'dialog');
        menu.setAttribute('aria-label', 'Add property');
        menu.removeEventListener('keydown', this.key);
        const intro = doc.createElement('div');
        intro.className = 'll-picker-intro';
        intro.textContent = 'Find a field…';
        menu.append(intro);
        const search = doc.createElement('input');
        search.type = 'search';
        search.placeholder = 'Find a property...';
        search.setAttribute('aria-label', 'Find a property');
        search.autocomplete = 'off';
        menu.append(search);
        const list = doc.createElement('div');
        list.className = 'll-picker-results';
        list.id = `ll-property-results-${++serial}`;
        menu.append(list);
        search.setAttribute('aria-controls', list.id);
        const status = doc.createElement('div');
        status.className = 'll-picker-status';
        status.setAttribute('aria-live', 'polite');
        menu.append(status);
        const draw = () => {
            list.replaceChildren();
            const query = search.value.toLocaleLowerCase().trim();
            const filtered = items.filter(i => `${i.label} ${i.property.label} ${i.property.key} ${i.tab ?? ''} ${i.property.ui?.group ?? ''}`.toLocaleLowerCase().includes(query));
            for (const active of [true, false]) {
                const group = filtered.filter(i => i.active === active);
                if (!group.length)
                    continue;
                const heading = doc.createElement('div');
                heading.className = 'll-picker-group';
                heading.textContent = active ? 'Available fields' : 'Inactive for this selection';
                list.append(heading);
                for (const item of group) {
                    const button = doc.createElement('button');
                    button.type = 'button';
                    button.dataset.llAddField = item.property.key;
                    button.setAttribute('aria-label', item.label);
                    button.title = item.hint || `Show ${item.label}`;
                    const name = doc.createElement('span');
                    (0, property_glyph_js_1.labelWithGlyph)(name, item.property, item.label);
                    button.append(name);
                    const info = doc.createElement('small');
                    info.className = 'll-picker-hint';
                    info.id = `ll-property-hint-${++serial}`;
                    info.textContent = [item.property.ui?.help, item.hint].filter(Boolean).join(' ');
                    button.append(info);
                    button.setAttribute('aria-describedby', info.id);
                    button.addEventListener('click', event => { event.stopPropagation(); this.close(false); onPick(item.property); });
                    list.append(button);
                }
            }
            status.textContent = filtered.length ? `${filtered.length} field${filtered.length === 1 ? '' : 's'}. Values are not changed until saved.` : 'No additional fields match.';
            this.position();
        };
        search.addEventListener('input', draw);
        menu.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                this.close(true);
                return;
            }
            const fields = [...list.querySelectorAll('button')], inside = doc.activeElement === search, index = fields.indexOf(doc.activeElement);
            let target;
            if (event.key === 'ArrowDown')
                target = inside ? fields[0] : fields[index + 1] ?? search;
            if (event.key === 'ArrowUp')
                target = inside ? fields.at(-1) : index <= 0 ? search : fields[index - 1];
            if (event.key === 'Home' && !inside)
                target = fields[0];
            if (event.key === 'End' && !inside)
                target = fields.at(-1);
            if (event.key === 'Tab') {
                if (event.shiftKey && inside) {
                    event.preventDefault();
                    this.close(true);
                }
                else if (!event.shiftKey && doc.activeElement === (fields.at(-1) ?? search)) {
                    event.preventDefault();
                    this.close(true);
                }
            }
            if (event.key === 'Enter' && inside) {
                event.preventDefault();
                fields[0]?.click();
            }
            if (target) {
                event.preventDefault();
                target.focus({ preventScroll: true });
            }
            event.stopPropagation();
        });
        draw();
        search.focus({ preventScroll: true });
    }
}
exports.PropertyPicker = PropertyPicker;

}, {"./outline-menu.js":"src/outline-menu.js","./property-glyph.js":"src/property-glyph.js"}],
"src/outline-menu.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutlineMenu = exports.icon = void 0;
exports.blockMenuItems = blockMenuItems;
/** Accessible action menu in the host document. No SDK or database mutations. */
const property_glyph_js_1 = require("./property-glyph.js");
Object.defineProperty(exports, "icon", { enumerable: true, get: function () { return property_glyph_js_1.glyph; } });
let nextMenu = 0;
const typeIcons = {
    block: 'text', group: 'layout', quote: 'quote', table: 'columns', browser: 'split',
    'browser-pane': 'globe', 'app-component': 'plug', 'output-note': 'info',
    contents: 'sequence', bibliography: 'book', 'slide-background': 'image', 'block-background': 'image'
};
const descriptions = { browser: 'Multiple pages, tabs and splits', 'browser-pane': 'A single web page' };
function blockMenuItems(choices, select) {
    const items = [], more = [];
    for (const choice of choices) {
        const { key, label } = choice;
        if (key === 'browser' && items.length)
            items.push({ separator: true });
        const item = { label, icon: typeIcons[key] ?? 'tag', description: descriptions[key], run: () => select(key) };
        (choice.more ? more : items).push(item);
    }
    if (more.length) {
        if (items.length)
            items.push({ separator: true });
        items.push({ label: 'More types…', icon: 'more', children: more });
    }
    return items;
}
class OutlineMenu {
    constructor(doc) { this.doc = doc; this.win = doc.defaultView; }
    openToolbar(trigger, openSettings) {
        // Reserve the first row so a slow lookup cannot move a new action under
        // the pointer. Settings receives focus immediately and keeps it.
        const page = { label: 'Checking page…', disabled: true };
        this.open(trigger, [page, { separator: true }, { label: 'Settings…', run: openSettings }], trigger, this.doc.body);
        const menu = this.menu;
        return action => {
            if (!menu || this.menu !== menu)
                return;
            const button = menu.querySelector('button');
            if (action) {
                page.run = action;
                button.textContent = 'Set page as Lecture';
                button.disabled = false;
            }
            else {
                button.remove();
                menu.querySelector('[role=separator]').remove();
            }
            this.position();
        };
    }
    open(trigger, items, source, fontSource = source) {
        this.close(false);
        this.trigger = trigger;
        const menu = this.doc.createElement('div');
        this.menu = menu;
        menu.className = 'll-outline-menu';
        menu.id = `ll-actions-${++nextMenu}`;
        menu.setAttribute('role', 'menu');
        menu.setAttribute('aria-label', 'Lecturer actions');
        this.copyTheme = () => {
            const style = this.win.getComputedStyle(source);
            for (const key of ['--ll-c-bg', '--ll-c-text', '--ll-c-muted', '--ll-c-border', '--ll-c-hover', '--ll-c-focus', '--ll-c-popover', '--ll-c-popover-text', '--ll-c-radius'])
                menu.style.setProperty(key, style.getPropertyValue(key));
            const font = fontSource === source ? style : this.win.getComputedStyle(fontSource);
            menu.style.fontFamily = font.fontFamily;
            menu.style.fontSize = font.fontSize;
            menu.style.colorScheme = style.colorScheme;
        };
        this.copyTheme();
        this.themeObserver = new this.win.MutationObserver(() => this.copyTheme());
        for (const n of [this.doc.documentElement, this.doc.body])
            if (n)
                this.themeObserver.observe(n, { attributes: true, attributeFilter: ['style', 'class', 'data-theme', 'data-color', 'data-font'] });
        if (this.doc.head)
            this.themeObserver.observe(this.doc.head, { childList: true, subtree: true, characterData: true });
        this.doc.addEventListener('load', this.copyTheme, true);
        const types = items.some(item => item.icon);
        if (types) {
            menu.classList.add('ll-type-menu');
            menu.setAttribute('aria-label', 'Block type');
        }
        let secondary = false;
        const render = (list, focusIndex = 0) => {
            secondary = list !== items;
            menu.replaceChildren();
            menu.scrollTop = 0;
            const back = { label: 'Back', icon: 'back', back: true };
            for (const item of secondary ? [back, { separator: true }, ...list] : list) {
                if (item.separator) {
                    const line = this.doc.createElement('div');
                    line.setAttribute('role', 'separator');
                    menu.append(line);
                    continue;
                }
                const button = this.doc.createElement('button');
                button.type = 'button';
                button.tabIndex = -1;
                button.disabled = Boolean(item.disabled);
                button.setAttribute('role', item.checked === undefined ? 'menuitem' : 'menuitemcheckbox');
                if (item.checked !== undefined)
                    button.setAttribute('aria-checked', String(item.checked));
                if (item.icon)
                    button.append((0, property_glyph_js_1.glyph)(this.doc, item.icon));
                button.append(item.label);
                if (item.description) {
                    const hint = this.doc.createElement('small');
                    hint.textContent = item.description;
                    hint.id = menu.id + '-' + menu.childElementCount;
                    button.setAttribute('aria-label', item.label);
                    button.setAttribute('aria-describedby', hint.id);
                    button.append(hint);
                }
                button.addEventListener('click', e => {
                    e.stopPropagation();
                    if (this.menu !== menu || !trigger.isConnected || !button.isConnected)
                        return;
                    if (item.children)
                        return render(item.children, 1);
                    if (item.back)
                        return render(items, -1);
                    this.close(false);
                    item.run();
                });
                menu.append(button);
            }
            this.position();
            const focused = buttons().at(focusIndex);
            focused?.focus({ preventScroll: true });
            if (focused && focusIndex < 0)
                menu.scrollTop = menu.scrollHeight;
        };
        this.doc.body.append(menu);
        trigger.setAttribute('aria-controls', menu.id);
        trigger.setAttribute('aria-expanded', 'true');
        const buttons = () => [...menu.querySelectorAll('button:not(:disabled)')];
        this.position = () => {
            if (!trigger.isConnected) {
                this.close(false);
                return;
            }
            const r = trigger.getBoundingClientRect(), m = menu.getBoundingClientRect(), w = this.win.innerWidth, h = this.win.innerHeight;
            menu.style.left = Math.max(6, Math.min(w - m.width - 6, r.right - m.width)) + 'px';
            menu.style.top = Math.max(6, (r.bottom + m.height + 6 <= h ? r.bottom + 4 : r.top - m.height - 4)) + 'px';
        };
        this.key = e => {
            const active = buttons(), i = active.indexOf(this.doc.activeElement);
            let target;
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                if (secondary)
                    render(items, -1);
                else
                    this.close(true);
                return;
            }
            if (e.key === 'Tab') {
                this.close(true);
                return;
            }
            if (e.key === 'ArrowDown')
                target = active[(i + 1 + active.length) % active.length];
            if (e.key === 'ArrowUp')
                target = active[(i - 1 + active.length) % active.length];
            if (e.key === 'Home')
                target = active[0];
            if (e.key === 'End')
                target = active.at(-1);
            if (target) {
                e.preventDefault();
                target.focus();
            }
            e.stopPropagation();
        };
        menu.addEventListener('keydown', this.key);
        for (const name of ['pointerdown', 'keyup', 'keypress'])
            menu.addEventListener(name, e => e.stopPropagation());
        this.outside = e => { if (!menu.contains(e.target) && !trigger.contains(e.target))
            this.close(false); };
        this.focusout = e => { if (!menu.contains(e.target) && !trigger.contains(e.target))
            this.close(false); };
        this.doc.addEventListener('pointerdown', this.outside, true);
        this.doc.addEventListener('focusin', this.focusout, true);
        this.win.addEventListener('resize', this.position);
        this.doc.addEventListener('scroll', this.position, true);
        render(items);
    }
    close(restore = true) {
        if (!this.menu)
            return;
        const trigger = this.trigger;
        this.menu.remove();
        this.menu = null;
        trigger?.setAttribute('aria-expanded', 'false');
        trigger?.removeAttribute('aria-controls');
        this.themeObserver?.disconnect();
        this.doc.removeEventListener('load', this.copyTheme, true);
        this.doc.removeEventListener('pointerdown', this.outside, true);
        this.doc.removeEventListener('focusin', this.focusout, true);
        this.win.removeEventListener('resize', this.position);
        this.doc.removeEventListener('scroll', this.position, true);
        if (restore && trigger?.isConnected)
            trigger.focus({ preventScroll: true });
        this.trigger = null;
    }
    dispose() { this.close(false); }
}
exports.OutlineMenu = OutlineMenu;

}, {"./property-glyph.js":"src/property-glyph.js"}],
"src/property-glyph.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.glyphName = glyphName;
exports.glyph = glyph;
exports.propertyGlyph = propertyGlyph;
exports.labelWithGlyph = labelWithGlyph;
const glyphs_js_1 = require("../config/glyphs.js");
function glyphName(spec) { return spec?.ui?.glyph === false ? null : Object.hasOwn(glyphs_js_1.GLYPHS, spec?.ui?.glyph) ? spec.ui.glyph : 'property'; }
function glyph(doc, name) {
    const key = Object.hasOwn(glyphs_js_1.GLYPHS, name) ? name : 'property';
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: '16', height: '16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false', class: 'll-property-glyph', 'data-ll-glyph': key }))
        svg.setAttribute(k, v);
    for (const d of glyphs_js_1.GLYPHS[key]) {
        const p = doc.createElementNS(svg.namespaceURI, 'path');
        p.setAttribute('d', d);
        svg.append(p);
    }
    return svg;
}
function propertyGlyph(doc, spec) { const name = glyphName(spec); return name ? glyph(doc, name) : null; }
function labelWithGlyph(label, spec, text) { const doc = label.ownerDocument, svg = propertyGlyph(doc, spec); label.replaceChildren(); label.classList.add('ll-property-label'); if (svg)
    label.append(svg); const value = doc.createElement('span'); value.textContent = text; label.append(value); return label; }

}, {"../config/glyphs.js":"config/glyphs.js"}],
"src/native-structural-tags.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StructuralTagResolver = void 0;
exports.parseStructuralTagList = parseStructuralTagList;
const native_controls_js_1 = require("../config/native-controls.js");
const model_js_1 = require("./model.js");
/** Missing setting uses shipped defaults; an empty list restores strict mode.
 * Reject wildcards, display names and user/plugin classes. There is deliberately
 * no catch-all namespace exception and no exception for property attributes.
 */
function parseStructuralTagList(value) {
    if (value === undefined)
        return [...native_controls_js_1.DEFAULT_NATIVE_STRUCTURAL_TAGS];
    if (typeof value !== 'string' && !Array.isArray(value))
        throw new Error('Structural tags must be a list of exact logseq.class/... identifiers.');
    const items = typeof value === 'string' ? value.split(/[\s,]+/) : value;
    if (items.length > 200)
        throw new Error('Structural tag list is too large (maximum 64 distinct identifiers).');
    const result = [];
    for (const item of items) {
        if (typeof item !== 'string')
            throw new Error('Every structural tag must be a text identifier.');
        const ident = item.trim().replace(/^:/, '');
        if (!ident)
            continue;
        if (!/^logseq\.class\/[A-Za-z][A-Za-z0-9_-]*$/.test(ident))
            throw new Error('Use exact built-in identifiers such as logseq.class/Page. Display names, wildcards and user/plugin tags are not accepted.');
        if (!result.includes(ident))
            result.push(ident);
    }
    if (result.length > 64)
        throw new Error('Structural tag list is too large (maximum 64 distinct identifiers).');
    return result;
}
/** A fresh, bounded, read-only snapshot per outline refresh or diagnostic.
 * Only followed managed/allowlisted definitions are traversed. Unresolved and
 * unlisted definitions remain blockers; resolving a title never grants trust.
 * Caller guards graph/generation before using the returned context.
 */
class StructuralTagResolver {
    constructor(gateway, managedTags, setting, { limit = 200 } = {}) {
        this.gateway = gateway;
        this.managed = new Map([...managedTags.values()].map(e => [(0, model_js_1.entityId)(e), e]));
        this.entities = new Map(this.managed);
        this.attempted = new Set(this.entities.keys());
        this.visited = new Set();
        this.issues = [];
        this.limit = limit;
        this.readCount = 0;
        try {
            this.idents = parseStructuralTagList(setting);
        }
        catch {
            this.idents = [];
            this.issues.push({ code: 'structural-allowlist-invalid' });
        }
        this.allowed = new Set(this.idents);
    }
    async resolveForNode(node) {
        if (!this.allowed.size || this.issues.length)
            return this.context();
        let pending = new Set((0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags')));
        while (pending.size) {
            const current = [...pending];
            pending = new Set();
            const unknown = current.filter(id => !this.attempted.has(id));
            const available = Math.max(0, this.limit - this.readCount), read = unknown.slice(0, available);
            for (const id of unknown)
                this.attempted.add(id);
            if (unknown.length > read.length)
                this.issues.push({ code: 'structural-lookup-limit' });
            if (read.length) {
                this.readCount += read.length;
                try {
                    const found = await this.gateway.pullMany(read);
                    if (!Array.isArray(found))
                        throw new Error('Unsupported definition lookup.');
                    const requested = new Set(read);
                    for (const item of found) {
                        const id = (0, model_js_1.entityId)(item);
                        if (requested.has(id))
                            this.entities.set(id, item);
                    }
                }
                catch {
                    this.issues.push({ code: 'structural-lookup-failed' });
                }
            }
            for (const id of current) {
                if (this.visited.has(id))
                    continue;
                this.visited.add(id);
                const tag = this.entities.get(id);
                if (!tag || (!this.managed.has(id) && !this.allowed.has((0, model_js_1.entityIdent)(tag))))
                    continue;
                for (const parent of (0, model_js_1.referenceIds)((0, model_js_1.attr)(tag, 'logseq.property.class/extends')))
                    if (!this.visited.has(parent))
                        pending.add(parent);
            }
        }
        return this.context();
    }
    context() { return { idents: [...this.idents], entities: this.entities, issues: [...this.issues] }; }
}
exports.StructuralTagResolver = StructuralTagResolver;

}, {"../config/native-controls.js":"config/native-controls.js","./model.js":"src/model.js"}],
"config/native-controls.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT = exports.DEFAULT_NATIVE_STRUCTURAL_TAGS = void 0;
/** Exact structural tag identities, not visible names or wildcard patterns.
 * This list relaxes tag membership only. Every resolved definition's own fields
 * and parents are still checked, and unrelated stored properties stay blockers.
 * The UI override is stored locally in plugin settings, not in the graph.
 */
exports.DEFAULT_NATIVE_STRUCTURAL_TAGS = Object.freeze([
    'logseq.class/Page',
    'logseq.class/Root'
]);
exports.DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT = exports.DEFAULT_NATIVE_STRUCTURAL_TAGS.join('\n');

}, {}],
"src/native-diagnostics.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NATIVE_HOST = void 0;
exports.diagnosticLabels = diagnosticLabels;
exports.inspectNativeSurface = inspectNativeSurface;
exports.enrichIdentityReasons = enrichIdentityReasons;
exports.reasonText = reasonText;
exports.formatNativeDiagnostics = formatNativeDiagnostics;
/** On-demand, read-only evidence for the existing native-control safeguard.
 * Reports identities/reason codes only: never node titles, values or DOM text.
 * This module does not grant permission to hide anything.
 */
const model_js_1 = require("./model.js");
const native_properties_js_1 = require("./native-properties.js");
exports.NATIVE_HOST = '.ls-block[blockid],.ls-block[originalblockid]';
const ROW = '.property-pair,.bottom-property-pill';
const OWN = (host, node) => node.closest(exports.NATIVE_HOST) === host && !node.closest('.ll-outline-controls');
function diagnosticLabels(inv, properties) {
    const title = model_js_1.entityTitle;
    const counts = new Map();
    for (const p of properties) {
        const t = title(p);
        counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return new Map([...inv.properties].filter(([, p]) => counts.get(title(p)) === 1).map(([k, p]) => [title(p), k]));
}
function inspectNativeSurface(state, labels, settings) {
    const { host } = state, fields = new Set(state.model.all.map(p => p.key));
    const rows = [];
    for (const row of host.querySelectorAll(ROW)) {
        if (!OWN(host, row) || row.matches('.hidden-properties-toggle-row,' + native_properties_js_1.NATIVE_TOGGLE))
            continue;
        const title = row.getAttribute('data-property-title') || row.querySelector('.property-key-inner .property-k,.property-k')?.textContent?.trim();
        const key = labels.get(title), managed = fields.has(key);
        rows.push({ managed, reason: managed ? 'managed' : key ? 'outside-current-type' : title ? 'unresolved-or-ambiguous-label' : 'no-recognized-key',
            lecturerSuppressed: row.classList.contains('ll-outline-native-duplicate') });
    }
    const disclosure = (0, native_properties_js_1.nativeDisclosure)(host, exports.NATIVE_HOST);
    // If the native DOM has a definite state, it is authoritative just as in hideDuplicates.
    const requested = typeof disclosure === 'boolean' ? disclosure : state.requested;
    const scope = state.scope ?? { lecturerOnly: false, reasons: [{ code: 'inventory-unavailable' }] };
    const gate = (0, native_properties_js_1.assessNativeControls)({ enabled: settings.compactNativeControls !== false, lecturerOnly: scope.lecturerOnly,
        manual: state.native, disclosure, requested, foreignRows: rows.some(r => !r.managed) });
    const controls = [];
    for (const control of host.querySelectorAll('.hidden-properties-toggle-row,' + native_properties_js_1.NATIVE_TOGGLE + ',.ls-new-property')) {
        if (!OWN(host, control))
            continue;
        // One visible disclosure control can match both its row and its button.
        // Report its row only; a hidden child still records the parent's suppression below.
        if (!control.matches('.hidden-properties-toggle-row') && control.closest('.hidden-properties-toggle-row'))
            continue;
        const add = control.matches('.ls-new-property');
        const recognized = !add || (0, native_properties_js_1.nativeAddControl)(control) || Boolean((0, native_properties_js_1.nativeToggle)(control.querySelector('button')));
        const editable = Boolean(control.querySelector('input,textarea,[contenteditable=true],.property-pair'));
        const focused = control.contains(host.ownerDocument.activeElement);
        const extra = [];
        if (!recognized)
            extra.push({ code: 'control-unrecognized' });
        if (editable)
            extra.push({ code: 'control-editing' });
        if (focused)
            extra.push({ code: 'control-focused' });
        const suppressedAncestor = control.closest('.ll-outline-native-redundant');
        const suppressed = Boolean(suppressedAncestor && OWN(host, suppressedAncestor));
        controls.push({ kind: add ? ((0, native_properties_js_1.nativeAddControl)(control) ? 'add-property' : recognized ? 'hidden-properties' : 'unrecognized-add-area') : 'hidden-properties',
            recognized, editable, focused, lecturerSuppressed: suppressed, eligibleForSuppression: gate.hide && recognized && !editable && !focused,
            reasons: [...gate.reasons, ...extra] });
    }
    return { uuid: state.uuid, scope, disclosure: disclosure === undefined ? 'not-found' : disclosure === null ? 'unknown' : disclosure ? 'expanded' : 'collapsed',
        manualNative: Boolean(state.native), requestedNative: Boolean(requested), rows, controls, reasons: gate.reasons,
        notObserved: controls.length === 0 };
}
function enrichIdentityReasons(reasons, entities) {
    return reasons.map(reason => {
        const r = { ...reason };
        // Only idents leave this resolver, never entity titles or field values.
        if (Number.isInteger(r.entityId)) {
            const ident = (0, model_js_1.entityIdent)(entities.get(r.entityId));
            if (ident)
                r.ident = ident;
        }
        if (Number.isInteger(r.ownerId)) {
            const ident = (0, model_js_1.entityIdent)(entities.get(r.ownerId));
            if (ident)
                r.ownerIdent = ident;
        }
        return r;
    });
}
function safe(s) { return String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ').slice(0, 240); }
function ref(r) { return r.ident ? safe(r.ident) : `entity #${r.entityId} (identifier unavailable)`; }
function reasonText(r) {
    switch (r.code) {
        case 'structural-allowlist-invalid': return 'Structural-tag list is invalid; native access retained. Use exact logseq.class/... identifiers.';
        case 'structural-lookup-limit': return 'Structural-tag lookup limit reached; unresolved definitions keep native access available.';
        case 'structural-lookup-failed': return 'Structural-tag definitions could not be read; native access retained.';
        case 'structural-references-unknown': return `Unrecognized field/parent reference format on structural tag: ${ref(r)}. Native access retained.`;
        case 'structural-tag-property': return `Non-Lecturer or unresolved field on an allowlisted structural tag: ${ref(r)} (owner ${r.ownerIdent ? safe(r.ownerIdent) : 'entity #' + r.ownerId}).`;
        case 'allowed-structural-tag': return `Recognized structural tag: ${ref(r)}${r.ownerIdent ? ' (parent of ' + safe(r.ownerIdent) + ')' : ''}; its fields and parents are still checked.`;
        case 'node-unavailable': return 'Node could not be read.';
        case 'inventory-unavailable': return 'Complete Lecturer inventory is unavailable.';
        case 'linked-node': return 'Linked-node property surface; native access retained.';
        case 'no-recognized-tags': return 'No directly assigned Lecturer tag available for Lecturer-only verification.';
        case 'unmanaged-tag': return `${r.ident?.startsWith('logseq.class/') ? 'Unclassified built-in tag' : 'Unmanaged or unresolved tag'}: ${ref(r)}.`;
        case 'unmanaged-parent-tag': return `Unmanaged or unresolved parent tag: ${ref(r)} (referenced by ${r.ownerIdent ? safe(r.ownerIdent) : 'entity #' + r.ownerId}).`;
        case 'unmanaged-tag-property': return `Non-Lecturer or unresolved field on a managed tag: ${ref(r)} (owner ${r.ownerIdent ? safe(r.ownerIdent) : 'entity #' + r.ownerId}).`;
        case 'unclassified-attribute': return `${r.attribute?.startsWith('logseq.property/') ? 'Unclassified built-in attribute' : 'Unclassified property/attribute'}: ${safe(r.attribute)} (value omitted).`;
        case 'compaction-disabled': return 'Hide redundant native property controls is switched off.';
        case 'not-lecturer-only': return 'Lecturer-only ownership could not be established; see scope evidence.';
        case 'unrecognized-rows': return 'Unrecognized, ambiguous or out-of-type native property rows remain.';
        case 'native-fields-requested': return 'Native fields explicitly enabled in the Lecturer menu.';
        case 'native-expanded': return 'Native properties explicitly expanded.';
        case 'disclosure-unknown': return 'Native disclosure state could not be recognized.';
        case 'native-reveal-requested': return 'Native reveal requested; disclosure markup is currently absent.';
        case 'control-unrecognized': return 'Control markup/plus glyph is not recognized safely.';
        case 'control-editing': return 'Control contains an active input or property row.';
        case 'control-focused': return 'Control currently contains keyboard focus.';
        default: return 'Unclassified diagnostic reason: ' + safe(r.code) + '.';
    }
}
function formatNativeDiagnostics(result) {
    const lines = ['Native controls diagnostics (read-only)', `Captured: ${safe(result.capturedAt)}`,
        `Lecturer: ${safe(result.build?.version || 'unknown')} / build ${safe(result.build?.fingerprint || 'unknown')} / ${safe(result.build?.entry || 'unknown entry')}`,
        'Scope: mounted Lecturer surfaces only. Report excludes authored text, property values, graph path, raw DOM and theme CSS.',
        'Identifiers may contain user-chosen names. Review before sharing. Diagnostics do not change the active policy.'];
    for (const note of result.notes ?? [])
        lines.push('NOTE: ' + safe(note));
    if (!result.nodes.length)
        lines.push('No mounted Lecturer surface was inspected. No conclusion about native controls on other pages.');
    for (const [i, node] of result.nodes.entries()) {
        lines.push('', `Surface ${i + 1}: node ${safe(node.uuid)}`, `  Native disclosure: ${node.disclosure}; Lecturer Native fields: ${node.manualNative ? 'enabled' : 'disabled'}.`, `  Scope: ${node.scope.lecturerOnly ? 'Lecturer-only verified' : 'native access retained conservatively'}.`);
        if (node.scope.structural) {
            lines.push('  Structural-tag allowlist: ' + (node.scope.structural.configured.map(safe).join(', ') || '(empty; strict classification)') + '.');
            for (const r of node.scope.structural.recognized)
                lines.push('    - ' + reasonText(r));
        }
        for (const r of node.scope.reasons)
            lines.push('    - ' + reasonText(r));
        for (const r of node.reasons)
            if (r.code !== 'not-lecturer-only')
                lines.push('  Reason: ' + reasonText(r));
        const unresolved = node.rows.filter(r => !r.managed);
        lines.push(`  Property rows: ${node.rows.filter(r => r.managed).length} recognized Lecturer; ${unresolved.length} unrecognized/out-of-type.`);
        if (unresolved.length)
            for (const reason of ['no-recognized-key', 'unresolved-or-ambiguous-label', 'outside-current-type']) {
                const n = unresolved.filter(r => r.reason === reason).length;
                if (n)
                    lines.push(`    - ${n} row(s): ${reason}; row text/values omitted.`);
            }
        if (node.notObserved)
            lines.push('  No recognized lower-control selector matches. Controls may be absent or use different markup; the title-hover action is outside this inspection.');
        for (const c of node.controls) {
            lines.push(`  ${c.kind}: ${c.lecturerSuppressed ? 'suppressed by Lecturer' : 'not suppressed by Lecturer'}.`);
            for (const r of c.reasons.filter(r => ['control-unrecognized', 'control-editing', 'control-focused'].includes(r.code)))
                lines.push('    - ' + reasonText(r));
            if (c.lecturerSuppressed !== c.eligibleForSuppression)
                lines.push('    - Rendered state differs from the current safeguard decision; refresh may be pending. No repair was attempted.');
        }
    }
    lines.push('', 'Title-hover Set property is outside Lecturer suppression and is not modified by this diagnostic.', 'Snapshot only; themes and other plugins can change visibility independently. No graph writes, UI toggles or fixes were performed.');
    return lines.join('\n');
}

}, {"./model.js":"src/model.js","./native-properties.js":"src/native-properties.js"}],
"src/native-properties.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NATIVE_TOGGLE = void 0;
exports.nativeToggle = nativeToggle;
exports.nativeAddControl = nativeAddControl;
exports.nativeDisclosure = nativeDisclosure;
exports.nativeFieldsVisible = nativeFieldsVisible;
exports.assessLecturerOnlyNode = assessLecturerOnlyNode;
exports.lecturerOnlyNode = lecturerOnlyNode;
exports.assessNativeControls = assessNativeControls;
exports.hideNativeControls = hideNativeControls;
const model_js_1 = require("./model.js");
/** Native property disclosure is owned by Logseq, not Lecturer. Match structure
 * and icons, never translated Show/Collapse labels. Unknown/ambiguous markup
 * fails open: keep native rows usable instead of suppressing their only editor.
 */
exports.NATIVE_TOGGLE = '.hidden-properties-toggle-key,.bottom-property-hidden-toggle-btn';
const UP = '.ti-chevron-up,.tabler-icon-chevron-up,.icon-tabler-chevron-up,.lucide-chevron-up,.icon-chevron-up,[data-icon="chevron-up"]';
const DOWN = '.ti-chevron-down,.tabler-icon-chevron-down,.icon-tabler-chevron-down,.lucide-chevron-down,.icon-chevron-down,[data-icon="chevron-down"]';
const ICON_BUTTON = '.ls-new-property .bottom-property-add-btn';
const PLUS = '.ti-plus,.tabler-icon-plus,.icon-tabler-plus,.lucide-plus,.icon-plus,[data-icon="plus"]';
function nativeToggle(target) {
    const toggle = target?.closest?.(exports.NATIVE_TOGGLE);
    if (toggle)
        return toggle;
    const iconButton = target?.closest?.(ICON_BUTTON);
    return iconButton?.querySelector(UP + ',' + DOWN) ? iconButton : null;
}
function nativeAddControl(control) {
    // The same bottom-property-add-btn class is also used for icon-only disclosure.
    // Require its plus glyph, not a translated label or a generic button class.
    return control.matches?.('.ls-new-property') && Boolean(control.querySelector('button.jtrigger,button.bottom-property-add-btn')) && Boolean(control.querySelector(PLUS));
}
function nativeDisclosure(host, hostSelector) {
    const owned = n => n.closest(hostSelector) === host;
    const toggles = [...host.querySelectorAll(exports.NATIVE_TOGGLE + ',' + ICON_BUTTON)].filter(n => owned(n) && nativeToggle(n) === n);
    if (!toggles.length)
        return undefined;
    let unknown = false;
    for (const toggle of toggles) {
        const expanded = toggle.getAttribute('aria-expanded');
        if (expanded === 'true')
            return true;
        if (expanded === 'false')
            continue;
        const data = toggle.getAttribute('data-state');
        if (data === 'open')
            return true;
        if (data === 'closed')
            continue;
        if (toggle.querySelector(UP))
            return true;
        if (toggle.querySelector(DOWN))
            continue;
        // Current full-width rows place the expanded properties panel directly
        // after the native toggle row, and remove it on collapse.
        const row = toggle.closest('.hidden-properties-toggle-row');
        if (row && owned(row)) {
            const next = row.nextElementSibling;
            if (next?.matches('.properties-panel'))
                return true;
            if (next === null || next?.matches('.ls-new-property,.ls-property-add'))
                continue;
        }
        unknown = true;
    }
    return unknown ? null : false;
}
function nativeFieldsVisible({ manual = false, disclosure = undefined, requested = false } = {}) {
    return manual || disclosure === true || disclosure === null || disclosure === undefined && requested;
}
/** Conservative scope check. No name/prefix matching: use actual definition
 * identities. Unknown properties/tags keep native entry points available.
 * Missing values on a foreign field or an inherited foreign field also count.
 */
/** Exact structural-tag exceptions are supplied by a fresh resolver. A listed
 * tag is not an opaque safe subtree: inherited fields and parents still count.
 * Without a resolved context this preserves the strict historical policy.
 */
function assessLecturerOnlyNode(node, inv) {
    const reasons = [], structural = [];
    const add = (code, details = {}) => reasons.push({ code, ...details });
    if (!node) {
        add('node-unavailable');
        return { lecturerOnly: false, reasons };
    }
    if (!inv?.tags?.size || !inv?.properties) {
        add('inventory-unavailable');
        return { lecturerOnly: false, reasons };
    }
    if ((0, model_js_1.attr)(node, 'block/link'))
        add('linked-node');
    const tags = (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags'));
    const managedTags = new Map([...inv.tags.values()].map(t => [(0, model_js_1.entityId)(t), t]));
    const managedProperties = new Set([...inv.properties.values()].map(model_js_1.entityId));
    const managedIdents = new Set([...inv.properties.values()].map(model_js_1.entityIdent));
    const context = inv.structuralContext;
    const allowed = new Set(context?.idents ?? []);
    for (const issue of context?.issues ?? [])
        add(issue.code);
    // An allowlisted built-in tag alone never turns an ordinary page into a
    // Lecturer-only node. At least one actual managed tag is still necessary.
    if (!tags.some(id => managedTags.has(id)))
        add('no-recognized-tags');
    const visited = new Set();
    const visit = (id, ownerId) => {
        if (visited.has(id))
            return;
        visited.add(id);
        let tag = managedTags.get(id), isStructural = false;
        if (!tag) {
            const candidate = context?.entities?.get(id), ident = (0, model_js_1.entityIdent)(candidate);
            if (candidate && (0, model_js_1.entityId)(candidate) === id && allowed.has(ident)) {
                tag = candidate;
                isStructural = true;
                structural.push({ code: 'allowed-structural-tag', entityId: id, ident, ...(ownerId === undefined ? {} : { ownerId }) });
            }
            else {
                add(ownerId === undefined ? 'unmanaged-tag' : 'unmanaged-parent-tag', { entityId: id, ...(ownerId === undefined ? {} : { ownerId }) });
                return;
            }
        }
        for (const key of ['logseq.property.class/properties', 'logseq.property.class/extends']) {
            const value = (0, model_js_1.attr)(tag, key);
            // A malformed reference list must not be interpreted as an empty schema.
            const items = Array.isArray(value) ? value : value == null ? [] : [value];
            if (isStructural && items.some(v => !Number.isInteger((0, model_js_1.entityId)(v))))
                add('structural-references-unknown', { entityId: id, attribute: key });
        }
        for (const propertyId of (0, model_js_1.referenceIds)((0, model_js_1.attr)(tag, 'logseq.property.class/properties')))
            if (!managedProperties.has(propertyId))
                add(isStructural ? 'structural-tag-property' : 'unmanaged-tag-property', { entityId: propertyId, ownerId: id });
        for (const parentId of (0, model_js_1.referenceIds)((0, model_js_1.attr)(tag, 'logseq.property.class/extends')))
            visit(parentId, id);
    };
    // Preserve direct-tag evidence before checking managed fields/parents.
    for (const id of tags)
        if (!managedTags.has(id))
            visit(id);
    for (const id of tags)
        if (managedTags.has(id))
            visit(id);
    for (const rawKey of Object.keys(node)) {
        const key = rawKey.replace(/^:/, '');
        if (managedIdents.has(key))
            continue;
        if (key.includes('/') && !key.startsWith('block/') && !key.startsWith('db/'))
            add('unclassified-attribute', { attribute: key });
    }
    const result = { lecturerOnly: reasons.length === 0, reasons };
    if (context)
        result.structural = { configured: [...allowed], recognized: structural };
    return result;
}
function lecturerOnlyNode(node, inv) { return assessLecturerOnlyNode(node, inv).lecturerOnly; }
/** Reasons explain the existing global gate. Individual buttons also check
 * recognition, editing and focus. No translated label matching is introduced.
 */
function assessNativeControls({ enabled = true, lecturerOnly = false, manual = false, disclosure = undefined, requested = false, foreignRows = false } = {}) {
    const reasons = [];
    if (!enabled)
        reasons.push({ code: 'compaction-disabled' });
    if (!lecturerOnly)
        reasons.push({ code: 'not-lecturer-only' });
    if (foreignRows)
        reasons.push({ code: 'unrecognized-rows' });
    if (manual)
        reasons.push({ code: 'native-fields-requested' });
    if (disclosure === true)
        reasons.push({ code: 'native-expanded' });
    if (disclosure === null)
        reasons.push({ code: 'disclosure-unknown' });
    if (disclosure === undefined && requested)
        reasons.push({ code: 'native-reveal-requested' });
    return { hide: reasons.length === 0, reasons };
}
function hideNativeControls({ enabled = true, lecturerOnly = false, manual = false, disclosure = undefined, requested = false, foreignRows = false } = {}) {
    return enabled && lecturerOnly && !foreignRows && !nativeFieldsVisible({ manual, disclosure, requested });
}

}, {"./model.js":"src/model.js"}],
"src/default-settings.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DefaultSettings = exports.DEFAULT_REFERENCE = void 0;
exports.configurableDefault = configurableDefault;
exports.validateDefaultValue = validateDefaultValue;
exports.validateDefaultSettings = validateDefaultSettings;
exports.resolvedDefaults = resolvedDefaults;
exports.nativeDefaultOverride = nativeDefaultOverride;
exports.setExplicitNativeDefault = setExplicitNativeDefault;
/** Graph-scoped authoring preferences. These are initial values, not export
 * inheritance and not a backfill. Stable keys/choice keys only; never local IDs.
 */
const model_js_1 = require("./model.js");
const publication_metadata_js_1 = require("./publication-metadata.js");
const authoring_contract_js_1 = require("./authoring-contract.js");
exports.DEFAULT_REFERENCE = 'logseq.property/default-value';
function configurableDefault(p) {
    return p && !p.deprecated && p.key !== 'block_type' && p.type !== 'node' &&
        (Boolean(p.choices) || p.cardinality === 'one' && ['default', 'number', 'checkbox', 'url', 'date'].includes(p.type));
}
function validateDefaultValue(p, value) {
    if (value === null)
        return;
    (0, authoring_contract_js_1.validateAuthoringValue)(p, value);
    if (!configurableDefault(p))
        throw new Error(`A start value is not supported for ${p?.label ?? 'this field'}.`);
    if (p.choices) {
        const values = p.cardinality === 'many' ? value : [value];
        if (!Array.isArray(values) || !values.length || new Set(values).size !== values.length || values.some(k => !p.choices.some(c => c.key === k)))
            throw new Error(`Choose a valid start value for ${p.label}. Use No start value instead of an empty list.`);
    }
    else if (p.type === 'number') {
        if (typeof value !== 'number' || !Number.isFinite(value) || p.integer && !Number.isInteger(value) || p.min != null && value < p.min || p.max != null && value > p.max)
            throw new Error(`Invalid numeric start value for ${p.label}.`);
    }
    else if (p.type === 'checkbox') {
        if (typeof value !== 'boolean')
            throw new Error(`Expected Yes or No for ${p.label}.`);
    }
    else {
        if (typeof value !== 'string' || !value.trim())
            throw new Error(`Enter a nonempty start value for ${p.label}.`);
        if (p.type === 'date')
            (0, publication_metadata_js_1.isoDate)(value);
        if (p.type === 'url') {
            let url;
            try {
                url = new URL(value);
            }
            catch {
                throw new Error(`Enter an absolute URL for ${p.label}.`);
            }
            if (!['http:', 'https:'].includes(url.protocol))
                throw new Error(`Use an http(s) URL for ${p.label}.`);
        }
    }
}
function validateDefaultSettings(schema, input = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input))
        throw new Error('Start values must be an object keyed by tag.');
    const out = {};
    for (const [key, fields] of Object.entries(input)) {
        const tag = schema.tags.find(t => t.key === key);
        if (!tag || tag.abstract)
            throw new Error(`Unknown or abstract tag in start values: ${key}`);
        if (!fields || typeof fields !== 'object' || Array.isArray(fields))
            throw new Error(`Start values for ${key} must be an object.`);
        const allowed = new Set((0, model_js_1.inheritedPropertyKeys)(schema, [key]));
        out[key] = {};
        for (const [name, value] of Object.entries(fields)) {
            const p = schema.properties.find(p => p.key === name);
            if (!allowed.has(name) || !configurableDefault(p))
                throw new Error(`Property ${name} is not configurable on ${tag.name}.`);
            validateDefaultValue(p, value);
            out[key][name] = structuredClone(value);
        }
        if (!Object.keys(out[key]).length)
            delete out[key];
    }
    return out;
}
function resolvedDefaults(schema, keys, overrides = {}) {
    const prefs = validateDefaultSettings(schema, overrides), included = new Set();
    const byKey = new Map(schema.tags.map(t => [t.key, t]));
    function add(key) { if (included.has(key))
        return; const t = byKey.get(key); if (!t)
        return; included.add(key); for (const p of t.parents)
        add(p); }
    keys.forEach(add);
    const result = new Map();
    for (const t of (0, model_js_1.topologicalTags)(schema.tags))
        if (included.has(t.key)) {
            for (const [key, value] of Object.entries(t.defaults ?? {}))
                result.set(key, { value, explicit: false, tag: t.key });
            for (const [key, value] of Object.entries(prefs[t.key] ?? {}))
                result.set(key, { value, explicit: true, tag: t.key });
        }
    return result;
}
/** Only Structure currently has a native default. It must match an explicit
 * setting, because Logseq may materialize it BEFORE the plugin sees the tag.
 * An absent override means preserve Logseq's own user customization.
 */
function nativeDefaultOverride(schema, settings, p) {
    const values = validateDefaultSettings(schema, settings);
    for (const tag of schema.tags)
        if (p.nativeDefaultChoice && Object.hasOwn(values[tag.key] ?? {}, p.key))
            return { explicit: true, value: values[tag.key][p.key] };
    return { explicit: false };
}
async function setExplicitNativeDefault(gateway, session, property, spec, value, inv) {
    const before = await gateway.byUuid((0, model_js_1.entityUuid)(property));
    (0, model_js_1.assertOwned)(before, 'property');
    const original = (0, model_js_1.referenceIds)((0, model_js_1.attr)(before, exports.DEFAULT_REFERENCE));
    let desired = [];
    if (value !== null) {
        const choice = spec.choices.find(c => c.key === value), node = choice && inv.choices.get(choice.uuid);
        if (!node)
            throw new Error(`Install choices for ${spec.label} before saving its start value.`);
        desired = [(0, model_js_1.entityId)(node)];
    }
    if (JSON.stringify(original) !== JSON.stringify(desired)) {
        if (desired.length)
            await session.write(() => gateway.setDefinitionReference(before, exports.DEFAULT_REFERENCE, desired[0]));
        else
            await session.write(() => gateway.clearDefinitionReference(before, exports.DEFAULT_REFERENCE));
    }
    const after = await gateway.byUuid((0, model_js_1.entityUuid)(before));
    if ((0, model_js_1.entityId)(after) !== (0, model_js_1.entityId)(before) || (0, model_js_1.entityIdent)(after) !== (0, model_js_1.entityIdent)(before) || JSON.stringify((0, model_js_1.referenceIds)((0, model_js_1.attr)(after, exports.DEFAULT_REFERENCE))) !== JSON.stringify(desired))
        throw new Error(`Native start value read-back failed for ${spec.label}.`);
}
class DefaultSettings {
    constructor({ schema, gateway, installer, store, getRuntime, onMessage = () => { } }) { Object.assign(this, { schema, gateway, installer, store, getRuntime, onMessage }); }
    get(token) { return validateDefaultSettings(this.schema, this.store.get(token)?.authoringDefaults ?? {}); }
    async save(token, settings) {
        const validated = validateDefaultSettings(this.schema, settings);
        return this.installer.exclusive(async () => {
            const session = await this.installer.session();
            if (session.token !== token)
                throw new Error('Graph changed. Reload Start values before saving.');
            const inv = await this.getRuntime(), old = this.get(token);
            // Validate every needed choice before any native definition is changed.
            const changes = [];
            for (const p of this.schema.properties.filter(p => p.nativeDefaultChoice)) {
                const next = nativeDefaultOverride(this.schema, validated, p), previous = nativeDefaultOverride(this.schema, old, p);
                if (!next.explicit && !previous.explicit)
                    continue;
                const value = next.explicit ? next.value : p.nativeDefaultChoice, property = inv.properties.get(p.key);
                if (!property)
                    throw new Error(`Install ${p.label} before configuring start values.`);
                if (value !== null && !inv.choices.has(p.choices.find(c => c.key === value)?.uuid))
                    throw new Error(`Install choices for ${p.label} first.`);
                changes.push({ p, property, value });
            }
            // Explicit action: changes graph-native default metadata, NEVER existing
            // content values. If a later write fails the report names that partial step.
            for (const { p, property, value } of changes) {
                this.onMessage(`Set native start value: ${p.label} -> ${value ?? 'none'}`);
                await setExplicitNativeDefault(this.gateway, session, property, p, value, inv);
            }
            await session.check();
            await this.store.set(token, { ...this.store.get(token), authoringDefaults: validated });
            this.onMessage('Start values saved for this graph. Existing content was not changed.');
            return validated;
        });
    }
}
exports.DefaultSettings = DefaultSettings;

}, {"./model.js":"src/model.js","./publication-metadata.js":"src/publication-metadata.js","./authoring-contract.js":"src/authoring-contract.js"}],
"src/publication-metadata.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isoDate = isoDate;
exports.resolvedDateMode = resolvedDateMode;
exports.generationDay = generationDay;
exports.resolveDateLabel = resolveDateLabel;
/** Pure export helper. Call with one shared generation timestamp per export job.
 * This does not write today's date into the graph or patch an external exporter.
 */
function isoDate(value) {
    const input = String(value ?? '');
    const m = /^(\d{4})-?(\d{2})-?(\d{2})$/.exec(input);
    if (!m)
        throw new Error('Enter a date as YYYY-MM-DD.');
    const [y, mo, d] = m.slice(1).map(Number), dt = new Date(Date.UTC(y, mo - 1, d));
    if (y < 1000 || dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d)
        throw new Error('Invalid calendar date.');
    return `${m[1]}-${m[2]}-${m[3]}`;
}
function resolvedDateMode(values) {
    if (values.date_mode != null && values.date_mode !== '')
        return values.date_mode;
    if (typeof values.date_label === 'string' && values.date_label.trim())
        return 'custom';
    if (values.publication_date)
        return 'fixed';
    return 'generation';
}
function generationDay(instant, timeZone) {
    const date = instant instanceof Date ? instant : new Date(instant);
    if (!Number.isFinite(date.getTime()))
        throw new Error('A valid generation timestamp is required.');
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    const part = t => parts.find(p => p.type === t).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
}
function resolveDateLabel(values, { generatedAt, timeZone = 'UTC' } = {}) {
    const mode = resolvedDateMode(values);
    if (mode === 'none')
        return '';
    if (mode === 'custom')
        return String(values.date_label ?? '');
    if (mode === 'fixed')
        return isoDate(values.publication_date);
    if (mode === 'generation') {
        if (generatedAt == null)
            throw new Error('Generation date requires an explicit export timestamp.');
        return generationDay(generatedAt, timeZone);
    }
    throw new Error(`Unsupported date source: ${mode}`);
}

}, {}],
"src/defaults-ui.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DefaultsUI = void 0;
const property_glyph_js_1 = require("./property-glyph.js");
const property_help_js_1 = require("./property-help.js");
/** Framework-free editor for graph-scoped start values. No graph write on render. */
const model_js_1 = require("./model.js");
const field_ui_js_1 = require("./field-ui.js");
const default_settings_js_1 = require("./default-settings.js");
const el = (tag, text) => { const n = document.createElement(tag); if (text != null)
    n.textContent = text; return n; };
class DefaultsUI {
    constructor({ schema, service, gateway, onMessage, onSaved }) { Object.assign(this, { schema, service, gateway, onMessage, onSaved }); this.inputs = []; this.draft = {}; this.token = null; this.dirty = false; }
    async load({ discard = false } = {}) {
        const token = await this.gateway.graphToken();
        if (this.dirty && !discard && token === this.token) {
            this.status('Unsaved start values are retained. Save or reload them explicitly.');
            return;
        }
        if (this.dirty && token !== this.token)
            this.onMessage('Unsaved start-value preferences were not applied: the graph changed.');
        this.token = token;
        this.draft = this.service.get(token);
        this.dirty = false;
        const select = document.getElementById('defaults-tag'), selected = select.value || 'publication';
        select.replaceChildren();
        // Group content types by family (the name before the first dot) so related types stay together.
        const groups = new Map();
        for (const t of this.schema.tags.filter(t => !t.abstract && !t.legacy && (0, model_js_1.inheritedPropertyKeys)(this.schema, [t.key]).some(k => (0, default_settings_js_1.configurableDefault)(this.schema.properties.find(p => p.key === k))))) {
            const family = t.name.includes('.') ? t.name.split('.')[0] : 'Content';
            if (!groups.has(family))
                groups.set(family, []);
            groups.get(family).push(t);
        }
        for (const [family, tags] of groups) {
            const group = document.createElement('optgroup');
            group.label = family;
            for (const t of tags)
                group.append(new Option(t.name, t.key));
            select.append(group);
        }
        select.value = selected;
        this.render();
        this.applyFilter();
        this.status('Settings apply to this graph on this plugin installation. Existing content is not backfilled.');
    }
    status(text) { const node = document.getElementById('defaults-status'); node.textContent = text; node.hidden = false; node.classList.remove('failed'); }
    collect() {
        if (!this.tag)
            return;
        const fields = {};
        for (const { spec, mode, read } of this.inputs) {
            if (mode.value === 'source')
                continue;
            const value = mode.value === 'none' ? null : read();
            (0, default_settings_js_1.validateDefaultValue)(spec, value);
            fields[spec.key] = value;
        }
        if (Object.keys(fields).length)
            this.draft[this.tag] = fields;
        else
            delete this.draft[this.tag];
    }
    render() {
        const root = document.getElementById('defaults-fields');
        root.replaceChildren();
        this.inputs = [];
        this.tag = document.getElementById('defaults-tag').value;
        const effective = (0, default_settings_js_1.resolvedDefaults)(this.schema, [this.tag], this.draft);
        const sourcePrefs = structuredClone(this.draft);
        delete sourcePrefs[this.tag];
        const inherited = (0, default_settings_js_1.resolvedDefaults)(this.schema, [this.tag], sourcePrefs);
        for (const spec of (0, field_ui_js_1.orderedFields)(this.schema, (0, model_js_1.inheritedPropertyKeys)(this.schema, [this.tag])).filter(default_settings_js_1.configurableDefault)) {
            const row = el('div');
            row.className = 'default-row';
            row.dataset.defaultField = spec.key;
            const label = el('label'), mode = el('select');
            (0, property_glyph_js_1.labelWithGlyph)(label, spec, spec.label);
            mode.id = 'default-mode-' + spec.key;
            label.htmlFor = mode.id;
            mode.setAttribute('aria-label', `${spec.label} default policy`);
            for (const [value, text] of [['source', 'Use configured / inherited start value'], ['none', 'No start value'], ['value', 'Custom start value']])
                mode.append(new Option(text, value));
            const own = this.draft[this.tag] ?? {};
            mode.value = Object.hasOwn(own, spec.key) ? own[spec.key] === null ? 'none' : 'value' : 'source';
            const values = el('div');
            values.className = 'default-value';
            let input, read;
            const value = effective.get(spec.key)?.value;
            if (spec.choices) {
                input = el('select');
                input.multiple = spec.cardinality === 'many';
                if (!input.multiple)
                    input.append(new Option('Choose...', ''));
                const context = Object.fromEntries([...effective].map(([key, v]) => [key, v.value]));
                context.block_type = this.tag;
                for (const c of (0, field_ui_js_1.availableChoices)(spec, context, value)) {
                    const o = new Option(c.label, c.key);
                    o.selected = Array.isArray(value) ? value.includes(c.key) : value === c.key;
                    input.append(o);
                }
                read = () => input.multiple ? [...input.selectedOptions].map(o => o.value) : input.value;
            }
            else if (spec.type === 'checkbox') {
                input = el('select');
                input.append(new Option('Choose...', ''), new Option('Yes', 'true'), new Option('No', 'false'));
                input.value = value == null ? '' : String(value);
                read = () => { if (!input.value)
                    throw new Error(`Choose Yes or No for ${spec.label}.`); return input.value === 'true'; };
            }
            else {
                input = el(spec.ui?.multiline ? 'textarea' : 'input');
                if (!spec.ui?.multiline)
                    input.type = spec.type === 'number' ? 'number' : spec.type === 'date' ? 'date' : spec.type === 'url' ? 'url' : 'text';
                input.value = value ?? '';
                if (spec.type === 'number') {
                    input.step = spec.integer ? '1' : 'any';
                    if (spec.min != null)
                        input.min = spec.min;
                    if (spec.max != null)
                        input.max = spec.max;
                }
                read = () => { if (spec.type === 'number') {
                    if (!input.value.trim())
                        throw new Error(`Enter a number for ${spec.label}.`);
                    return Number(input.value);
                } return input.value; };
            }
            input.id = 'default-value-' + spec.key;
            input.setAttribute('aria-label', `${spec.label} start value`);
            values.append(input);
            (0, property_help_js_1.appendPropertyHelp)(row, spec, { value, control: input, anchor: mode });
            const hint = el('p');
            hint.className = 'muted';
            const inheritedValue = inherited.get(spec.key)?.value;
            const format = v => v == null ? 'none' : Array.isArray(v) ? v.map(format).join(' + ') : spec.choices?.find(c => c.key === v)?.label ?? String(v);
            hint.textContent = `Configured / inherited: ${format(inheritedValue)}. ${spec.nativeDefaultChoice ? 'An explicit value also updates the native default. The configured/inherited policy preserves an existing custom native default.' : ''}`;
            const show = () => { values.hidden = mode.value !== 'value'; };
            show();
            mode.addEventListener('change', () => { show(); this.dirty = true; this.status('Unsaved start-value preferences.'); });
            input.addEventListener('input', () => { this.dirty = true; this.status('Unsaved start-value preferences.'); });
            input.addEventListener('change', () => { this.dirty = true; });
            row.append(label, mode, values, hint);
            root.append(row);
            this.inputs.push({ spec, mode, read, row });
            mode.addEventListener('change', () => this.applyFilter());
        }
    }
    /** Optionally show only fields whose policy differs from the configured / inherited start value. */
    filter(onlySet) { this.onlySet = Boolean(onlySet); this.applyFilter(); }
    applyFilter() {
        let shown = 0;
        for (const { mode, row } of this.inputs) {
            const hide = Boolean(this.onlySet) && mode.value === 'source';
            row.hidden = hide;
            if (!hide)
                shown++;
        }
        const empty = document.getElementById('defaults-empty');
        if (empty)
            empty.hidden = !(this.onlySet && shown === 0);
    }
    changeTag(previous) { try {
        this.collect();
        this.render();
        this.applyFilter();
    }
    catch (error) {
        document.getElementById('defaults-tag').value = previous;
        throw error;
    } }
    async save() { this.collect(); if (!this.token)
        throw new Error('Open Start values first.'); await this.service.save(this.token, this.draft); this.dirty = false; await this.onSaved?.(); this.status('Saved. New tags use these start values; existing content remains unchanged.'); }
}
exports.DefaultsUI = DefaultsUI;

}, {"./property-glyph.js":"src/property-glyph.js","./property-help.js":"src/property-help.js","./model.js":"src/model.js","./field-ui.js":"src/field-ui.js","./default-settings.js":"src/default-settings.js"}],
"src/property-help.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.selectedHelp = selectedHelp;
exports.inputConstraintHelp = inputConstraintHelp;
exports.placePropertyHelp = placePropertyHelp;
exports.disposePropertyHelp = disposePropertyHelp;
exports.appendPropertyHelp = appendPropertyHelp;
let serial = 0;
const managers = new WeakMap();
function selectedHelp(spec, value) {
    if (value === undefined || value === null || value === '')
        return spec.ui?.emptyLabel ?? 'No local override. Follow the applicable design or template default.';
    if (spec.choices)
        return (Array.isArray(value) ? value : [value]).map(v => spec.choices.find(c => c.key === v)?.help ?? 'Custom value retained from the native property.').join(' ');
    if (spec.type === 'checkbox')
        return value === true || value === 'true' ? 'Enabled. ' + spec.ui.help : 'Disabled explicitly; overrides an enabled default.';
    return '';
}
/** Input instructions derive from the same constraints used by typed saves. */
function inputConstraintHelp(spec) {
    if (spec.type === 'number') {
        const kind = spec.integer ? 'Whole number' : 'Decimal number';
        const range = spec.min != null && spec.max != null ? ` from ${spec.min} to ${spec.max} (inclusive)` : spec.min != null ? ` of at least ${spec.min}` : spec.max != null ? ` of at most ${spec.max}` : '';
        const unit = /\(ms\)/.test(spec.label) ? ' Unit: milliseconds.' : /\(%\)/.test(spec.label) ? ' Unit: percent.' : '';
        return `${kind}${range}.${unit}`;
    }
    if (spec.validation === 'length')
        return 'Enter a length such as 2em, 80% or 12px. A plain number is read as em.';
    if (spec.validation === 'json-object')
        return 'Enter a JSON object, for example {"token":"value"}.';
    if (spec.validation === 'json-artifact-list')
        return 'Add one exact artifact ID at a time. “Use an empty list” explicitly selects an empty list. “Inherit” clears the local value.';
    if (spec.validation === 'line-ranges')
        return 'Enter line numbers and ranges, for example 1,3-5; use | between reveal steps, for example 1-3|5-8.';
    if (spec.type === 'url')
        return 'Enter an absolute HTTP or HTTPS URL, for example https://example.com/page.';
    if (spec.type === 'date')
        return 'Enter a date in YYYY-MM-DD format.';
    return '';
}
/** Choose a readable rectangle wholly outside the editable control. `anchor` is the area to keep
 * visible (control, field label and group title); help never extends above `ceiling`, the bottom
 * of the tab bar, so that the tab bar stays uncovered. Below is preferred. */
function placePropertyHelp(anchor, viewport, size, ceiling = 0) {
    const margin = 8, gap = 8, width = Math.min(size.width ?? 400, viewport.width - 2 * margin), height = size.height, top = Math.max(margin, ceiling > 0 ? ceiling + gap : margin);
    const spaces = [
        { side: 'below', width, height: viewport.height - anchor.bottom - gap - margin },
        { side: 'above', width, height: anchor.top - gap - top },
        { side: 'right', width: viewport.width - anchor.right - gap - margin, height: viewport.height - top - margin },
        { side: 'left', width: anchor.left - gap - margin, height: viewport.height - top - margin }
    ].filter(s => s.width >= Math.min(200, width) && s.height >= 60);
    if (!spaces.length)
        return null;
    const choice = spaces.find(s => s.width >= width && s.height >= height) ?? spaces.sort((a, b) => Math.min(width, b.width) * Math.min(height, b.height) - Math.min(width, a.width) * Math.min(height, a.height))[0];
    const w = Math.min(width, choice.width), h = Math.min(height, choice.height);
    const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
    return { side: choice.side, width: w, maxHeight: choice.height,
        left: choice.side === 'right' ? anchor.right + gap : choice.side === 'left' ? anchor.left - gap - w : clamp(size.centerX == null ? anchor.left : size.centerX - w / 2, margin, viewport.width - w - margin),
        top: choice.side === 'above' ? anchor.top - gap - h : choice.side === 'below' ? anchor.bottom + gap : clamp(anchor.top, top, viewport.height - h - margin) };
}
const HELP_STYLE = `
.ll-help-popover{position:fixed;z-index:2147483001;box-sizing:border-box;width:min(400px,calc(100vw - 16px));padding:12px 14px;overflow:auto;overscroll-behavior:contain;border:1px solid var(--ll-c-border,GrayText);border-radius:6px;background:var(--ll-c-popover,Canvas);color:var(--ll-c-popover-text,CanvasText);box-shadow:0 4px 18px color-mix(in srgb,CanvasText 15%,transparent);font:14px/1.5 system-ui,sans-serif;white-space:normal;overflow-wrap:anywhere}
.ll-help-popover h3{font:600 14px/1.4 system-ui,sans-serif;margin:0 0 6px;color:inherit}
.ll-help-popover p{margin:0 0 8px;font:inherit;color:inherit}
.ll-help-popover dl{margin:0}.ll-help-popover dt{font:600 13px/1.5 system-ui,sans-serif;margin:8px 0 0}.ll-help-popover dd{margin:2px 0 0;font:inherit}
.ll-help-popover.ll-help-name{width:max-content!important;max-width:min(260px,calc(100vw - 16px));padding:4px 8px;font-size:13px}
.ll-help-popover.ll-help-name h3{margin:0;font-size:13px}
.ll-help-popover .ll-help-field{font-size:12px;opacity:.8}
.ll-help-popover .ll-help-current{padding-bottom:8px;border-bottom:1px solid var(--ll-c-border,GrayText)}
`;
/** The area that help must leave uncovered: the control, its field (with the label) and its group
 * title; and the bottom of the ribbon's tab bar as the upper limit. */
function keepVisible(anchor, container) {
    const rects = [anchor.getBoundingClientRect()];
    if (container?.isConnected && container.getClientRects().length)
        rects.push(container.getBoundingClientRect());
    const group = (container ?? anchor).closest?.('.ll-task-group'), legend = group?.querySelector(':scope>legend');
    if (legend?.getClientRects().length && group.contains(anchor))
        rects.push(legend.getBoundingClientRect());
    const panel = (container ?? anchor).closest?.('[role=tabpanel]'), doc = anchor.ownerDocument;
    const tab = panel?.id ? doc.querySelector(`[role=tab][aria-controls="${panel.id}"]`)?.closest('[role=tablist]') : null;
    const ceiling = tab?.getClientRects().length ? tab.getBoundingClientRect().bottom : 0;
    const rect = { left: Math.min(...rects.map(r => r.left)), top: Math.min(...rects.map(r => r.top)), right: Math.max(...rects.map(r => r.right)), bottom: Math.max(...rects.map(r => r.bottom)) };
    rect.width = rect.right - rect.left;
    rect.height = rect.bottom - rect.top;
    return { rect, ceiling: ceiling < rect.top ? ceiling : 0 };
}
/** Whether a control shows its own name as visible text; then no separate name stage is shown. */
function showsText(target) {
    for (const node of target.childNodes) {
        if (node.nodeType === 3 && node.textContent.trim())
            return true;
        if (node.nodeType === 1 && !node.classList.contains('ll-visually-hidden') && !node.classList.contains('ll-state-mark') && node.tagName.toLowerCase() !== 'svg' && node.textContent.trim())
            return true;
    }
    return false;
}
function managerFor(doc) {
    if (managers.has(doc))
        return managers.get(doc);
    const win = doc.defaultView, entries = new WeakMap();
    let current = null, popover = null, showTimer, hideTimer, observer;
    const style = doc.createElement('style');
    style.dataset.llPropertyHelp = 'true';
    style.textContent = HELP_STYLE;
    doc.head.append(style);
    const find = target => { for (let node = target?.nodeType === 1 ? target : target?.parentElement; node; node = node.parentElement)
        if (entries.has(node))
            return entries.get(node); return null; };
    const hide = () => { win.clearTimeout(showTimer); win.clearTimeout(hideTimer); observer?.disconnect(); observer = null; popover?.remove(); popover = null; current = null; win.removeEventListener('resize', position); doc.removeEventListener('scroll', position, true); };
    const position = event => {
        if (event?.type === 'scroll' && popover?.contains(event.target))
            return;
        if (!current || !popover)
            return;
        const anchor = current.anchor ?? current.control ?? current.container, own = anchor.getBoundingClientRect();
        if (!anchor.isConnected || !own.width || !own.height || own.bottom < 0 || own.top > win.innerHeight) {
            hide();
            return;
        }
        const { rect, ceiling } = keepVisible(anchor, current.container);
        popover.style.width = Math.min(400, win.innerWidth - 16) + 'px';
        popover.style.maxHeight = Math.min(420, win.innerHeight - 16) + 'px';
        // Keep the entire field clear, but align both stages of Tone help with the hovered icon.
        const { width, height } = popover.getBoundingClientRect();
        const centerX = anchor.matches('[data-ll-form=swatches] [data-ll-option]') ? own.left + own.width / 2 : undefined;
        const box = placePropertyHelp(rect, { width: win.innerWidth, height: win.innerHeight }, { width, height, centerX }, ceiling);
        if (!box) {
            hide();
            return;
        }
        Object.assign(popover.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', maxHeight: Math.min(420, box.maxHeight) + 'px' });
        const actualHeight = popover.getBoundingClientRect().height;
        if (box.side === 'above')
            popover.style.top = (rect.top - 8 - actualHeight) + 'px';
        else if (box.side === 'left' || box.side === 'right')
            popover.style.top = Math.max(8, Math.min(rect.top, win.innerHeight - actualHeight - 8)) + 'px';
        popover.dataset.side = box.side;
    };
    const show = (base, plan = {}) => {
        hide();
        const entry = plan.anchor ? { ...base, anchor: plan.anchor } : base;
        if (!entry.container.isConnected || entry.control?.disabled && !plan.anchor)
            return;
        current = entry;
        popover = doc.createElement('div');
        popover.className = 'll-help-popover ll-outline-menu';
        popover.setAttribute('role', 'tooltip');
        if (plan.nameOnly || plan.option != null || plan.overview) {
            const theme = win.getComputedStyle(entry.container);
            for (const key of ['--ll-c-border', '--ll-c-popover', '--ll-c-popover-text'])
                popover.style.setProperty(key, theme.getPropertyValue(key));
            popover.style.colorScheme = theme.colorScheme;
            const heading = doc.createElement('h3');
            heading.textContent = plan.nameOnly ? plan.name : plan.overview ? plan.title : plan.name;
            popover.append(heading);
            if (plan.nameOnly)
                popover.classList.add('ll-help-name');
            else if (plan.overview) {
                const list = doc.createElement('dl');
                for (const item of plan.overview) {
                    const term = doc.createElement('dt'), text = doc.createElement('dd');
                    term.textContent = item.spec.label;
                    text.textContent = item.spec.ui?.help ?? '';
                    list.append(term, text);
                }
                popover.append(list);
            }
            else {
                const choice = (entry.spec.choices ?? []).find(c => c.key === plan.option), text = doc.createElement('p');
                text.textContent = choice?.help || entry.spec.ui?.help || '';
                popover.append(text);
                const field = doc.createElement('p');
                field.className = 'll-help-field';
                field.textContent = entry.spec.label;
                popover.append(field);
            }
            doc.body.append(popover);
            popover.addEventListener('pointerenter', () => win.clearTimeout(hideTimer));
            popover.addEventListener('pointerleave', () => { hideTimer = win.setTimeout(hide, 180); });
            win.addEventListener('resize', position);
            doc.addEventListener('scroll', position, true);
            position();
            return;
        }
        const theme = win.getComputedStyle(entry.container);
        for (const key of ['--ll-c-border', '--ll-c-popover', '--ll-c-popover-text'])
            popover.style.setProperty(key, theme.getPropertyValue(key));
        popover.style.colorScheme = theme.colorScheme;
        const heading = doc.createElement('h3');
        heading.textContent = entry.spec.label;
        popover.append(heading);
        const description = doc.createElement('p');
        description.textContent = entry.spec.ui?.help ?? '';
        popover.append(description);
        const format = doc.createElement('p');
        format.textContent = inputConstraintHelp(entry.spec);
        if (format.textContent)
            popover.append(format);
        const chosen = doc.createElement('p');
        chosen.className = 'll-help-current';
        chosen.textContent = selectedHelp(entry.spec, entry.value);
        chosen.hidden = !chosen.textContent;
        popover.append(chosen);
        const list = doc.createElement('dl');
        const choiceRoot = entry.control?.closest?.('.ll-choice');
        const optionKeys = entry.control?.tagName === 'SELECT' ? new Set([...entry.control.options].map(option => option.value)) : choiceRoot ? new Set([...choiceRoot.querySelectorAll('[data-ll-option]')].map(n => n.dataset.llOption)) : null;
        const choices = (entry.spec.choices ?? []).filter(choice => !optionKeys || optionKeys.has(choice.key));
        for (const choice of choices) {
            const term = doc.createElement('dt'), text = doc.createElement('dd');
            term.textContent = choice.label;
            text.textContent = choice.help ?? '';
            list.append(term, text);
        }
        popover.append(list);
        doc.body.append(popover);
        popover.addEventListener('pointerenter', () => win.clearTimeout(hideTimer));
        popover.addEventListener('pointerleave', () => { hideTimer = win.setTimeout(hide, 180); });
        win.addEventListener('resize', position);
        doc.addEventListener('scroll', position, true);
        position();
        if (current) {
            observer = new win.MutationObserver(() => { if (!entry.container.isConnected || !(entry.anchor ?? entry.control ?? entry.container).getClientRects().length)
                hide(); });
            observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
        }
    };
    // Controls without a visible label: the name after half a second, the full help after two seconds.
    const targetFor = target => target?.closest?.('[data-ll-help-target],.ll-task-group>legend');
    const legendTitle = legend => [...legend.childNodes].filter(n => n.nodeType === 3 || n.tagName === 'SPAN' && !n.classList.contains('ll-output-mark')).map(n => n.textContent).join('').trim();
    const planFor = target => {
        if (target.tagName === 'LEGEND') {
            const items = [...target.parentElement.querySelectorAll('[data-ll-field]')].map(n => entries.get(n)).filter(e => e && e.container.getClientRects().length);
            if (!items.length)
                return null;
            if (items.length === 1)
                return { entry: items[0], anchor: target };
            return { entry: { container: target.parentElement, spec: { label: legendTitle(target) } }, anchor: target, overview: items, title: legendTitle(target) };
        }
        const entry = find(target);
        if (!entry)
            return null;
        return { entry, anchor: target, name: target.dataset.llName ?? entry.spec.label, option: target.dataset.llHelpTarget === 'option' ? target.dataset.llOption ?? null : null, staged: !showsText(target) };
    };
    const schedule = plan => {
        win.clearTimeout(showTimer);
        win.clearTimeout(hideTimer);
        if (!plan.staged) {
            showTimer = win.setTimeout(() => show(plan.entry, plan.option == null && !plan.overview && plan.name ? { anchor: plan.anchor } : plan), 2000);
            return;
        }
        showTimer = win.setTimeout(() => { show(plan.entry, { ...plan, nameOnly: true }); showTimer = win.setTimeout(() => show(plan.entry, plan.option == null ? { anchor: plan.anchor } : plan), 1500); }, 500);
    };
    let press = null, suppress = false;
    const endPress = () => { if (press) {
        win.clearTimeout(press.timer);
        press = null;
    } };
    const labelFor = target => target?.closest?.('.ll-field-label,label,.ll-property-label');
    const labelEntry = target => { const label = labelFor(target), entry = find(target); return label && entry && entry.container.contains(label) ? entry : null; };
    const over = e => {
        if (e.pointerType === 'touch' || popover?.contains(e.target))
            return;
        const target = targetFor(e.target);
        if (target) {
            if (target.contains(e.relatedTarget))
                return;
            const plan = planFor(target);
            if (plan)
                schedule(plan);
            return;
        }
        const entry = labelEntry(e.target), label = labelFor(e.target);
        if (!entry || label?.contains(e.relatedTarget))
            return;
        win.clearTimeout(showTimer);
        win.clearTimeout(hideTimer);
        showTimer = win.setTimeout(() => show(entry), 2000);
    };
    const out = e => {
        const target = targetFor(e.target);
        if (target) {
            if (target.contains(e.relatedTarget))
                return;
            win.clearTimeout(showTimer);
            if (popover?.contains(e.relatedTarget))
                return;
            hideTimer = win.setTimeout(hide, 180);
            return;
        }
        const entry = labelEntry(e.target), label = labelFor(e.target);
        if (!entry || label?.contains(e.relatedTarget))
            return;
        win.clearTimeout(showTimer);
        if (popover?.contains(e.relatedTarget))
            return;
        hideTimer = win.setTimeout(hide, 180);
    };
    // Input focus, including the editor's automatic initial focus, never opens help.
    // The accessible description remains available to screen readers.
    const focus = e => { if (!popover?.contains(e.target))
        hide(); };
    const blur = e => { if (!current?.container.contains(e.relatedTarget) && !popover?.contains(e.relatedTarget))
        hide(); };
    const down = e => {
        const entry = find(e.target), target = targetFor(e.target);
        // A long press opens help and stores nothing; a brief tap activates the control.
        if (target && e.pointerType === 'touch') {
            endPress();
            hide();
            const plan = planFor(target);
            if (plan)
                press = { x: e.clientX, y: e.clientY, timer: win.setTimeout(() => { press = null; suppress = true; show(plan.entry, plan.option == null ? { anchor: plan.anchor } : plan); }, 500) };
            return;
        }
        if (e.target.closest?.('input,select,textarea,button,[contenteditable=true]')) {
            hide();
            return;
        }
        if (labelEntry(e.target) && e.pointerType === 'touch') {
            e.preventDefault();
            if (current === entry)
                hide();
            else
                show(entry);
        }
        else if (!entry && !popover?.contains(e.target))
            hide();
    };
    const move = e => { if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10)
        endPress(); };
    const click = e => { if (!suppress)
        return; suppress = false; e.preventDefault(); e.stopPropagation(); };
    const context = e => { if (suppress || press) {
        e.preventDefault();
        e.stopPropagation();
    } };
    const key = e => { if (e.key === 'Escape' || ((e.key === 'Enter' || e.key === ' ') && current))
        hide();
    else if (e.target.tagName === 'SELECT' && ['ArrowDown', 'ArrowUp', 'Home', 'End', ' ', 'Enter', 'F4'].includes(e.key))
        hide(); };
    const listeners = [['pointerover', over], ['pointerout', out], ['focusin', focus], ['focusout', blur], ['pointerdown', down], ['pointerup', endPress], ['pointercancel', endPress], ['pointermove', move], ['click', click], ['contextmenu', context], ['keydown', key]];
    for (const [name, fn] of listeners)
        doc.addEventListener(name, fn, true);
    const manager = { entries, refresh: entry => { if (current === entry)
            show(entry); }, describe: (root, id) => { for (const node of root.querySelectorAll('button'))
            node.setAttribute('aria-describedby', [node.getAttribute('aria-describedby'), id].filter(Boolean).join(' ')); }, dispose: () => { hide(); for (const [name, fn] of listeners)
            doc.removeEventListener(name, fn, true); style.remove(); managers.delete(doc); } };
    managers.set(doc, manager);
    return manager;
}
function disposePropertyHelp(doc) { managers.get(doc)?.dispose(); }
/** Shared delegated label/icon help: no per-field question buttons or inline panels. */
function appendPropertyHelp(container, spec, { value, control, anchor } = {}) {
    const doc = container.ownerDocument, manager = managerFor(doc), hint = doc.createElement('span');
    hint.hidden = true;
    hint.id = `ll-help-description-${++serial}`;
    const entry = { container, spec, control, anchor, value };
    manager.entries.set(container, entry);
    container.append(hint);
    const update = next => { entry.value = next; hint.textContent = [spec.ui?.help, inputConstraintHelp(spec), selectedHelp(spec, next)].filter(Boolean).join(' '); manager.refresh(entry); };
    update(value);
    const choiceRoot = control?.closest?.('.ll-choice');
    if (choiceRoot)
        manager.describe(choiceRoot, hint.id);
    if (control && !choiceRoot) {
        const existing = control.getAttribute('aria-describedby');
        control.setAttribute('aria-describedby', [existing, hint.id].filter(Boolean).join(' '));
        control.addEventListener('change', () => update(spec.cardinality === 'many' ? [...control.selectedOptions ?? []].map(o => o.value) : control.value));
    }
    if (anchor && anchor !== control)
        anchor.setAttribute('aria-describedby', [anchor.getAttribute('aria-describedby'), hint.id].filter(Boolean).join(' '));
    return { hint, update, describe: root => manager.describe(root, hint.id) };
}

}, {}],
"src/theme.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ThemeBridge = void 0;
exports.firstToken = firstToken;
exports.themeMode = themeMode;
exports.readHostTheme = readHostTheme;
/** Read host theme tokens; apply only to the plugin panel, not to graph content.
 * Theme hooks are public SDK APIs. Host DOM/token access is a guarded desktop
 * compatibility adapter. Arbitrary theme stylesheets/fonts are NOT injected.
 */
const appearance_js_1 = require("../config/appearance.js");
function firstToken(names, read, supports = () => true) {
    for (const entry of names) {
        const hsl = entry.startsWith('hsl:');
        const raw = String(read(hsl ? entry.slice(4) : entry) || '').trim();
        if (!raw || /^(initial|inherit|unset|revert)$/.test(raw))
            continue;
        const value = hsl ? `hsl(${raw})` : raw;
        if (supports(value))
            return value;
    }
    return '';
}
function themeMode(root, body, preferred) {
    for (const node of [root, body]) {
        const mode = node?.getAttribute?.('data-theme');
        if (mode === 'light' || mode === 'dark')
            return mode;
        if (node?.classList?.contains('dark') || node?.classList?.contains('dark-theme'))
            return 'dark';
        if (node?.classList?.contains('light-theme') || node?.classList?.contains('white-theme'))
            return 'light';
    }
    return preferred === 'dark' ? 'dark' : 'light';
}
function readHostTheme(doc, preferred = 'light') {
    if (!doc?.documentElement || !doc.defaultView)
        return null;
    const win = doc.defaultView, root = doc.documentElement;
    const sample = doc.querySelector('#main-content-container, .cp__sidebar-main-content, .theme-wrapper') || doc.body || root;
    const base = win.getComputedStyle(root), surface = win.getComputedStyle(sample);
    const read = key => String(surface.getPropertyValue(key) || '').trim() || String(base.getPropertyValue(key) || '').trim();
    const supports = color => !win.CSS?.supports || win.CSS.supports('color', color);
    const vars = {};
    for (const [name, names] of Object.entries(appearance_js_1.COLOR_TOKENS)) {
        const value = firstToken(names, read, supports);
        if (value)
            vars[`--ll-ui-${name}`] = value;
    }
    vars['--ll-ui-font'] = read('--ls-font-family') || surface.fontFamily || 'system-ui, sans-serif';
    const size = base.fontSize;
    if (/^\d+(\.\d+)?px$/.test(size))
        vars['--ll-ui-root-size'] = size;
    const radius = read('--ls-border-radius-low') || read('--radius');
    if (radius && (!win.CSS?.supports || win.CSS.supports('border-radius', radius)))
        vars['--ll-ui-radius'] = radius;
    return { mode: themeMode(root, doc.body, preferred), vars };
}
class ThemeBridge {
    constructor({ sdk, targetDocument, hostDocument, onStatus = () => { } }) {
        this.sdk = sdk;
        this.targetDoc = targetDocument;
        this.onStatus = onStatus;
        this.off = [];
        this.observers = [];
        this.saved = new Map();
        this.disposed = false;
        try {
            this.host = hostDocument ?? targetDocument.defaultView.parent.document;
        }
        catch {
            this.host = null;
        }
        // Standalone fixture shares a document. Keep its host tokens untouched.
        this.target = this.host === targetDocument ? (targetDocument.getElementById('app') || targetDocument.documentElement) : targetDocument.documentElement;
        this.originalMode = this.target.getAttribute('data-ll-theme');
        this.originalScheme = this.target.style.colorScheme;
        this.preferred = targetDocument.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    start() {
        const hook = name => { try {
            const off = this.sdk?.App?.[name]?.(event => { if (event?.mode)
                this.preferred = event.mode; this.schedule(); });
            if (typeof off === 'function')
                this.off.push(off);
            else
                off?.catch?.(() => { });
        }
        catch { } };
        hook('onThemeModeChanged');
        hook('onThemeChanged');
        try {
            Promise.resolve(this.sdk?.App?.getUserConfigs?.()).then(c => { if (!this.disposed && c?.preferredThemeMode) {
                this.preferred = c.preferredThemeMode;
                this.schedule();
            } }).catch(() => { });
        }
        catch { }
        if (this.host) {
            const Observer = this.host.defaultView.MutationObserver;
            const attrs = new Observer(() => this.schedule());
            for (const n of [this.host.documentElement, this.host.body])
                if (n)
                    attrs.observe(n, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-color', 'data-font', 'data-font-global'] });
            const head = new Observer(() => this.schedule());
            if (this.host.head)
                head.observe(this.host.head, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['href', 'media', 'disabled'] });
            this.observers.push(attrs, head);
            this.load = () => this.schedule();
            this.host.addEventListener('load', this.load, true);
        }
        this.refresh();
    }
    schedule() { if (!this.disposed && !this.timer)
        this.timer = setTimeout(() => { this.timer = null; this.refresh(); }, 60); }
    refresh() {
        if (this.disposed)
            return;
        let snapshot;
        try {
            snapshot = readHostTheme(this.host, this.preferred);
        }
        catch { }
        if (!snapshot)
            snapshot = { mode: this.preferred, vars: {} };
        const signature = JSON.stringify(snapshot);
        if (signature === this.signature)
            return;
        this.signature = signature;
        for (const key of new Set([...this.saved.keys(), ...Object.keys(snapshot.vars)])) {
            if (!this.saved.has(key))
                this.saved.set(key, { value: this.target.style.getPropertyValue(key), priority: this.target.style.getPropertyPriority(key) });
            if (snapshot.vars[key])
                this.target.style.setProperty(key, snapshot.vars[key]);
            else
                this.target.style.removeProperty(key);
        }
        this.target.dataset.llTheme = snapshot.mode;
        this.target.style.colorScheme = snapshot.mode;
        this.onStatus(this.host ? 'Appearance follows the current Logseq theme.' : 'Host theme tokens unavailable; using an accessible light/dark fallback.');
    }
    dispose() {
        this.disposed = true;
        clearTimeout(this.timer);
        for (const o of this.observers)
            o.disconnect();
        for (const f of this.off) {
            try {
                f();
            }
            catch { }
        }
        if (this.host && this.load)
            this.host.removeEventListener('load', this.load, true);
        for (const [key, old] of this.saved)
            old.value ? this.target.style.setProperty(key, old.value, old.priority) : this.target.style.removeProperty(key);
        if (this.originalMode == null)
            this.target.removeAttribute('data-ll-theme');
        else
            this.target.setAttribute('data-ll-theme', this.originalMode);
        this.target.style.colorScheme = this.originalScheme;
    }
}
exports.ThemeBridge = ThemeBridge;

}, {"../config/appearance.js":"config/appearance.js"}],
"config/appearance.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COLOR_TOKENS = exports.DEFAULT_OUTLINE_MODE = void 0;
/** Editor UI only: no schema migrations or property writes.
 * Semantic token priority mirrors Logseq's current Radix/lx > classic ls >
 * shui HSL conventions. Add a theme-specific alias here, not in render code.
 */
exports.DEFAULT_OUTLINE_MODE = 'auto';
exports.COLOR_TOKENS = {
    bg: ['--lx-gray-01', '--ls-primary-background-color', 'hsl:--background'],
    surface: ['--lx-gray-02', '--ls-secondary-background-color', 'hsl:--card'],
    text: ['--lx-gray-12', '--ls-primary-text-color', 'hsl:--foreground'],
    muted: ['--lx-gray-11', '--ls-secondary-text-color', 'hsl:--muted-foreground'],
    border: ['--lx-gray-06', '--ls-border-color', 'hsl:--border'],
    accent: ['--lx-accent-11', '--ls-link-text-color', 'hsl:--primary'],
    hover: ['--lx-gray-04', '--ls-menu-hover-color', '--ls-a-chosen-bg', 'hsl:--muted'],
    danger: ['--rx-red-11', '--ls-error-text-color', 'hsl:--destructive'],
    focus: ['--ls-focus-ring-color', '--lx-accent-08', 'hsl:--ring'],
    popover: ['hsl:--popover', '--lx-gray-02', '--ls-secondary-background-color'],
    popoverText: ['hsl:--popover-foreground', '--lx-gray-12', '--ls-primary-text-color']
};

}, {}],
"src/outline-controls.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutlineControls = exports.OUTLINE_STYLE = void 0;
exports.slideReferenceBadge = slideReferenceBadge;
const ribbon_saves_js_1 = require("./ribbon-saves.js");
const structure_actions_js_1 = require("./structure-actions.js");
const ribbon_text_input_js_1 = require("./ribbon-text-input.js");
const formatting_presentation_js_1 = require("./formatting-presentation.js");
const ribbon_model_js_1 = require("./ribbon-model.js");
const ribbon_view_js_1 = require("./ribbon-view.js");
const ribbon_linking_js_1 = require("./ribbon-linking.js");
const authoring_contract_js_1 = require("./authoring-contract.js");
const authoring_scope_js_1 = require("./authoring-scope.js");
const structure_context_js_1 = require("./structure-context.js");
const slide_reference_js_1 = require("./slide-reference.js");
const refresh_scope_js_1 = require("./refresh-scope.js");
const outline_snapshot_js_1 = require("./outline-snapshot.js");
const native_structural_tags_js_1 = require("./native-structural-tags.js");
/** Desktop outline adapter. Only plugin-owned controls are inserted. No graph
 * writes during rendering. Native rows are hidden only on a known node, with an
 * unambiguous property label and a working replacement; reversible on unload.
 * DOM selectors are a compatibility boundary, not a stable Logseq SDK contract.
 */
const model_js_1 = require("./model.js");
const outline_fields_js_1 = require("./outline-fields.js");
const compact_values_js_1 = require("./compact-values.js");
const artifact_list_control_js_1 = require("./artifact-list-control.js");
const app_component_display_js_1 = require("./app-component-display.js");
const outline_menu_js_1 = require("./outline-menu.js");
const auto_editor_js_1 = require("./auto-editor.js");
const native_properties_js_1 = require("./native-properties.js");
const native_diagnostics_js_1 = require("./native-diagnostics.js");
const property_picker_js_1 = require("./property-picker.js");
const property_glyph_js_1 = require("./property-glyph.js");
const additional_fields_js_1 = require("./additional-fields.js");
const field_ui_js_1 = require("./field-ui.js");
const property_help_js_1 = require("./property-help.js");
const layout_guides_js_1 = require("./layout-guides.js");
const outline_host_js_1 = require("./outline-host.js");
const async_js_1 = require("./async.js");
const authoring_presets_js_1 = require("./authoring-presets.js");
const appearance_js_1 = require("../config/appearance.js");
const ROW = '.property-pair,.bottom-property-pill';
// Delays before a block read that timed out while Logseq was busy is repeated (todo.md P7).
const BUSY_READ_RETRY_DELAYS_MS = [2000, 5000, 10000, 20000];
exports.OUTLINE_STYLE = `
/* Contextual tools belong to the exact active block, never all descendants. */
.ll-outline-controls[data-ll-contextual=true] .ll-type-label{display:none}
.ll-outline-controls[data-ll-contextual=true][data-ll-mode=minimal][data-ll-active=false][data-ll-has-values=false]{display:none}
.ll-outline-controls[data-ll-contextual=true][data-ll-mode=minimal][data-ll-active=false] .ll-inline-actions{display:none}
.ll-outline-controls[data-ll-mode=minimal] .ll-inline-actions button.ll-formatting-entry{width:auto;height:auto;max-width:100%;text-align:start;min-height:29px;gap:5px;padding:4px 7px;white-space:normal;overflow-wrap:anywhere}
.ll-outline-controls .ll-formatting-scope{margin:4px 0 10px;color:var(--ll-c-muted);font-size:12px}
.ll-outline-controls details[data-ll-code-detail]{flex-basis:100%;margin-top:8px}
.ll-outline-controls details[data-ll-code-detail]>summary{cursor:pointer;padding:4px 0;color:var(--ll-c-text);font-weight:500}
.ll-outline-controls,.ll-tag-action,.ll-type-toggle,.ll-toolbar-trigger{
 --ll-c-bg:var(--lx-gray-01,var(--ls-primary-background-color,hsl(var(--background,0 0% 100%))));
 --ll-c-text:var(--lx-gray-12,var(--ls-primary-text-color,hsl(var(--foreground,220 15% 15%))));
 --ll-c-muted:var(--lx-gray-11,var(--ls-secondary-text-color,hsl(var(--muted-foreground,220 8% 45%))));
 --ll-c-border:var(--lx-gray-06,var(--ls-border-color,hsl(var(--border,220 10% 85%))));
 --ll-c-hover:var(--lx-gray-04,var(--ls-menu-hover-color,hsl(var(--muted,220 10% 95%))));
 --ll-c-focus:var(--ls-focus-ring-color,var(--lx-accent-08,var(--ls-link-text-color,Highlight)));
 --ll-c-popover:var(--ls-secondary-background-color,var(--lx-gray-02,hsl(var(--popover,0 0% 100%))));
 --ll-c-popover-text:var(--lx-gray-12,var(--ls-primary-text-color,hsl(var(--popover-foreground,220 15% 15%))));
 --ll-c-radius:var(--ls-border-radius-low,var(--radius,5px));
}
.block-main-container > button:is(.ll-tag-action,.ll-type-toggle){
 display:inline-flex;align-self:flex-start;align-items:center;gap:4px;flex:none;margin:0 0 0 auto;
 font:inherit;font-size:.81em;line-height:1.5;min-height:1.85em;white-space:nowrap;cursor:pointer;
 padding:0 2px 0 8px;border:0;background:transparent;box-shadow:none;color:var(--ll-c-muted);opacity:0;
}
.ll-tag-action svg{width:14px;height:14px}
.block-main-container:hover > button:is(.ll-tag-action,.ll-type-toggle),.block-main-container:focus-within > button:is(.ll-tag-action,.ll-type-toggle),
body:not(:has(.block-main-container:hover,.block-main-container:focus-within)) button:is(.ll-tag-action,.ll-type-toggle)[data-hint]{opacity:1}
.block-main-container > button:is(.ll-tag-action,.ll-type-toggle):enabled:is(:hover,:focus-visible){
 color:var(--lx-accent-11,var(--ls-link-text-color,hsl(var(--primary,210 70% 45%))));
}
.block-main-container > button.ll-tag-action:disabled{opacity:1;cursor:progress}
.ll-tag-action:disabled svg{display:none}
.ll-tag-action:disabled::before{content:"…";width:14px;text-align:center}
.ll-tag-action:disabled:not([data-slow])::before{
 content:"";height:14px;box-sizing:border-box;border:1.5px solid currentColor;border-right-color:transparent;border-radius:50%;
}
@keyframes ll-tag-spin{to{transform:rotate(1turn)}}
@media(prefers-reduced-motion:no-preference){.ll-tag-action:disabled:not([data-slow])::before{animation:ll-tag-spin .8s linear infinite}}
.block-main-container > button.ll-type-toggle{margin:0;padding:0 4px;justify-content:center;min-width:1.55em}
.block-main-container > button.ll-type-toggle svg{width:12px;height:12px}
.block-main-container > button.ll-type-toggle:disabled{visibility:hidden}
.block-main-container:has(> [aria-expanded=true].ll-type-toggle) > button:is(.ll-tag-action,.ll-type-toggle),
.block-main-container > button.ll-tag-action[aria-expanded=true]{opacity:1}
.ll-tag-action:focus-visible,.ll-type-toggle:focus-visible{outline:2px solid var(--ll-c-focus);outline-offset:2px}
@media(hover:none){.block-main-container > button:is(.ll-tag-action,.ll-type-toggle){opacity:1}}
.ll-outline-controls{
 font:inherit;font-size:max(.78em,12px);line-height:1.45;margin:0 0 .35rem;padding:0;max-width:100%;color:var(--ll-c-text);color-scheme:inherit
}
.ll-outline-controls *,.ll-outline-menu *{box-sizing:border-box}
/* Logseq can reset host classes during editing. Derive fallback visibility
   from the actual header; descendant block headers must not hide a parent's label. */
.ls-block:has(> .ll-outline-controls)::before{content:none!important;display:none!important}
.ll-outline-controls .ll-topline{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0}
.ll-outline-controls .ll-type-label{display:var(--ll-outline-label-display,none);flex:0 1 auto;min-width:0;max-width:45%;overflow-wrap:anywhere}
.ll-outline-controls .ll-type-label::before{content:var(--ll-outline-label,none)}
.ll-document-fallback{margin:6px 0;font:inherit;font-size:12px;line-height:1.5;color:var(--ll-c-muted,var(--ls-primary-text-color,CanvasText));overflow-wrap:anywhere}
.ll-document-fallback strong{display:block;color:var(--ll-c-text,var(--ls-primary-text-color,CanvasText))}
.ll-outline-controls .ll-control-grid{margin-top:5px}
.ll-outline-controls[data-ll-mode=minimal] button.ll-icon-button{width:24px;height:24px;min-width:24px;min-height:24px;padding:4px}
.ll-outline-controls[data-ll-mode=minimal] .ll-topline{align-items:center}
.ll-outline-controls .ll-control-grid{display:flex;flex:1;min-width:0;flex-wrap:wrap;gap:6px 8px;align-items:flex-start}
.ll-outline-controls .ll-control-group{display:flex;flex-wrap:wrap;align-items:flex-start;gap:6px 8px;min-width:0;max-width:100%;margin:0;padding:4px 7px 6px;border:1px solid var(--ll-c-border);border-radius:var(--ll-c-radius)}
.ll-outline-controls .ll-control-group legend{font:inherit;font-size:max(.9em,12px);color:var(--ll-c-muted);padding:0 4px;margin:0;text-transform:capitalize}
.ll-outline-controls .ll-control-field{position:relative}
.ll-layout-cell{outline:1px dashed var(--ls-border-color,#a2adb4);outline-offset:3px}
.ll-layout-guide{display:block;width:fit-content;max-width:100%;margin:2px 0 5px;padding:1px 6px;border-radius:3px;background:var(--ls-secondary-background-color,#edf2f4);color:var(--ls-secondary-text-color,#526470);font:500 11px/1.5 system-ui;pointer-events:none}
.ll-layout-guide[hidden]{display:none!important}
.ll-outline-controls .ll-control-field{display:flex;flex-direction:column;gap:3px;margin:0;min-width:min(100px,100%);max-width:100%;font-size:inherit;font-weight:400}
.ll-outline-controls .ll-field-label{color:var(--ll-c-muted);font-size:max(.95em,12px)}
.ll-outline-controls select,.ll-outline-controls input:not([type=checkbox]),.ll-outline-controls textarea{appearance:auto;background:var(--ll-c-bg);color:var(--ll-c-text);border:1px solid var(--ll-c-border);border-radius:var(--ll-c-radius);padding:2px 5px;min-height:24px;max-width:100%;font:inherit;box-shadow:none}
.ll-outline-controls .ll-control-field input:not([type=checkbox]){width:16ch;min-width:0}
.ll-outline-controls .ll-inline-actions{display:flex;flex:none;gap:2px;align-items:center;margin-inline-start:auto;padding-top:1px}
.ll-outline-controls .ll-inline-actions{padding-top:0}
.ll-outline-controls button.ll-icon-button{background:transparent;border:0;box-shadow:none;border-radius:var(--ll-c-radius);color:var(--ll-c-muted);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:5px;width:24px;height:24px;min-width:24px;min-height:24px;font:inherit}
.ll-outline-controls button.ll-icon-button svg{width:14px;height:14px}
.ll-outline-controls button.ll-icon-button:hover,.ll-outline-controls button.ll-icon-button[aria-expanded=true]{background:var(--ll-c-hover);color:var(--ll-c-text)}
.ll-outline-controls button svg{display:block;flex:none;pointer-events:none}
.ll-outline-controls :disabled{opacity:.6;cursor:wait}
/* An open ribbon closes with a full-width rule and a gap before the element's own content. */
.ll-outline-controls:has(>.ll-control-grid){padding-bottom:10px;margin-bottom:16px;border-bottom:1px solid var(--ll-c-border)}
.ll-outline-controls .ll-status{display:block;font-size:max(.92em,12px);color:var(--ll-c-muted);overflow-wrap:anywhere;margin-top:4px}
.ll-outline-controls .ll-status:empty{display:none}.ll-outline-controls .ll-error{color:var(--rx-red-11,var(--ls-error-text-color,FireBrick))}
.ll-outline-controls .ll-multi{display:flex;gap:8px;flex-wrap:wrap;min-height:27px;align-items:center}
.ll-outline-controls .ll-multi label{display:flex;flex-direction:row;align-items:center;gap:4px;margin:0;min-width:0;font:inherit}
.ll-outline-controls input[type=checkbox]{accent-color:var(--lx-accent-09,var(--ls-link-text-color,Highlight));margin:0;min-height:0}
.ll-outline-controls .ll-value-summary{display:flex;flex:1;flex-wrap:wrap;justify-content:flex-end;align-items:center;column-gap:7px;row-gap:2px;min-width:0;color:var(--ll-c-muted)}
.ll-outline-controls .ll-value-item{max-width:24em;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:default}
.ll-outline-controls .ll-value-separator{opacity:.5;user-select:none}
.ll-outline-controls [hidden]{display:none!important}.ll-outline-native-duplicate,.ll-outline-native-redundant{display:none!important}
.ll-outline-controls :focus-visible,.ll-outline-menu :focus-visible{outline:2px solid var(--ll-c-focus,Highlight);outline-offset:2px}
.ll-outline-menu{position:fixed;z-index:2147483000;min-width:180px;max-width:calc(100vw - 12px);max-height:calc(100vh - 12px);overflow:auto;box-sizing:border-box;line-height:1.45;padding:4px;border:1px solid var(--ll-c-border,GrayText);border-radius:var(--ll-c-radius,5px);background:var(--ll-c-popover,Canvas);color:var(--ll-c-popover-text,CanvasText);box-shadow:0 6px 24px color-mix(in srgb,var(--ll-c-text,CanvasText) 18%,transparent)}
.ll-outline-menu button{font:inherit;color:inherit;display:block;width:100%;text-align:start;white-space:normal;background:transparent;border:0;box-shadow:none;cursor:pointer;padding:6px 10px;border-radius:var(--ll-c-radius,4px);min-height:29px;margin:0}
.ll-outline-menu.ll-type-menu{width:18em;min-width:0}
.ll-type-menu button{display:grid;grid-template-columns:16px minmax(0,1fr);align-items:center;column-gap:9px;overflow-wrap:anywhere}
.ll-type-menu button small{grid-column:2;font-size:.85em;color:var(--ll-c-muted);line-height:1.35}
.ll-outline-menu button:hover,.ll-outline-menu button:focus{background:var(--ll-c-hover,ButtonFace)}
.ll-outline-menu button:disabled{opacity:.5;cursor:default}.ll-outline-menu [role=separator]{height:1px;background:var(--ll-c-border,GrayText);margin:4px}
html[data-theme=dark] .ll-outline-controls{color-scheme:dark}html[data-theme=light] .ll-outline-controls{color-scheme:light}
.ll-outline-controls .ll-property-glyph,.ll-property-picker .ll-property-glyph{width:1em;height:1em;min-width:1em;flex:none;color:inherit;pointer-events:none}
.ll-outline-controls .ll-property-label,.ll-property-picker .ll-property-label{display:flex;align-items:center;gap:5px}
.ll-outline-controls .ll-value-item{display:inline-flex;align-items:center;gap:4px}
.ll-outline-controls .ll-value-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ll-outline-controls .ll-inactive-note{max-width:23em;font-size:max(.88em,12px);line-height:1.35;color:var(--ll-c-muted)}
.ll-outline-controls button.ll-delegated-field{font:inherit;border:1px solid var(--ll-c-border);border-radius:var(--ll-c-radius);background:var(--ll-c-bg);color:var(--ll-c-text);cursor:pointer;padding:3px 6px;min-height:27px}
.ll-property-picker{width:310px;padding:7px;max-height:min(460px,calc(100vh - 12px));overflow:auto}
.ll-property-picker .ll-picker-intro{padding:3px 6px 6px;font-weight:600}
.ll-property-picker input{display:block;width:100%;box-sizing:border-box;min-width:0;background:var(--ll-c-bg);color:var(--ll-c-text);border:1px solid var(--ll-c-border);border-radius:var(--ll-c-radius);padding:6px 8px;margin:0 0 5px;font:inherit;min-height:30px}
.ll-property-picker .ll-picker-group{font-size:max(.88em,12px);padding:7px 8px 3px;color:var(--ll-c-muted)}
.ll-property-picker .ll-picker-hint{display:block;line-height:1.35;font-size:max(.85em,12px);color:var(--ll-c-muted);margin:2px 0 0 20px}
.ll-property-picker .ll-picker-status{font-size:max(.85em,12px);color:var(--ll-c-muted);padding:7px 8px 3px}
@media(forced-colors:active){.ll-outline-menu{border:1px solid CanvasText}.ll-outline-controls button.ll-icon-button{color:ButtonText}}
`;
/** Suite foundation Slide reference (S1, S2, ...): display only, never written to the graph. */
function slideReferenceBadge(doc, model, settings) {
    if (settings?.showSlideReferences === false)
        return null;
    if (model.types?.includes('chapter')) {
        const chapter = model.values?.$chapterStartReference;
        if (!chapter || chapter.state === 'absent')
            return null;
        const label = 'Chapter-start slide';
        const reference = chapter.state === 'established' ? (0, slide_reference_js_1.formatSlideReference)(chapter.reference) : null;
        const badge = el(doc, 'span', reference ? label + ' · ' + reference : label);
        badge.className = 'll-slide-reference';
        badge.setAttribute('aria-label', reference ? label + ' reference ' + chapter.reference : label);
        if (!reference) {
            badge.title = 'Reference unavailable. Check ' + chapter.reason + '.';
            badge.setAttribute('aria-description', badge.title);
        }
        return badge;
    }
    const n = model.values?.$slideReference;
    if (!model.types?.includes('slide') || !Number.isInteger(n) || n < 1)
        return null;
    const badge = el(doc, 'span', (0, slide_reference_js_1.formatSlideReference)(n));
    badge.className = 'll-slide-reference';
    badge.setAttribute('aria-label', 'Slide reference ' + n);
    badge.title = 'Slide reference ' + n + '. Lecturer problem reports use the same number.';
    return badge;
}
function el(doc, tag, text) { const n = doc.createElement(tag); if (text != null)
    n.textContent = text; return n; }
function hostUuid(host) { const u = host.getAttribute('originalblockid') || host.getAttribute('blockid'); return model_js_1.UUID_RE.test(u ?? '') ? u : null; }
function tagTarget({ graph, uuid }) { return JSON.stringify([graph, uuid]); }
function showTagStatus(button, pending) {
    const label = pending?.action.label ?? button.defaultLabel;
    if (button.lastChild && button.textContent !== label)
        button.lastChild.nodeValue = label;
    if (button.disclosure)
        button.disclosure.disabled = Boolean(pending);
    button.disabled = Boolean(pending);
    button.toggleAttribute('data-slow', Boolean(pending?.slow));
    button.setAttribute('aria-busy', String(button.disabled));
    button.title = pending ? 'Setting as ' + label + '…' : button.action.key ? 'Set as ' + label : 'Choose type';
    if (pending?.slow)
        button.title = 'Still waiting for Logseq to set this block as ' + label + '…';
    button.setAttribute('aria-label', button.title);
}
function owned(host, node) { return node.closest(outline_host_js_1.OUTLINE_HOST) === host; }
function modelSignature(model, inv) { return JSON.stringify([model.types, model.context, model.values, model.storedValues, model.suggestedAppIds, model.conflict, model.all.map(p => [p.key, (0, model_js_1.entityTitle)(inv.properties.get(p.key))])]); }
class OutlineControls {
    constructor({ ribbonSaves = new ribbon_saves_js_1.RibbonSaves(), sdk, gateway, installer, schema, getRuntime, settings, openInspector, visibilityMigration, onMessage = () => { }, hostDocument, getDefaultSettings = () => ({}), onDiagnostics = () => { }, assignTag }) {
        this.assignTag = assignTag;
        this.tagButtons = new Map();
        this.pendingTags = new Map();
        Object.assign(this, { ribbonSaves, sdk, gateway, installer, schema, getRuntime, settings, openInspector, visibilityMigration, onMessage, getDefaultSettings, onDiagnostics });
        this.revision = 0;
        this.snapshot = null;
        this.modelCache = new Map();
        this.jobs = new Map();
        this.pendingHosts = new Set();
        this.commitQueue = [];
        this.activeRefreshes = 0;
        this.domTimer = null;
        this.states = new Map();
        this.detachedDrafts = new Map();
        this.timer = null;
        this.running = false;
        this.again = false;
        this.generation = 0;
        this.disposed = false;
        this.inv = null;
        this.pendingAuto = new Map();
        this.activity = null;
        this.activityTimer = null;
        this.nativeRequests = new WeakMap();
        this.busyRetries = 0;
        try {
            this.doc = hostDocument ?? window.parent.document;
        }
        catch {
            this.doc = null;
        }
    }
    start() {
        if (!this.doc) {
            this.onMessage('Inline controls unavailable: host DOM is inaccessible. Use the Lecturer panel.');
            return;
        }
        this.menu = new outline_menu_js_1.OutlineMenu(this.doc);
        this.picker = new property_picker_js_1.PropertyPicker(this.doc);
        this.onActivity = e => this.trackActivity(e.target);
        this.onNativeToggle = e => {
            const toggle = (0, native_properties_js_1.nativeToggle)(e.target), host = toggle?.closest(outline_host_js_1.OUTLINE_HOST);
            if (!host)
                return;
            const current = (0, native_properties_js_1.nativeDisclosure)(host, outline_host_js_1.OUTLINE_HOST);
            const next = typeof current === 'boolean' ? !current : !this.nativeRequests.get(host);
            this.nativeRequests.set(host, next);
            if (next)
                for (const row of host.querySelectorAll('.ll-outline-native-duplicate'))
                    if (owned(host, row))
                        row.classList.remove('ll-outline-native-duplicate');
            // Observe only; the original Logseq click/keyboard handler must run.
            this.schedule();
        };
        this.onScroll = () => { this.lastScroll = Date.now(); };
        this.doc.addEventListener('scroll', this.onScroll, { capture: true, passive: true });
        this.doc.addEventListener('click', this.onNativeToggle, true);
        this.onFocusOut = e => { if (e.relatedTarget?.nodeType === 1)
            this.trackActivity(e.relatedTarget); if ((0, native_properties_js_1.nativeToggle)(e.target) || e.target.closest?.('.ls-new-property'))
            this.schedule(); };
        this.doc.addEventListener('pointerdown', this.onActivity, true);
        this.doc.addEventListener('focusin', this.onActivity, true);
        this.doc.addEventListener('focusout', this.onFocusOut, true);
        this.style = el(this.doc, 'style', exports.OUTLINE_STYLE);
        this.style.dataset.llOutlineStyle = 'true';
        this.doc.head.append(this.style);
        const Observer = this.doc.defaultView.MutationObserver;
        this.observer = new Observer(records => {
            if (!this.settings().inlineControls || this.inventory?.inv.tags.size === 0 && !this.states.size)
                return;
            if (this.deferScrollingWindow())
                return;
            const hosts = new Set();
            const add = node => {
                if (node?.nodeType !== 1)
                    return;
                const host = node.closest?.(outline_host_js_1.OUTLINE_HOST);
                if (host)
                    hosts.add(host);
                for (const child of node.querySelectorAll?.(outline_host_js_1.OUTLINE_HOST) ?? [])
                    hosts.add(child);
            };
            for (const record of records) {
                const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
                if (!target || target.closest?.('.ll-outline-controls,.ll-outline-menu,.ll-layout-guide,.ll-document-fallback'))
                    continue;
                if (record.type === 'characterData') {
                    if (target.closest?.('.property-k')) {
                        const host = target.closest(outline_host_js_1.OUTLINE_HOST);
                        if (host)
                            hosts.add(host);
                    }
                }
                else if (record.type === 'attributes') {
                    if (record.attributeName === 'class' && target.matches(outline_host_js_1.OUTLINE_HOST)) {
                        if (target.classList.contains('selected'))
                            this.trackActivity(target);
                        if ((this.states.has(target) || this.tagButtons.has(target)) && (0, outline_host_js_1.isReferenceSurface)(target))
                            hosts.add(target);
                    }
                    if (['blockid', 'originalblockid', 'data-property-title'].includes(record.attributeName) || (0, native_properties_js_1.nativeToggle)(target)) {
                        const host = target.closest(outline_host_js_1.OUTLINE_HOST);
                        if (host)
                            hosts.add(host);
                    }
                }
                else {
                    // Text-only updates matter only on native property labels.
                    if (target.closest?.('.property-k')) {
                        const host = target.closest(outline_host_js_1.OUTLINE_HOST);
                        if (host)
                            hosts.add(host);
                    }
                    for (const node of [...record.addedNodes, ...record.removedNodes]) {
                        if (node.nodeType !== 1 || node.matches?.('.ll-layout-guide,.ll-outline-menu,.ll-document-fallback'))
                            continue;
                        if (node.matches?.('.ll-outline-controls,.ll-tag-action,.ll-type-toggle') && !record.removedNodes.length)
                            continue;
                        const host = target.closest?.(outline_host_js_1.OUTLINE_HOST);
                        if (host)
                            hosts.add(host);
                        if (node.isConnected)
                            add(node);
                        else
                            for (const removed of [node, ...(node.querySelectorAll?.(outline_host_js_1.OUTLINE_HOST) ?? [])]) {
                                this.removeTagButton(removed);
                                const state = this.states.get(removed);
                                if (state) {
                                    this.remove(state);
                                    this.states.delete(removed);
                                }
                            }
                    }
                }
            }
            if (hosts.size)
                this.scheduleDOM(hosts);
        });
        this.observer.observe(this.doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['blockid', 'originalblockid', 'data-property-title', 'aria-expanded', 'data-state', 'class'] });
        this.schedule();
    }
    automatic() { return (this.settings().outlineMode || appearance_js_1.DEFAULT_OUTLINE_MODE) === 'auto'; }
    auxiliaryTarget(target) {
        // Our portalled action menu belongs to its trigger, not the document body.
        if (this.menu?.menu?.contains(target) || this.picker?.menu?.contains(target))
            return true;
        // Native tag/choice pickers and calendar dialogs may live outside the block.
        return Boolean(target?.closest?.('.ll-help-popover,[role="listbox"],[role="dialog"],[role="menu"],.tippy-box,.ui__modal,.ui__dropdown-menu'));
    }
    trackActivity(target) {
        if (this.disposed || !target?.closest)
            return;
        if (this.auxiliaryTarget(target))
            return;
        const host = target.closest(outline_host_js_1.OUTLINE_HOST);
        // An iframe is the configuration panel or another tool, not another block.
        // Window blur/OS pickers do not produce a reliable new authoring target.
        if (target.tagName === 'IFRAME')
            return;
        this.activity = host && hostUuid(host) && !(0, outline_host_js_1.isReferenceSurface)(host) ? { host, uuid: hostUuid(host) } : { host: null, uuid: null };
        for (const [uuid] of this.pendingAuto)
            if (uuid !== this.activity.uuid)
                this.pendingAuto.delete(uuid);
        for (const state of this.states.values()) {
            state.leaveRequested = state.host !== host;
            this.updateContextActivity(state);
        }
        clearTimeout(this.activityTimer);
        if (this.automatic())
            this.activityTimer = setTimeout(() => { this.activityTimer = null; this.collapseInactive(); }, 100);
    }
    updateContextActivity(state) {
        const focused = this.doc.activeElement?.closest?.(outline_host_js_1.OUTLINE_HOST);
        const active = this.activity ? this.activity.host === state.host : focused === state.host || !focused && state.host.classList?.contains('selected');
        const value = String(Boolean(active));
        if (state.root.dataset.llActive !== value)
            state.root.dataset.llActive = value;
    }
    collapseInactive() {
        if (!this.automatic() || !this.activity || this.disposed)
            return;
        for (const state of this.states.values()) {
            const menuInside = Boolean(this.menu?.menu && state.root.contains(this.menu?.trigger) || this.picker?.menu && state.root.contains(this.picker?.trigger));
            const inside = state.host === this.activity.host;
            if ((0, auto_editor_js_1.mayAutoCollapse)(state, { inside, auxiliary: menuInside })) {
                state.mode = 'minimal';
                state.autoOpened = false;
                state.leaveRequested = false;
                this.render(state, this.inv);
            }
        }
    }
    tagAssigned(action) {
        // The verified tag can precede both Start values and the next outline refresh.
        const target = tagTarget(action);
        const pending = this.pendingTags.get(target);
        if (pending) {
            pending.verified = true;
            clearTimeout(pending.timer);
            for (const [host, button] of this.tagButtons)
                if (button.targetKey === target)
                    this.removeTagButton(host);
        }
        if (action.key === 'publication') {
            this.hintLecture = action.uuid;
            this.activity = null;
        }
        else if (action.key === 'slide' || action.choices)
            this.hintLecture = null;
        this.requestAutoEdit(action);
    }
    removeTagButton(host) {
        const button = this.tagButtons.get(host);
        if (!button)
            return;
        if (this.menu?.trigger === button || (button.disclosure && this.menu?.trigger === button.disclosure))
            this.menu.close(false);
        button.disclosure?.remove();
        button.remove();
        this.tagButtons.delete(host);
    }
    clearTagButtons() {
        this.hintLecture = null;
        for (const host of this.tagButtons.keys())
            this.removeTagButton(host);
    }
    async startTagAssignment(action) {
        const target = tagTarget(action);
        if (this.pendingTags.has(target))
            return;
        const pending = { action, slow: false };
        const update = () => {
            for (const button of this.tagButtons.values()) {
                if (button.targetKey === target)
                    showTagStatus(button, this.pendingTags.get(target));
            }
        };
        this.pendingTags.set(target, pending);
        update();
        pending.timer = setTimeout(() => { pending.slow = true; update(); }, 30000);
        try {
            const result = await this.assignTag(action);
            if (result === false) {
                // The SDK may have saved the tag before a verification error.
                // Wait for rediscovery instead of enabling a stale retry.
                for (const [host, button] of this.tagButtons)
                    if (button.targetKey === target)
                        this.removeTagButton(host);
            }
        }
        finally {
            clearTimeout(pending.timer);
            this.pendingTags.delete(target);
            update();
        }
    }
    syncTagButton(host, entry, graph) {
        const previous = this.tagButtons.get(host);
        // Keep keyboard focus while a text edit refreshes the same suggestion.
        const prior = previous?.action;
        if (previous?.isConnected && entry.action && prior.graph === graph && prior.uuid === entry.uuid &&
            (!previous.disclosure || previous.disclosure.isConnected) &&
            prior.key === entry.action.key && prior.parent === entry.action.parent && prior.lecture === entry.action.lecture &&
            prior.scope === entry.action.scope && JSON.stringify(prior.choices) === JSON.stringify(entry.action.choices))
            return;
        this.removeTagButton(host);
        if (!entry.action)
            return;
        const row = host.querySelector(':scope > .block-main-container');
        if (!row || row.isContentEditable)
            return;
        const action = { ...entry.action, graph };
        const target = tagTarget(action);
        const pending = this.pendingTags.get(target);
        if (pending?.verified)
            return;
        const create = className => {
            const control = el(this.doc, 'button');
            control.className = className;
            control.type = 'button';
            for (const event of ['pointerdown', 'mousedown', 'keydown', 'keyup', 'keypress'])
                control.addEventListener(event, e => e.stopPropagation());
            return control;
        };
        const button = create('ll-tag-action');
        button.action = action;
        button.targetKey = target;
        const label = key => ({ chapter: 'Chapter', slide: 'Slide', block: 'Block' })[key] ??
            action.choices?.find(choice => choice.key === key)?.label ?? 'Choose type';
        button.defaultLabel = label(action.key);
        button.append((0, outline_menu_js_1.icon)(this.doc, 'tag'), button.defaultLabel);
        const live = () => !button.disabled && button.isConnected && this.tagButtons.get(host) === button &&
            this.validHost(host) && hostUuid(host) === action.uuid && this.settings().inlineControls;
        const choose = key => {
            if (!live())
                return;
            return this.startTagAssignment({ ...action, key, label: label(key) });
        };
        if (action.key)
            button.addEventListener('click', e => {
                e.stopPropagation();
                return choose(action.key);
            });
        if (action.choices && (!action.key || action.choices.length > 1)) {
            const trigger = action.key ? create('ll-type-toggle') : button;
            if (trigger !== button) {
                button.disclosure = trigger;
                trigger.title = 'Choose Block type';
                trigger.setAttribute('aria-label', trigger.title);
                trigger.append((0, outline_menu_js_1.icon)(this.doc, 'chevron-down'));
            }
            trigger.setAttribute('aria-haspopup', 'menu');
            trigger.setAttribute('aria-expanded', 'false');
            const open = e => {
                e.stopPropagation();
                if (!live())
                    return;
                if (this.menu.trigger === trigger)
                    return this.menu.close();
                this.menu.open(trigger, (0, outline_menu_js_1.blockMenuItems)(action.choices, choose), button, this.doc.body);
            };
            trigger.addEventListener('click', open);
            trigger.addEventListener('keydown', e => { if (e.key === 'ArrowDown') {
                e.preventDefault();
                open(e);
            } });
        }
        showTagStatus(button, pending);
        row.append(button);
        if (button.disclosure)
            row.append(button.disclosure);
        this.tagButtons.set(host, button);
    }
    requestAutoEdit({ uuid, graph }) {
        if (this.disposed || !this.automatic() || !this.settings().inlineControls || !model_js_1.UUID_RE.test(uuid))
            return;
        if (this.activity && this.activity.uuid !== uuid)
            return; // user already moved away
        this.pendingAuto.set(uuid, { graph, expires: Date.now() + 15000 });
        this.schedule();
    }
    consumeAuto(state) {
        const ticket = this.pendingAuto.get(state.uuid);
        if (!ticket)
            return false;
        if (!this.automatic() || ticket.graph !== state.graph || ticket.expires < Date.now() || this.activity && this.activity.uuid !== state.uuid) {
            this.pendingAuto.delete(state.uuid);
            return false;
        }
        if (this.activity?.host && this.activity.host !== state.host)
            return false;
        this.pendingAuto.delete(state.uuid);
        state.mode = 'edit';
        state.autoOpened = true;
        state.leaveRequested = false;
        return true;
    }
    headerPlaced(host, root) { return (0, outline_host_js_1.headerPlaced)(host, root, 'll-layout-guide'); }
    validHost(host) { return host.isConnected && hostUuid(host) && !(0, outline_host_js_1.isReferenceSurface)(host) && !host.closest('.ll-outline-controls,[contenteditable=true]'); }
    beginBaseline() {
        const pending = this.baselineRead = new Map();
        return (graph, tags, nodes) => {
            if (this.baselineRead !== pending)
                return;
            this.baselineRead = null;
            if (this.disposed || !this.settings().inlineControls)
                return;
            const result = (0, outline_snapshot_js_1.taggedBaseline)(graph, tags, nodes);
            if (result && [...pending].some(([id, uuid]) => result.byId.has(id) || result.byUuid.has(uuid)))
                return;
            this.baseline = result;
            const current = this.snapshot?.value;
            if (current?.graph === graph)
                current.reads.baseline = this.baseline;
        };
    }
    dataChanged(scope) {
        // With no installed tags there are no block models or style hosts to age.
        // Unknown events, installation and graph changes still drop discovery.
        if (scope?.plain && this.snapshot?.value?.inv.tags.size === 0 && !this.states.size)
            return false;
        // A native reference view is hidden metadata, not its viewFor target.
        // Avoid cancelling slow, independent Slide discovery on page entry.
        if (scope?.nativeView && ![...this.modelCache.values()].some(entry => scope.uuids.has(entry.uuid) || [...scope.ids].some(id => entry.references.has(id) || entry.parents.has(id) || entry.structure?.has(id))))
            return false;
        // A native Journal can appear while the initial tagged read is in flight.
        // Accept that read only if every intervening ordinary identity is disjoint.
        if (this.baselineRead) {
            if (!scope?.plain || this.baselineRead.size + scope.rows.length > 1000)
                this.baselineRead = null;
            else
                for (const row of scope.rows) {
                    if (this.baselineRead.has(row.id) && this.baselineRead.get(row.id) !== row.uuid) {
                        this.baselineRead = null;
                        break;
                    }
                    this.baselineRead.set(row.id, row.uuid);
                }
        }
        if (this.baseline && (!scope || scope.rows.some(row => {
            const prior = this.baseline.byId.get(row.id);
            if (!scope.tagged?.has(row.uuid))
                return prior || this.baseline.byUuid.has(row.uuid);
            // A reported Slide parent may be unchanged. Only keep its initial
            // row behind the same full native verification as the loaded model.
            return !prior || !this.inventory || scope.rows.length === scope.tagged.size ||
                prior !== this.modelCache.get(row.uuid)?.model?.node;
        })))
            this.baseline = null;
        const settled = !this.running && !this.jobs.size && !this.pendingParents && !this.commitQueue.length;
        this.revision++;
        this.snapshot = null;
        this.jobs.clear();
        this.busyRetries = 0;
        if (!scope) {
            this.inventory = null;
            this.inventoryRead = null;
        }
        if (!scope || !this.inventory) {
            this.pendingParents = null;
            this.modelCache.clear();
            return true;
        }
        if (scope.tagged) {
            // A move under a Slide reports the Slide alongside its children. Delay
            // reuse until the independent native parent read confirms its inputs.
            for (const uuid of scope.tagged) {
                const node = this.modelCache.get(uuid)?.model?.node;
                if (!node || scope.rows.length === scope.tagged.size) {
                    this.pendingParents = null;
                    this.modelCache.clear();
                    return true;
                }
                (this.pendingParents ?? (this.pendingParents = new Map())).set(uuid, node);
            }
        }
        const dependencies = (0, refresh_scope_js_1.changedDependencies)(scope, this.modelCache);
        const changed = scope.rows.filter(row => !scope.tagged?.has(row.uuid));
        const ids = changed.map(row => row.id), uuids = new Set(changed.map(row => row.uuid));
        // If plain text cannot produce controls, keep a negative result without
        // sending it back over the bridge. Do not mask changes to dependants.
        // The classifier has already separated any tagged parents. Their
        // verification must still run even if every other row is plain.
        const plain = settled && (scope.plain || scope.tagged?.size) && !this.installer.busy && !this.lastError &&
            ![...this.states.values()].some(state => uuids.has(state.uuid)) &&
            changed.every(row => {
                const old = this.modelCache.get(row.uuid);
                if (old?.model || old?.action || old?.facts && old.facts.id !== row.id)
                    return false;
                if (this.assignTag && row.parent && this.inventory.inv.properties.has('structure')) {
                    const owner = this.modelCache.get(row.parent.uuid);
                    if (owner?.model?.types.some(t => ['publication', 'chapter', 'slide', 'group', 'browser'].includes(t)) || (!owner && old?.facts?.parent !== row.parent.id))
                        return false;
                }
                if (!row.parent)
                    return !dependencies.has(row.id);
                return (0, refresh_scope_js_1.plainParagraph)(row) && (old?.facts || this.modelCache.get(row.parent.uuid)?.facts?.id === row.parent.id);
            });
        let affected = Boolean(scope.tagged?.size);
        // Every revision gets fresh native reads. Only finished models whose actual
        // inputs survived the entire batch can be retained across revisions.
        for (const [uuid, entry] of this.modelCache) {
            if (uuids.has(uuid)) {
                if (!plain)
                    this.modelCache.delete(uuid);
            }
            else if (ids.includes(entry.facts?.id) ||
                ids.some(id => entry.references.has(id) || entry.structure?.has(id)) ||
                ids.some(id => dependencies.has(id) && entry.parents.has(id))) {
                this.modelCache.delete(uuid);
                affected = true;
            }
        }
        if (!plain)
            return true;
        for (const row of changed) {
            if (!row.parent)
                continue;
            if (this.modelCache.size >= 1000 && !this.modelCache.has(row.uuid))
                this.modelCache.delete(this.modelCache.keys().next().value);
            this.modelCache.set(row.uuid, { uuid: row.uuid, model: null, facts: (0, refresh_scope_js_1.parentFacts)(row),
                parents: new Set(), references: new Set() });
        }
        return affected;
    }
    // Logseq replaces entire windows of blocks while scrolling. When nothing
    // is mounted, discover the surviving window once after the burst. Bound
    // the delay for a continuous scroll and never postpone active controls.
    deferScrollingWindow() {
        if (this.lastScroll == null || this.states.size || this.pendingAuto.size || this.pendingTags.size || !this.snapshot?.value)
            return false;
        const now = Date.now();
        // A scroll event can arrive between a mutation and the next paint.
        // Recheck the latest scroll time before reading a window that may be gone.
        const remaining = this.lastScroll + 300 - now;
        if (remaining <= 0)
            return false;
        if (this.scrollTimer != null)
            return true;
        this.scrollDeadline ?? (this.scrollDeadline = now + 750);
        this.scrollTimer = setTimeout(() => {
            this.scrollTimer = null;
            if (Date.now() < this.scrollDeadline && this.deferScrollingWindow())
                return;
            this.scrollDeadline = null;
            void this.refresh();
        }, Math.max(0, Math.min(remaining, this.scrollDeadline - now)));
        return true;
    }
    scheduleDOM(hosts) {
        if (this.disposed || !this.doc || !this.settings().inlineControls)
            return;
        if (this.snapshot?.value?.inv?.tags.size === 0 && !this.states.size)
            return;
        const targets = hosts ?? new Set([...this.doc.querySelectorAll(outline_host_js_1.OUTLINE_HOST)]);
        for (const host of targets) {
            const uuid = hostUuid(host), cached = this.modelCache.get(uuid), button = this.tagButtons.get(host);
            if (button && (!this.validHost(host) || button.action.uuid !== uuid))
                this.removeTagButton(host);
            // The write lock blocks normal discovery. Restore only a disabled
            // indicator from the current graph, even if a DB event cleared the cache.
            if (this.pendingTags.size && this.lastGraph && this.validHost(host)) {
                const pending = this.pendingTags.get(tagTarget({ graph: this.lastGraph, uuid }));
                if (pending && !pending.verified) {
                    this.syncTagButton(host, { uuid, action: pending.action }, this.lastGraph);
                    continue;
                }
            }
            // Logseq can replace a row without a DB event. A row without a ribbon
            // may still own a structural action that needs to be mounted again.
            if (!this.states.has(host) && cached?.model === null && !cached.action && !button)
                continue;
            if (!this.validHost(host)) {
                if (this.states.has(host) && (0, outline_host_js_1.isReferenceSurface)(host))
                    this.pendingHosts.add(host);
                continue;
            }
            let state = this.states.get(host);
            const snapshot = this.snapshot?.value;
            if (state && state.uuid !== hostUuid(host)) {
                this.remove(state);
                this.states.delete(host);
                state = null;
            }
            if (state && state.uuid === hostUuid(host) && state.revision === this.revision && snapshot && state.graph === snapshot.graph && !this.installer.busy) {
                if (cached?.action && (!button?.isConnected || button.disclosure?.isConnected === false))
                    this.syncTagButton(host, cached, snapshot.graph);
                if (!this.headerPlaced(host, state.root))
                    this.attachRoot(host, state.root);
                this.hideDuplicates(state, snapshot.labels);
            }
            else if (!snapshot || state || !cached || cached.model || cached.action || button)
                this.pendingHosts.add(host);
        }
        if (this.pendingHosts.size && !this.domTimer && this.editDeadline == null)
            this.domTimer = setTimeout(() => { this.domTimer = null; if (!this.deferScrollingWindow())
                void this.refresh(false); }, 16);
    }
    // A new block can produce several DB events and DOM mutations. Keep the
    // revision invalidation immediate, but share one read after the burst.
    scheduleEdit() {
        if (this.disposed || !this.doc || !this.settings().inlineControls)
            return;
        const now = Date.now();
        this.editDeadline ?? (this.editDeadline = now + 1500);
        clearTimeout(this.domTimer);
        this.domTimer = null;
        clearTimeout(this.timer);
        this.timer = null;
        this.schedule(Math.max(0, Math.min(500, this.editDeadline - now)), false);
    }
    schedule(delay = 220, data = true) {
        if (this.disposed || !this.doc)
            return;
        if (data)
            this.dataChanged();
        const due = Date.now() + delay;
        if (this.timer && this.timerDue <= due)
            return;
        clearTimeout(this.timer);
        this.timerDue = due;
        this.timer = setTimeout(() => { this.timer = null; this.editDeadline = null; void this.refresh(); }, delay);
    }
    invalidate() { this.clearTagButtons(); clearTimeout(this.scrollTimer); this.scrollTimer = this.scrollDeadline = this.lastScroll = null; this.dataChanged(); this.guides?.clear(); this.pendingHosts.clear(); this.pendingAuto.clear(); this.activity = null; clearTimeout(this.activityTimer); this.menu?.close(false); this.picker?.close(false); this.generation++; this.lastError = null; for (const s of this.states.values())
        this.remove(s); this.states.clear(); this.schedule(220, false); }
    graphChanged() { this.lastGraph = null; this.invalidate(); }
    remove(state) {
        if (state.drafts?.size)
            this.detachedDrafts.set(JSON.stringify([state.graph, state.uuid]), state.drafts);
        if (state.root.contains(this.menu?.trigger))
            this.menu.close(false);
        if (state.root.contains(this.picker?.trigger))
            this.picker.close(false);
        state.host.querySelectorAll('.ll-outline-native-duplicate,.ll-outline-native-redundant').forEach(n => { if (owned(state.host, n))
            n.classList.remove('ll-outline-native-duplicate', 'll-outline-native-redundant'); });
        state.documentFallback?.remove();
        state.root.remove();
        state.host.classList.remove('ll-outline-header-host');
    }
    async readInventory(graph, reads) {
        const runtime = await this.getRuntime();
        const [edges, allProperties, freshTags] = runtime.tags.size ? await Promise.all([
            reads.parentEdges(), reads.allProperties(), reads.pullMany([...runtime.tags.values()].map(model_js_1.entityId))
        ]) : [[], [], []];
        const propertiesById = new Map(allProperties.map(p => [(0, model_js_1.entityId)(p), p]));
        const inv = { ...runtime, properties: new Map([...runtime.properties].map(([key, p]) => {
                const fresh = propertiesById.get((0, model_js_1.entityId)(p));
                return [key, fresh && (0, model_js_1.entityUuid)(fresh) === (0, model_js_1.entityUuid)(p) ? { ...p, ...fresh } : p];
            })) };
        const freshById = new Map(freshTags.map(t => [(0, model_js_1.entityId)(t), t]));
        const nativeInv = { ...inv, tags: new Map([...inv.tags].flatMap(([key, t]) => {
                const fresh = freshById.get((0, model_js_1.entityId)(t));
                return fresh && (0, model_js_1.entityUuid)(fresh) === (0, model_js_1.entityUuid)(t) ? [[key, fresh]] : [];
            })) };
        const counts = new Map();
        for (const p of allProperties)
            counts.set((0, model_js_1.entityTitle)(p), (counts.get((0, model_js_1.entityTitle)(p)) ?? 0) + 1);
        const labels = new Map([...inv.properties].filter(([, p]) => counts.get((0, model_js_1.entityTitle)(p)) === 1).map(([key, p]) => [(0, model_js_1.entityTitle)(p), key]));
        const definitions = new Set([...inv.tags.values(), ...inv.properties.values(), ...inv.choices.values()].map(model_js_1.entityUuid));
        return { graph, inv, nativeInv, edges, labels, definitions };
    }
    async definitionsFor(graph, reads) {
        if (this.inventory?.graph === graph)
            return this.inventory;
        if (this.inventoryRead?.graph === graph)
            return this.inventoryRead.promise;
        this.inventory = null;
        this.modelCache.clear();
        const slot = { graph };
        this.inventoryRead = slot;
        slot.promise = this.readInventory(graph, reads).then(value => {
            if (!this.disposed && this.inventoryRead === slot)
                this.inventory = value;
            return value;
        }).finally(() => { if (this.inventoryRead === slot)
            this.inventoryRead = null; });
        return slot.promise;
    }
    async readSnapshot() {
        if (this.snapshot)
            return this.snapshot.promise;
        const revision = this.revision, generation = this.generation, slot = {};
        this.snapshot = slot;
        slot.promise = (async () => {
            const graph = await this.gateway.graphToken();
            if (this.disposed || revision !== this.revision || generation !== this.generation)
                return null;
            const reads = (0, outline_snapshot_js_1.outlineReadSnapshot)(this.gateway);
            const inventory = await this.definitionsFor(graph, reads);
            if (this.disposed || revision !== this.revision || generation !== this.generation)
                return null;
            if (this.pendingParents) {
                const pending = this.pendingParents;
                const rows = await this.gateway.blocks([...pending.keys()]);
                if (this.disposed || revision !== this.revision || generation !== this.generation)
                    return null;
                const current = new Map(rows.map(node => [(0, model_js_1.entityUuid)(node), node]));
                if ([...pending].some(([uuid, node]) => !(0, refresh_scope_js_1.sameParent)(node, current.get(uuid)))) {
                    this.modelCache.clear();
                    this.baseline = null;
                }
                this.pendingParents = null;
            }
            if (this.baseline?.graph === graph)
                reads.baseline = this.baseline;
            const { inv, edges } = inventory;
            const structure = new Set();
            reads.firstSlideContext = (0, structure_context_js_1.createFirstSlideResolver)(inv, (0, outline_snapshot_js_1.trackOutlineReads)(reads, structure), { schema: this.schema, edges });
            const value = { ...inventory, revision, generation, reads, structure, work: new outline_snapshot_js_1.OutlineWorkQueue() };
            if (this.disposed || revision !== this.revision || generation !== this.generation)
                return null;
            slot.value = value;
            this.inv = inv;
            this.lastGraph = graph;
            return value;
        })().catch(error => { if (this.snapshot === slot)
            this.snapshot = null; throw error; });
        return slot.promise;
    }
    current(snapshot) {
        if (this.disposed || snapshot.revision !== this.revision || snapshot.generation !== this.generation || !this.settings().inlineControls)
            return false;
        // A native read-back can acquire the installer lock after discovery
        // starts. It need not write anything or emit another DB notification.
        if (this.installer.busy) {
            this.schedule(220, false);
            return false;
        }
        return true;
    }
    queueCommit(host, entry, snapshot) {
        return new Promise(resolve => {
            this.commitQueue.push({ host, entry, snapshot, resolve });
            if (!this.commitTimer && !this.committing)
                this.commitTimer = setTimeout(() => { this.commitTimer = null; void this.flushCommits(); }, 0);
        });
    }
    async flushCommits() {
        if (this.committing)
            return;
        this.committing = true;
        try {
            const graph = await this.gateway.graphToken();
            const batch = this.commitQueue.splice(0);
            if (this.installer.busy && !this.disposed)
                this.schedule(220, false);
            if (!this.disposed && batch.some(item => this.current(item.snapshot) && item.snapshot.graph !== graph))
                this.invalidate();
            for (const item of batch) {
                const { host, entry, snapshot, resolve } = item;
                try {
                    if (!this.current(snapshot) || graph !== snapshot.graph || !this.validHost(host) || hostUuid(host) !== entry.uuid) {
                        resolve(false);
                        continue;
                    }
                    let state = this.states.get(host);
                    this.syncTagButton(host, entry, graph);
                    if (state && (state.uuid !== entry.uuid || state.graph !== graph)) {
                        this.remove(state);
                        this.states.delete(host);
                        state = null;
                    }
                    if (!entry.model) {
                        if (state) {
                            this.remove(state);
                            this.states.delete(host);
                        }
                        resolve(true);
                        continue;
                    }
                    if (!state) {
                        state = this.mount(host, entry.model, graph);
                        if (!state) {
                            resolve(false);
                            continue;
                        }
                        this.states.set(host, state);
                    }
                    if (!this.headerPlaced(host, state.root))
                        this.attachRoot(host, state.root);
                    const signature = modelSignature(entry.model, snapshot.inv), opened = this.consumeAuto(state);
                    if ((opened || signature !== state.signature || state.viewStale) && !state.saving && !state.dirty && !(this.doc.activeElement?.matches?.('input[type=text],input[type=url],textarea') && state.root.contains(this.doc.activeElement))) {
                        state.model = entry.model;
                        state.signature = signature;
                        this.render(state, snapshot.inv);
                    }
                    state.entry = state.signature === signature ? entry : null;
                    state.nativeLecturerOnly = entry.lecturerOnly;
                    state.revision = snapshot.revision;
                    this.hideDuplicates(state, snapshot.labels);
                    resolve(true);
                }
                catch (error) {
                    resolve(false);
                    this.reportRefreshError(error, snapshot.generation);
                }
            }
            if (this.hintLecture) {
                const first = [...this.doc.querySelectorAll('.ll-tag-action')].find(button => button.action?.lecture === this.hintLecture);
                for (const button of this.tagButtons.values())
                    button.toggleAttribute('data-hint', button === first);
            }
            this.guides ?? (this.guides = new layout_guides_js_1.LayoutGuides(this.doc));
            this.refreshGuides();
        }
        catch (error) {
            for (const item of this.commitQueue.splice(0))
                item.resolve(false);
            this.reportRefreshError(error, this.generation);
        }
        finally {
            this.committing = false;
            if (this.commitQueue.length && !this.commitTimer)
                this.commitTimer = setTimeout(() => { this.commitTimer = null; void this.flushCommits(); }, 0);
        }
    }
    reportRefreshError(error, generation) { if (!this.disposed && generation === this.generation && this.lastError !== error.message) {
        this.lastError = error.message;
        this.onMessage('Inline controls paused: ' + error.message);
    } }
    /** A read that timed out while Logseq was busy is repeated with a growing delay; any other error is not. */
    retryBusyRead(error, generation, revision, attempt) {
        // Concurrent DOM waves can await the same native request. Only the first
        // timeout of a round schedules its retry and advances the backoff.
        if (this.disposed || generation !== this.generation || revision !== this.revision ||
            attempt !== this.busyRetries || !(0, async_js_1.isTimeoutError)(error))
            return false;
        const delay = BUSY_READ_RETRY_DELAYS_MS[this.busyRetries];
        if (delay == null)
            return false;
        this.busyRetries++;
        this.schedule(delay, false);
        return true;
    }
    async refresh(all = true) {
        if (this.disposed || !this.doc)
            return;
        if (!this.settings().inlineControls) {
            this.clearTagButtons();
            this.guides?.clear();
            for (const s of this.states.values())
                this.remove(s);
            this.states.clear();
            return;
        }
        if (this.installer.busy) {
            this.schedule(220, false);
            return;
        }
        const hosts = all ? [...this.doc.querySelectorAll(outline_host_js_1.OUTLINE_HOST)] : [...this.pendingHosts];
        this.pendingHosts.clear();
        const candidates = hosts.filter(h => this.validHost(h));
        for (const [host, button] of this.tagButtons)
            if (!this.validHost(host) || hostUuid(host) !== button.action.uuid)
                this.removeTagButton(host);
        for (const [host, state] of this.states)
            if (!host.isConnected || (0, outline_host_js_1.isReferenceSurface)(host)) {
                this.remove(state);
                this.states.delete(host);
            }
        if (!candidates.length) {
            this.refreshGuides();
            return;
        }
        this.activeRefreshes++;
        this.running = true;
        const generation = this.generation, revision = this.revision, attempt = this.busyRetries;
        try {
            const snapshot = await this.readSnapshot();
            if (!snapshot || !this.current(snapshot))
                return;
            if (!snapshot.inv.tags.size) {
                this.clearTagButtons();
                this.guides?.clear();
                for (const state of this.states.values())
                    this.remove(state);
                this.states.clear();
                return;
            }
            const targets = candidates.filter(host => {
                const uuid = hostUuid(host);
                if (snapshot.definitions.has(uuid))
                    return false;
                const entry = this.modelCache.get(uuid), state = this.states.get(host);
                if (!entry)
                    return true;
                if (!entry.model && !state && !entry.action && !this.tagButtons.has(host))
                    return false;
                if (state?.entry === entry && state.signature && state.uuid === uuid && state.graph === snapshot.graph &&
                    !state.viewStale && !state.saving && !state.dirty && !this.pendingAuto.has(uuid) &&
                    this.headerPlaced(host, state.root)) {
                    if (entry.action)
                        this.syncTagButton(host, entry, snapshot.graph);
                    state.revision = snapshot.revision;
                    return false;
                }
                return true;
            });
            const uuids = [...new Set(targets.map(hostUuid))];
            const missing = uuids.filter(uuid => !this.modelCache.has(uuid) && !this.jobs.has(uuid));
            // Publish job promises before awaiting the batch, so another DOM wave
            // can join existing reads while independently loading its new children.
            if (missing.length) {
                // Let confirmed tagged hosts render immediately. A slow read for
                // ordinary siblings must not delay the visible Slide controls.
                const known = snapshot.reads.baseline?.byUuid;
                const unknown = known ? missing.filter(uuid => !known.has(uuid)) : missing;
                const raw = unknown.length ? this.gateway.blocks(unknown).then(nodes => {
                    snapshot.reads.rememberBlocks(nodes);
                    return new Map(nodes.map(n => [(0, model_js_1.entityUuid)(n), n]));
                }) : null;
                for (const uuid of missing) {
                    const batch = known?.has(uuid) ? Promise.resolve(known) : raw;
                    const job = batch.then(nodes => snapshot.work.run(async () => {
                        if (!this.current(snapshot))
                            return null;
                        const node = nodes.get(uuid), references = new Set(), parents = new Set();
                        const reads = (0, outline_snapshot_js_1.trackOutlineReads)(snapshot.reads, references, parents);
                        const model = node ? await (0, outline_fields_js_1.outlineModel)(node, this.schema, snapshot.inv, reads, snapshot.edges) : null;
                        const structural = new native_structural_tags_js_1.StructuralTagResolver(reads, snapshot.nativeInv.tags, this.settings().nativeStructuralTags);
                        const context = model ? await structural.resolveForNode(model.node) : null;
                        const structure = model?.types.some(type => type === 'slide' || type === 'chapter') ? snapshot.structure : null;
                        const action = this.assignTag && node && (!model || model.context?.kind === 'contextual') ? await (0, structure_actions_js_1.structureAction)(node, this.schema, snapshot.nativeInv, snapshot.edges, reads) : null;
                        const entry = { uuid, model, action, facts: (0, refresh_scope_js_1.parentFacts)(node), parents, references, structure, lecturerOnly: model ? (0, native_properties_js_1.lecturerOnlyNode)(model.node, { ...snapshot.nativeInv, structuralContext: context }) : false };
                        if (this.current(snapshot)) {
                            if (this.modelCache.size >= 1000)
                                this.modelCache.delete(this.modelCache.keys().next().value);
                            this.modelCache.set(uuid, entry);
                        }
                        return entry;
                    }, ['slide', 'chapter'].some(kind => (0, model_js_1.referenceIds)((0, model_js_1.attr)(nodes.get(uuid), 'block/tags')).includes((0, model_js_1.entityId)(snapshot.inv.tags.get(kind)))))).finally(() => { if (this.jobs.get(uuid) === job)
                        this.jobs.delete(uuid); });
                    this.jobs.set(uuid, job);
                }
            }
            const commits = [];
            let failed = null;
            await Promise.all(targets.map(async (host) => {
                try {
                    const entry = await (this.modelCache.get(hostUuid(host)) ?? this.jobs.get(hostUuid(host)));
                    if (entry && this.current(snapshot))
                        commits.push(this.queueCommit(host, entry, snapshot));
                }
                catch (error) {
                    failed ?? (failed = error);
                    this.reportRefreshError(error, generation);
                }
            }));
            await Promise.all(commits);
            if (!commits.length && this.current(snapshot))
                this.refreshGuides();
            if (failed)
                this.retryBusyRead(failed, generation, revision, attempt);
            else if (all && this.current(snapshot) && this.busyRetries === attempt)
                this.busyRetries = 0;
        }
        catch (error) {
            this.reportRefreshError(error, generation);
            this.retryBusyRead(error, generation, revision, attempt);
        }
        finally {
            this.activeRefreshes--;
            this.running = this.activeRefreshes > 0;
        }
    }
    refreshGuides() {
        this.guides?.refresh(this.states.values(), { enabled: this.settings().enableStyles !== false, showLabels: this.settings().showLabels !== false });
    }
    mount(host, model, graph) {
        const root = el(this.doc, 'section');
        root.className = 'll-outline-controls';
        root.dataset.llNode = model.uuid;
        root.setAttribute('aria-label', 'Lecturer controls');
        this.attachRoot(host, root);
        for (const event of ['keydown', 'keyup', 'keypress', 'pointerdown', 'click'])
            root.addEventListener(event, e => e.stopPropagation());
        const draftKey = JSON.stringify([graph, model.uuid]);
        const drafts = this.detachedDrafts.get(draftKey) ?? new Map();
        this.detachedDrafts.delete(draftKey);
        return { host, root, uuid: model.uuid, graph, model, signature: null, native: false, saving: false, dirty: drafts.size > 0, drafts, revealed: new Set(), activeTab: (0, formatting_presentation_js_1.formattingEntry)(model).tab, mode: model.context?.kind === 'contextual' ? 'minimal' : (0, auto_editor_js_1.initialOutlineMode)(this.settings().outlineMode || appearance_js_1.DEFAULT_OUTLINE_MODE), pinned: false, leaveRequested: false };
    }
    attachRoot(host, root) {
        // A sibling above the native block content shares the existing style-label
        // row. Never insert controls into editable text or a descendant block.
        const focused = root.contains(this.doc.activeElement) ? this.doc.activeElement : null;
        host.classList.add('ll-outline-header-host');
        host.prepend(root);
        focused?.focus({ preventScroll: true });
    }
    hideDuplicates(state, labels) {
        this.placeDocumentFallback(state);
        const fields = new Set(state.model.context?.kind === 'contextual' ? [] : state.model.all.map(p => p.key));
        const disclosure = (0, native_properties_js_1.nativeDisclosure)(state.host, outline_host_js_1.OUTLINE_HOST);
        if (typeof disclosure === 'boolean')
            this.nativeRequests.set(state.host, disclosure);
        const requested = this.nativeRequests.get(state.host);
        const showNative = (0, native_properties_js_1.nativeFieldsVisible)({ manual: state.native, disclosure, requested });
        let foreignRows = false;
        for (const row of state.host.querySelectorAll(ROW)) {
            if (!owned(state.host, row) || row.closest('.ll-outline-controls'))
                continue;
            if (row.matches('.hidden-properties-toggle-row,' + native_properties_js_1.NATIVE_TOGGLE)) {
                // toggle(name,false) changes nothing when the class is absent; remove() would record a class
                // mutation on a native toggle, which the observer answers with this method again (todo.md P2).
                row.classList.toggle('ll-outline-native-duplicate', false);
                continue;
            }
            const title = row.getAttribute('data-property-title') || row.querySelector('.property-key-inner .property-k,.property-k')?.textContent?.trim();
            const matched = labels.get(title);
            const managed = fields.has(matched);
            if (!managed)
                foreignRows = true;
            row.classList.toggle('ll-outline-native-duplicate', !showNative && managed);
        }
        const hide = (0, native_properties_js_1.hideNativeControls)({ enabled: this.settings().compactNativeControls !== false,
            lecturerOnly: state.nativeLecturerOnly === true,
            manual: state.native, disclosure, requested, foreignRows });
        // Only the native control itself is hidden, never its surrounding properties
        // area. No translated strings, synthetic click handlers or data writes.
        const controls = [...state.host.querySelectorAll('.hidden-properties-toggle-row,' + native_properties_js_1.NATIVE_TOGGLE + ',.ls-new-property')];
        for (const control of controls) {
            if (!owned(state.host, control) || control.closest('.ll-outline-controls'))
                continue;
            const add = control.matches('.ls-new-property');
            const recognized = !add || (0, native_properties_js_1.nativeAddControl)(control) || Boolean((0, native_properties_js_1.nativeToggle)(control.querySelector('button')));
            const editable = Boolean(control.querySelector('input,textarea,[contenteditable=true],.property-pair'));
            const focused = control.contains(this.doc.activeElement);
            control.classList.toggle('ll-outline-native-redundant', hide && recognized && !editable && !focused);
        }
    }
    placeDocumentFallback(state) {
        if (!state.model.types.includes('app-component')) {
            state.documentFallback?.remove();
            return;
        }
        const hint = state.documentFallback ?? (state.documentFallback = (0, app_component_display_js_1.documentFallbackHint)(this.doc));
        const area = [...state.host.querySelectorAll('.block-children-container')].find(node => owned(state.host, node));
        if (area) {
            if (!(0, outline_host_js_1.placedBefore)(hint, area))
                area.before(hint);
        }
        else if (hint.parentElement !== state.root) {
            state.root.append(hint);
        }
    }
    /** Explicit, bounded diagnostics. Do not call refresh/hideDuplicates/render:
     * those change DOM state. Read the stored schema afresh, inspect, then return.
     */
    async diagnoseNativeControls(target = null) {
        const result = { capturedAt: new Date().toISOString(), nodes: [], notes: [] };
        if (this.disposed) {
            result.notes.push('Outline adapter is disposed.');
            return result;
        }
        if (!this.doc) {
            result.notes.push('Host document is inaccessible; use native Logseq controls.');
            return result;
        }
        if (!this.settings().inlineControls) {
            result.notes.push('Inline Lecturer controls are disabled. No mounted replacement UI is available.');
            return result;
        }
        if (this.installer.busy) {
            result.notes.push('A Lecturer operation is in progress. Retry after it finishes. No inspection was started.');
            return result;
        }
        const all = [...this.states.values()].filter(s => s.host.isConnected && s.root.isConnected && (!target || s === target));
        const selected = all.slice(0, 25);
        if (all.length > selected.length)
            result.notes.push(`Inspected the first ${selected.length} of ${all.length} mounted surfaces. Use the block menu for a specific surface.`);
        if (!selected.length) {
            result.notes.push(target ? 'Selected surface is no longer mounted. Open its menu again.' : 'No mounted Lecturer controls found. Navigate to a tagged page and retry.');
            return result;
        }
        const generation = this.generation, graph = await this.gateway.graphToken();
        const guard = async () => {
            if (this.disposed || generation !== this.generation || graph !== await this.gateway.graphToken())
                throw new Error('Graph or outline context changed during diagnostics. No snapshot was published; run diagnostics again.');
            if (this.installer.busy)
                throw new Error('Lecturer operation started during diagnostics. Retry when idle.');
        };
        const inv = await this.getRuntime(), allProperties = await this.gateway.allProperties();
        await guard();
        const fresh = await this.gateway.pullMany([...inv.tags.values()].map(model_js_1.entityId));
        await guard();
        const entities = new Map([...fresh, ...allProperties].map(e => [(0, model_js_1.entityId)(e), e]));
        const nativeInv = { ...inv, tags: new Map([...inv.tags].flatMap(([key, t]) => {
                const e = entities.get((0, model_js_1.entityId)(t));
                return e && (0, model_js_1.entityUuid)(e) === (0, model_js_1.entityUuid)(t) ? [[key, e]] : [];
            })) };
        const structural = new native_structural_tags_js_1.StructuralTagResolver(this.gateway, nativeInv.tags, this.settings().nativeStructuralTags);
        const labels = (0, native_diagnostics_js_1.diagnosticLabels)(inv, allProperties), scopes = new Map(), missing = new Set();
        for (const state of selected) {
            if (state.graph !== graph)
                throw new Error('Mounted controls belong to a different graph. Wait for refresh and retry.');
            const node = await this.gateway.block(state.uuid);
            await guard();
            nativeInv.structuralContext = await structural.resolveForNode(node);
            await guard();
            for (const [id, e] of structural.entities)
                entities.set(id, e);
            const scope = (0, native_properties_js_1.assessLecturerOnlyNode)(node, nativeInv);
            scopes.set(state, scope);
            for (const r of scope.reasons)
                for (const id of [r.entityId, r.ownerId])
                    if (Number.isInteger(id) && !entities.has(id))
                        missing.add(id);
        }
        // Read identifiers for evidence only; a lookup failure must never relax the guard.
        if (missing.size) {
            const ids = [...missing].slice(0, 200);
            if (ids.length < missing.size)
                result.notes.push('Identifier lookup limited to 200 referenced definitions; remaining evidence uses graph-local entity IDs.');
            try {
                for (const e of await this.gateway.pullMany(ids))
                    entities.set((0, model_js_1.entityId)(e), e);
            }
            catch {
                result.notes.push('Some identifier lookups failed. Unresolved definitions remain blocked and are reported by entity ID.');
            }
            await guard();
        }
        for (const state of selected) {
            if (!state.host.isConnected || !state.root.isConnected || this.states.get(state.host) !== state || hostUuid(state.host) !== state.uuid) {
                result.notes.push('A surface was replaced during inspection and was skipped. Retry from its current menu.');
                continue;
            }
            const scope = scopes.get(state);
            scope.reasons = (0, native_diagnostics_js_1.enrichIdentityReasons)(scope.reasons, entities);
            if (scope.structural)
                scope.structural.recognized = (0, native_diagnostics_js_1.enrichIdentityReasons)(scope.structural.recognized, entities);
            const surface = (0, native_diagnostics_js_1.inspectNativeSurface)({ ...state, scope, requested: this.nativeRequests.get(state.host) }, labels, this.settings());
            result.nodes.push(surface);
        }
        await guard();
        return result;
    }
    setDefaultMode(mode) {
        if (!['auto', 'minimal', 'edit'].includes(mode))
            return;
        this.pendingAuto.clear();
        for (const state of this.states.values())
            if (!state.saving && !state.dirty && !state.error) {
                state.mode = state.model.context?.kind === 'contextual' ? 'minimal' : (0, auto_editor_js_1.initialOutlineMode)(mode);
                state.pinned = false;
                this.render(state, this.inv);
            }
    }
    render(state, inv) {
        const { root, model } = state;
        state.viewStale = false;
        const displayValues = { ...model.values, ...Object.fromEntries([...state.drafts].map(([key, draft]) => [key, draft.input])) };
        const displayModel = { ...model, values: displayValues, visible: model.all.filter(p => (0, field_ui_js_1.fieldIsVisible)(p, displayValues)) };
        // A post-save rerender already reflects this model. Do not close a new
        // picker merely because the debounced observer reads the same state later.
        state.signature = modelSignature(model, inv);
        if (root.contains(this.menu?.trigger))
            this.menu.close(false);
        if (root.contains(this.picker?.trigger))
            this.picker.close(false);
        const contentFormatting = model.context?.kind === 'contextual';
        const appComponent = model.types.includes('app-component');
        const values = (0, compact_values_js_1.compactValues)(model, inv).filter(value => !(0, ribbon_model_js_1.ribbonFieldUsesNativeEditor)(value.key) && (!appComponent || value.key !== 'app_component_id'));
        const renderId = (state.renderId ?? 0) + 1;
        state.renderId = renderId;
        root.replaceChildren();
        root.dataset.llMode = state.mode;
        root.dataset.llContextual = String(model.context?.kind === 'contextual');
        root.dataset.llHasValues = String(values.length > 0);
        this.updateContextActivity(state);
        const line = el(this.doc, 'div');
        line.className = 'll-topline';
        root.append(line);
        const typeLabel = appComponent ? (0, app_component_display_js_1.appComponentTitle)(this.doc, displayValues.app_component_id) : el(this.doc, 'span');
        if (!appComponent)
            typeLabel.className = 'll-type-label';
        const reference = slideReferenceBadge(this.doc, model, this.settings());
        if (reference)
            line.append(reference);
        line.append(typeLabel);
        const grid = el(this.doc, 'div');
        grid.className = state.mode === 'minimal' ? 'll-value-summary' : 'll-control-grid';
        if (state.mode !== 'minimal') {
            const notice = (0, ribbon_view_js_1.retiredValuesNotice)(this.doc, (0, ribbon_model_js_1.ribbonRetiredValues)(this.schema, (0, authoring_scope_js_1.retiredInputDiagnostics)(this.schema, model.types, model.storedValues), model.storedValues));
            if (notice)
                root.append(notice);
        }
        if (state.mode === 'minimal')
            line.append(grid);
        else {
            root.append(grid);
            if (contentFormatting) {
                const scope = el(this.doc, 'p', 'Settings apply to matching content in this whole Logseq block.');
                scope.className = 'll-formatting-scope';
                root.insertBefore(scope, grid);
            }
        }
        const retirement = '';
        const status = el(this.doc, 'span', state.feedback || model.conflict || retirement);
        status.className = 'll-status';
        status.setAttribute('aria-live', 'polite');
        if (state.error || model.conflict)
            status.classList.add('ll-error');
        const feedback = (text, error = false) => { state.feedback = text; state.error = error; status.textContent = text; status.classList.toggle('ll-error', error); };
        const focusAction = () => root.querySelector('.ll-mode-button')?.focus({ preventScroll: true });
        const save = async (spec, input, baseline = state.model) => {
            if (state.saving || !root.isConnected || this.disposed)
                return false;
            state.saving = true;
            state.errorField = null;
            feedback('Saving...');
            root.querySelectorAll('input,textarea,select,button').forEach(n => n.disabled = true);
            let phase = 'Preparing property';
            const waiting = setTimeout(() => { if (state.saving && !this.disposed) {
                feedback(`Still waiting: ${phase}. The write is not retried; check Diagnostics if this persists.`);
                this.onMessage(`Inline edit pending for ${spec.label}: ${phase}. No automatic retry.`);
            } }, 8000);
            try {
                const stored = await this.ribbonSaves.enqueue(async () => (0, outline_fields_js_1.saveOutlineField)({ gateway: this.gateway, installer: this.installer, schema: this.schema, inv, model: baseline, graph: state.graph, key: spec.key, input, visibilityMigration: this.visibilityMigration, defaultSettings: await this.getDefaultSettings(state.graph), onProgress: next => { phase = next; feedback(next + '...'); } }));
                if (this.disposed || !root.isConnected)
                    return false;
                phase = 'Updating controls';
                feedback('Updating controls...');
                // Keep the current display until the scheduled revision refresh recomputes
                // the Lecture references from native read-back.
                const reads = (0, outline_snapshot_js_1.outlineReadSnapshot)(this.gateway);
                reads.firstSlideContext = async () => ({ firstSlide: state.model.values.$firstSlide ?? null, reference: state.model.values.$slideReference ?? null, chapter: state.model.values.$chapterStartReference });
                const refreshed = await (0, outline_fields_js_1.outlineModel)(stored.node, this.schema, inv, reads, stored.edges);
                if (state.graph !== await this.gateway.graphToken())
                    throw new Error('Graph changed after saving.');
                if (refreshed)
                    state.model = refreshed;
                state.drafts.delete(spec.key);
                state.dirty = state.drafts.size > 0;
                state.signature = null;
                feedback(state.dirty ? 'Unsaved changes' : '');
                return true;
            }
            catch (e) {
                state.errorField = spec.key;
                feedback(e.message, true);
                this.onMessage('Inline edit: ' + e.message);
                return false;
            }
            finally {
                clearTimeout(waiting);
                state.saving = false;
                if (!this.disposed && root.isConnected)
                    root.querySelectorAll('input,textarea,select,button').forEach(n => n.disabled = false);
                this.schedule();
            }
        };
        const saveText = async (spec, draft, automatic = false) => {
            if (!draft || automatic && (!draft.userEdited || draft.lineage?.failed))
                return false;
            draft.lineage ?? (draft.lineage = {});
            draft.lineage.started = true;
            feedback('Saving...');
            try {
                return await this.ribbonSaves.requestSave(state.drafts, spec.key, draft, verified => {
                    const baseline = (0, outline_fields_js_1.isOutputCaption)(spec.key) ? state.model : verified ? { ...draft.model, node: verified.node, storedValues: { ...draft.model.storedValues, [spec.key]: verified.stored } } : draft.model;
                    return Promise.resolve(this.getDefaultSettings(state.graph)).then(defaultSettings => (0, outline_fields_js_1.saveRibbonText)({
                        gateway: this.gateway, installer: this.installer, schema: this.schema, inv, model: baseline, graph: state.graph,
                        key: spec.key, input: (0, authoring_contract_js_1.completeLength)(spec, draft.input), visibilityMigration: this.visibilityMigration, defaultSettings
                    }));
                }, verified => {
                    const changes = verified.captionChanges ?? { [spec.key]: verified.stored };
                    const node = { ...state.model.node };
                    for (const key of Object.keys(changes)) {
                        const ident = (0, model_js_1.entityIdent)(inv.properties.get(key)), raw = (0, model_js_1.attr)(verified.node, ident);
                        if (raw === undefined)
                            delete node[ident];
                        else
                            node[ident] = raw;
                    }
                    state.model = { ...state.model, node, storedValues: { ...state.model.storedValues, ...changes },
                        values: { ...state.model.values, ...changes } };
                    state.dirty = state.drafts.size > 0;
                    state.signature = modelSignature(state.model, inv);
                    if (state.errorField === spec.key)
                        state.errorField = null;
                    state.updateIndicators?.();
                    state.feedback = state.dirty ? 'Unsaved changes' : 'Saved';
                    if (state.renderId === renderId) {
                        // A completed length is shown at once, even while focus is in the next control and no re-render runs.
                        const completed = (0, authoring_contract_js_1.completeLength)(spec, draft.input), field = root.querySelector(`[data-ll-field="${spec.key}"] input`);
                        if (completed !== draft.input && field && field !== this.doc.activeElement && field.value === draft.input)
                            field.value = completed;
                        feedback(state.feedback);
                        modeButton.setAttribute('aria-label', state.dirty ? 'Save changes and close' : 'Finish editing');
                        modeButton.title = modeButton.getAttribute('aria-label');
                        // A saved value can make fields appear or disappear (for example Crop to fill beside a fixed
                        // width and height). Re-render then, keeping focus where the author moved it, unless other
                        // drafts are open; in that case the next refresh renders once focus leaves the text field.
                        const values = { ...state.model.values, ...pendingValues() };
                        const fresh = (0, ribbon_model_js_1.ribbonModel)(this.schema, { ...state.model, values, visible: state.model.all.filter(p => (0, field_ui_js_1.fieldIsVisible)(p, values)) }, { active: state.activeTab, revealed: state.revealed, pending: pendingValues(), split: state.split });
                        if (fresh.fields.map(p => p.key).join() !== ribbon.fields.map(p => p.key).join()) {
                            const activeKey = root.contains(this.doc.activeElement) ? this.doc.activeElement.closest('[data-ll-field]')?.dataset.llField : null;
                            if (!state.dirty && !state.saving && !this.disposed && root.isConnected) {
                                this.render(state, inv);
                                if (activeKey)
                                    focusField(activeKey);
                            }
                            else
                                state.viewStale = true;
                        }
                    }
                    this.schedule();
                }, automatic);
            }
            catch (error) {
                state.errorField = spec.key;
                feedback(error.message, true);
                this.onMessage('Inline edit: ' + error.message);
                return false;
            }
        };
        const saveDrafts = async (close = false) => {
            if (state.renderId !== renderId || state.saving)
                return;
            let savedCount = 0;
            for (const [key, draft] of [...state.drafts]) {
                const spec = model.all.find(p => p.key === key);
                if (!spec) {
                    feedback('Field is no longer editable; refresh and review.', true);
                    return;
                }
                if (!await (draft.userEdited ? saveText(spec, draft) : save(spec, draft.input, draft.model))) {
                    state.feedback = `${savedCount} saved; ${state.drafts.size} remaining. ${state.feedback}`;
                    this.render(state, inv);
                    return;
                }
                savedCount++;
            }
            if (this.disposed || !root.isConnected)
                return;
            state.presetDraft = false;
            if (close) {
                state.mode = 'minimal';
                state.pinned = false;
            }
            this.render(state, inv);
            if (!this.automatic() || !state.leaveRequested)
                focusAction();
            this.collapseInactive();
        };
        const immediate = async (spec, input) => {
            if (state.renderId !== renderId || state.saving)
                return;
            if (state.presetDraft) {
                const prior = state.drafts.get(spec.key);
                state.drafts.set(spec.key, { input, model: prior?.model ?? state.model });
                state.dirty = true;
                this.render(state, inv);
                return;
            }
            await save(spec, input);
            if (this.disposed || !root.isConnected)
                return;
            this.render(state, inv);
            if (!this.automatic() || !state.leaveRequested)
                focusField(spec.key);
            this.collapseInactive();
        };
        // Linked, alignment and Join edits write several existing fields in order; a failure stops and reports.
        const immediateMany = async (writes, after) => {
            if (state.renderId !== renderId || state.saving || !writes.length)
                return;
            if (state.presetDraft) {
                for (const w of writes) {
                    const prior = state.drafts.get(w.key);
                    state.drafts.set(w.key, { input: w.input, model: prior?.model ?? state.model });
                }
                state.dirty = true;
                after?.();
                this.render(state, inv);
                return;
            }
            let done = 0;
            for (const w of writes) {
                const spec = model.all.find(p => p.key === w.key);
                if (!spec || !await save(spec, w.input)) {
                    if (done)
                        state.feedback = `${done} of ${writes.length} changes saved. ${state.feedback}`;
                    break;
                }
                done++;
            }
            if (done === writes.length)
                after?.();
            if (this.disposed || !root.isConnected)
                return;
            this.render(state, inv);
            this.collapseInactive();
        };
        const pendingValues = () => Object.fromEntries([...state.drafts].map(([key, draft]) => [key, draft.input]));
        state.split ?? (state.split = new Set());
        const ribbon = (0, ribbon_model_js_1.ribbonModel)(this.schema, displayModel, { active: state.activeTab, revealed: state.revealed, pending: pendingValues(), split: state.split });
        const updateIndicators = () => { const pending = pendingValues(), fresh = (0, ribbon_model_js_1.ribbonModel)(this.schema, { ...displayModel, storedValues: state.model.storedValues }, { active: state.activeTab, revealed: state.revealed, pending, split: state.split }); for (const tab of fresh.tabs) {
            const button = root.querySelector(`[data-ll-tab="${tab.key}"]`);
            if (button)
                (0, ribbon_view_js_1.updateTabIndicator)(button, tab);
        } for (const field of root.querySelectorAll('[data-ll-field]'))
            (0, ribbon_view_js_1.markFieldValue)(field, (0, ribbon_model_js_1.fieldValueState)(state.model, field.dataset.llField, pending)); (0, ribbon_view_js_1.updateDetailIndicators)(root, state.errorField); };
        state.updateIndicators = updateIndicators;
        state.activeTab = ribbon.active;
        if (!appComponent && state.mode === 'edit') {
            typeLabel.textContent = contentFormatting ? (0, formatting_presentation_js_1.formattingEntry)(model).label : ribbon.label;
            typeLabel.dataset.llHeading = 'true';
            typeLabel.style.display = 'inline';
        }
        const focusTarget = key => { const field = root.querySelector(`[data-ll-field="${key}"]:not([hidden])`) ?? root.querySelector(`[data-ll-also~="${key}"]`); return field?.querySelector('.ll-choice button[tabindex="0"],.ll-choice button,input:not([hidden]),select:not([hidden]),textarea,button') ?? null; };
        const focusField = key => focusTarget(key)?.focus({ preventScroll: true });
        const revealField = key => { const spec = model.all.find(p => p.key === key); if (!spec)
            return; state.revealed.add(key); const tab = (0, ribbon_model_js_1.ribbonPosition)(spec, displayValues, model.types); if (!['header', 'visibility'].includes(tab))
            state.activeTab = tab; state.leaveRequested = false; this.render(state, inv); const field = root.querySelector(`[data-ll-field="${key}"]`); for (let p = field?.parentElement; p && p !== root; p = p.parentElement)
            if (p.tagName === 'DETAILS') {
                p.open = true;
                state.detail = p.dataset.llDetail;
            } focusField(key); };
        if (state.mode !== 'minimal') {
            const nav = (0, ribbon_view_js_1.ribbonNavigation)(this.doc, ribbon, grid, key => { state.activeTab = key; this.render(state, inv); root.querySelector(`[data-ll-tab="${key}"]`)?.focus({ preventScroll: true }); });
            root.insertBefore(nav, grid);
            if (state.dirty) {
                const pending = el(this.doc, 'span', `Unsaved changes: ${state.drafts.size}`);
                pending.className = 'll-draft-status';
                pending.setAttribute('role', 'status');
                line.append(pending);
                const commit = el(this.doc, 'button', 'Save changes'), discard = el(this.doc, 'button', 'Discard drafts');
                commit.type = discard.type = 'button';
                commit.dataset.llExplicitCommit = discard.dataset.llExplicitCommit = 'true';
                commit.addEventListener('click', () => void saveDrafts());
                discard.addEventListener('click', () => { state.drafts.clear(); state.dirty = false; state.presetDraft = false; state.feedback = ''; state.error = false; this.render(state, inv); });
                line.append(commit, discard);
            }
        }
        const groups = new Map(), wrapTarget = new Map();
        const fieldContainer = spec => {
            const info = (0, ribbon_model_js_1.ribbonPlacement)(spec, displayValues, model.types);
            if (['header', 'visibility'].includes(info.tab))
                return line;
            if (!groups.has(info.key)) {
                const group = (0, ribbon_view_js_1.ribbonGroup)(this.doc, info);
                grid.append(group);
                groups.set(info.key, group);
            }
            wrapTarget.set(spec.key, ribbon.groups.find(g => g.key === info.key)?.target ?? null);
            return (0, ribbon_view_js_1.ribbonFieldContainer)(this.doc, groups.get(info.key), info, state);
        };
        const help = (wrap, spec, control) => (0, property_help_js_1.appendPropertyHelp)(wrap, (0, ribbon_model_js_1.ribbonHelpProperty)(spec, displayValues), { value: displayValues[spec.key], control });
        if (state.mode === 'minimal') {
            grid.hidden = values.length === 0;
            for (const [i, p] of values.entries()) {
                if (i) {
                    const dot = el(this.doc, 'span', String.fromCharCode(183));
                    dot.className = 'll-value-separator';
                    dot.setAttribute('aria-hidden', 'true');
                    grid.append(dot);
                }
                const value = el(this.doc, 'span');
                value.className = 'll-value-item';
                const glyph = (0, property_glyph_js_1.propertyGlyph)(this.doc, model.all.find(spec => spec.key === p.key));
                if (glyph)
                    value.append(glyph);
                const text = el(this.doc, 'span', model.context?.kind === 'contextual' ? `${model.all.find(spec => spec.key === p.key)?.label}: ${p.text}` : p.text);
                text.className = 'll-value-text';
                value.append(text);
                value.dataset.llValue = p.key;
                value.title = `${p.label}: ${p.text}`;
                value.setAttribute('role', 'group');
                value.setAttribute('aria-label', value.title);
                grid.append(value);
            }
            grid.setAttribute('aria-label', 'Stored Lecturer values');
        }
        else
            for (const spec of [...ribbon.fields, ...ribbon.header]) {
                const wrap = el(this.doc, 'div');
                wrap.className = 'll-control-field';
                wrap.dataset.llField = spec.key;
                fieldContainer(spec).append(wrap);
                const role = ribbon.roles?.get(spec.key), link = role ? ribbon.links.get(role.link) : null;
                if (spec.key === 'valign' && ribbon.fields.some(p => p.key === 'halign')) {
                    wrap.hidden = true;
                    continue;
                }
                const fieldName = role?.role === 'linked' && !link.setting.shared ? link.setting.label : role?.role === 'linear' ? 'Linear in document' : (0, ribbon_model_js_1.ribbonFieldLabel)(spec, (0, model_js_1.authoredTitle)(spec, inv.properties.get(spec.key)) || spec.label);
                const label = el(this.doc, 'span');
                (0, property_glyph_js_1.labelWithGlyph)(label, spec, fieldName);
                label.classList.add('ll-field-label');
                wrap.append(label);
                // A field named like its group shows the group title only; the label keeps the value word.
                const placed = (0, ribbon_model_js_1.ribbonPlacement)(spec, displayValues, model.types);
                if (!placed.detail && fieldName === placed.label)
                    label.dataset.llRepeatsGroup = 'true';
                // The date or text input follows the Date segments on the same line; the segments name it.
                if (placed.label === 'Date' && ['publication_date', 'date_label'].includes(spec.key))
                    label.classList.add('ll-visually-hidden');
                const size = (0, ribbon_model_js_1.ribbonFieldSize)(spec);
                if (size)
                    wrap.dataset.llSize = size;
                if (wrapTarget.has(spec.key))
                    (0, ribbon_view_js_1.markFieldScope)(this.doc, wrap, (0, ribbon_model_js_1.ribbonFieldScope)(ribbon, spec), wrapTarget.get(spec.key));
                const hint = (0, additional_fields_js_1.inactiveHint)(spec, this.schema, displayValues);
                if (hint) {
                    wrap.dataset.llInactive = 'true';
                    const note = el(this.doc, 'small', hint);
                    note.className = 'll-inactive-note';
                    wrap.append(note);
                }
                if (spec.type === 'node') {
                    // A reference shows the referenced title, or None, and Choose opens the existing reference editing.
                    const title = (0, compact_values_js_1.displayStoredValue)(spec, model.storedValues?.[spec.key], inv) || 'None';
                    const chip = el(this.doc, 'span', title);
                    chip.className = 'll-reference-chip';
                    chip.dataset.llEmpty = String(title === 'None');
                    const choose = el(this.doc, 'button', 'Choose');
                    choose.type = 'button';
                    choose.className = 'll-delegated-field';
                    choose.setAttribute('aria-label', 'Choose ' + fieldName + ', currently ' + title);
                    choose.addEventListener('click', () => { void (async () => { if (state.graph !== await this.gateway.graphToken())
                        throw new Error('Graph changed. Refresh the controls.'); await this.openInspector(state.uuid, spec.key); })().catch(e => feedback(e.message, true)); });
                    const line = el(this.doc, 'span');
                    line.className = 'll-reference-line';
                    line.append(chip, choose);
                    wrap.append(line);
                    help(wrap, spec);
                    continue;
                }
                if (!spec.choices && spec.cardinality === 'many') {
                    const native = el(this.doc, 'button', 'Edit in More settings');
                    native.type = 'button';
                    native.className = 'll-delegated-field';
                    if (model.values[spec.key] != null) {
                        const stored = el(this.doc, 'span', String(model.values[spec.key]));
                        stored.className = 'll-delegated-value';
                        wrap.append(stored);
                    }
                    native.addEventListener('click', () => { void (async () => { if (state.graph !== await this.gateway.graphToken())
                        throw new Error('Graph changed. Refresh the controls.'); await this.openInspector(state.uuid, spec.key); })().catch(e => feedback(e.message, true)); });
                    wrap.append(native);
                    help(wrap, spec);
                    continue;
                }
                const value = displayValues[spec.key] ?? ((0, outline_fields_js_1.isOutputCaption)(spec.key) ? displayValues.figure_caption : undefined);
                const rememberDraft = (input, userEdited = false, initial) => {
                    const prior = state.drafts.get(spec.key);
                    if (userEdited && input === initial && !prior?.lineage?.started)
                        state.drafts.delete(spec.key);
                    else
                        state.drafts.set(spec.key, { input, model: prior?.model ?? state.model, lineage: prior?.lineage ?? {}, userEdited });
                    state.dirty = state.drafts.size > 0;
                    updateIndicators();
                    feedback(state.dirty ? 'Unsaved changes' : '');
                    modeButton.title = state.dirty ? 'Save changes and close' : 'Finish editing';
                    modeButton.setAttribute('aria-label', modeButton.title);
                };
                if (spec.validation === 'json-artifact-list') {
                    const control = (0, artifact_list_control_js_1.artifactListControl)(this.doc, spec, value, raw => { rememberDraft(raw); commit.hidden = false; });
                    const commit = el(this.doc, 'button', 'Save');
                    commit.type = 'button';
                    commit.hidden = !state.drafts.has(spec.key);
                    commit.addEventListener('click', async () => {
                        const draft = state.drafts.get(spec.key);
                        if (!draft)
                            return;
                        await save(spec, draft.input, draft.model);
                        if (!this.disposed && root.isConnected) {
                            this.render(state, inv);
                            focusField(spec.key);
                        }
                    });
                    wrap.append(control.root, commit);
                    help(wrap, spec, control.entry);
                    continue;
                }
                const numberControl = spec.type === 'number' ? (0, ribbon_model_js_1.ribbonControl)(spec, displayValues, value) : null;
                if (spec.key === 'outputs' || numberControl?.form === 'segments') {
                    const control = numberControl ?? (0, ribbon_model_js_1.ribbonControl)(spec, displayValues, value);
                    const visual = (0, ribbon_view_js_1.ribbonChoiceControl)(this.doc, control, { label: fieldName, commit: input => immediate(spec, input), unsetLabel: 'Use defaults', valueWord: spec.key === 'outputs' });
                    wrap.append(visual);
                    (0, ribbon_view_js_1.placeValueWord)(label, visual);
                }
                else if (spec.choices && spec.cardinality === 'many') {
                    const box = el(this.doc, 'span');
                    box.className = 'll-multi';
                    wrap.append(box);
                    box.setAttribute('role', 'group');
                    box.setAttribute('aria-label', label.textContent);
                    const current = new Set(Array.isArray(value) ? value : []);
                    if ([...current].some(v => !spec.choices.some(c => c.key === v))) {
                        wrap.append(el(this.doc, 'span', 'Custom values: edit in Native fields'));
                        continue;
                    }
                    for (const c of (0, field_ui_js_1.availableChoices)(spec, displayValues, value)) {
                        const item = el(this.doc, 'label'), input = el(this.doc, 'input');
                        input.type = 'checkbox';
                        input.checked = current.has(c.key);
                        input.value = c.key;
                        input.setAttribute('aria-label', c.label);
                        item.append(input, this.doc.createTextNode((0, model_js_1.entityTitle)(inv.choices.get(c.uuid)) || c.label));
                        box.append(item);
                        input.addEventListener('change', () => immediate(spec, [...box.querySelectorAll('input:checked')].map(n => n.value)));
                    }
                }
                else if (spec.choices || spec.type === 'checkbox') {
                    const select = el(this.doc, 'select');
                    select.setAttribute('aria-label', spec.label);
                    wrap.append(select);
                    const menu = (0, ribbon_model_js_1.ribbonSelectState)(spec, value, displayValues), options = menu.choices;
                    if (menu.empty) {
                        const empty = el(this.doc, 'option', menu.empty.label);
                        empty.value = menu.empty.key;
                        select.append(empty);
                    }
                    for (const c of options) {
                        const option = el(this.doc, 'option', (0, ribbon_model_js_1.ribbonChoiceLabel)(spec, c.key, spec.choices ? (0, model_js_1.entityTitle)(inv.choices.get(c.uuid)) || c.label : c.label, value, displayValues));
                        option.value = c.key;
                        option.disabled = Boolean(spec.choices && !inv.choices.has(c.uuid));
                        select.append(option);
                    }
                    if (value != null && !options.some(c => c.key === String(value))) {
                        const unknown = el(this.doc, 'option', 'Unknown / conflicting value');
                        unknown.value = String(value);
                        unknown.disabled = true;
                        select.append(unknown);
                    }
                    select.value = menu.value;
                    select.addEventListener('change', () => immediate(spec, select.value));
                    // A linked Layout that holds a presentation-only layout shows it as the linked value.
                    const shown = role?.role === 'linked' && spec.key === link?.setting.shared && link.presentationOnly ? link.presentationOnly : value;
                    const control = role?.role === 'linear' ? (0, ribbon_linking_js_1.linearControl)(link, value) : (0, ribbon_model_js_1.ribbonControl)(spec, displayValues, shown);
                    const commitChoice = input => { if (role?.role === 'linear')
                        return control.locked ? undefined : immediateMany((0, ribbon_linking_js_1.linearInDocument)(value !== 'flow')); if (role?.role !== 'linked')
                        return immediate(spec, input); const plan = (0, ribbon_linking_js_1.linkedEdit)(link.setting, input, state.model.storedValues); return plan.length === 1 && plan[0].key === spec.key ? immediate(spec, input) : immediateMany(plan); };
                    if (control.form === 'grid' && spec.key === 'halign') {
                        const v = model.all.find(p => p.key === 'valign');
                        if (v && ribbon.fields.some(p => p.key === 'valign')) {
                            wrap.dataset.llAlso = 'valign';
                            label.classList.add('ll-visually-hidden');
                            select.hidden = true;
                            wrap.insertBefore((0, ribbon_view_js_1.ribbonAlignGrid)(this.doc, { h: control, v: (0, ribbon_model_js_1.ribbonControl)(v, displayValues, displayValues.valign) }, writes => immediateMany(writes)), select);
                        }
                    }
                    else if (['toggle', 'segments', 'gallery', 'swatches'].includes(control.form)) {
                        select.hidden = true;
                        if (control.form === 'toggle')
                            label.classList.add('ll-visually-hidden');
                        const visual = (0, ribbon_view_js_1.ribbonChoiceControl)(this.doc, control, { label: control.label ?? fieldName, commit: commitChoice, valueWord: ['gallery', 'swatches'].includes(control.form) || ['visibility', 'structure'].includes(spec.key), unsetLabel: menu.empty?.label ?? 'Use defaults' });
                        wrap.insertBefore(visual, select);
                        if (spec.key !== 'visibility')
                            (0, ribbon_view_js_1.placeValueWord)(label, visual);
                    }
                    if (!select.hidden && (['visibility', 'slide_type'].includes(spec.key) || value === 'inherit') && model.storedValues?.[spec.key] != null) {
                        const reset = el(this.doc, 'button', 'Reset');
                        reset.type = 'button';
                        reset.className = 'll-visibility-reset';
                        reset.setAttribute('aria-label', spec.key === 'visibility' ? 'Reset visibility to default' : spec.key === 'slide_type' ? 'Reset Slide type to normal default' : `Reset ${spec.label} to defaults`);
                        reset.addEventListener('click', () => immediate(spec, null));
                        wrap.append(reset);
                    }
                }
                else {
                    const input = el(this.doc, spec.ui?.multiline || spec.validation === 'json-object' ? 'textarea' : 'input');
                    if (input.tagName !== 'TEXTAREA')
                        input.type = spec.type === 'date' ? 'date' : spec.type === 'number' ? 'number' : spec.type === 'url' ? 'url' : 'text';
                    if (spec.type === 'number')
                        input.step = spec.integer ? '1' : 'any';
                    input.value = state.drafts.get(spec.key)?.input ?? value ?? '';
                    input.setAttribute('aria-label', spec.label);
                    if (spec.min != null)
                        input.min = spec.min;
                    if (spec.max != null)
                        input.max = spec.max;
                    if (spec.validation === 'length' && !input.placeholder)
                        input.placeholder = 'e.g. 2em';
                    wrap.append(input);
                    // fill-slide-footer-from-publication: an empty footer text follows the profile or the Template.
                    if (/^footer_(left|center|right)$/.test(spec.key))
                        input.placeholder = (0, ribbon_model_js_1.ribbonEmptyLabel)(spec);
                    if (spec.key === 'icon')
                        (0, ribbon_view_js_1.suggestSiteIcon)(input);
                    if (spec.key === 'app_component_app_id')
                        (0, artifact_list_control_js_1.showAppIdSuggestions)(input, model.suggestedAppIds ?? []);
                    if (spec.type === 'date')
                        input.addEventListener('change', () => immediate(spec, input.value));
                    else {
                        input.setAttribute('aria-keyshortcuts', input.tagName === 'TEXTAREA' ? 'Control+Enter Meta+Enter' : 'Enter');
                        const text = ['text', 'url', 'textarea'].includes(input.type);
                        input.addEventListener('input', () => rememberDraft(input.value, text, String(state.model.values[spec.key] ?? ((0, outline_fields_js_1.isOutputCaption)(spec.key) ? state.model.values.figure_caption : null) ?? '')));
                        (0, ribbon_text_input_js_1.saveTextOnLeave)(input, () => saveText(spec, state.drafts.get(spec.key), true), () => state.renderId === renderId && !this.disposed);
                        input.addEventListener('blur', () => this.schedule());
                        input.addEventListener('keydown', async (e) => {
                            if (e.key === 'Enter' && (input.tagName !== 'TEXTAREA' || e.ctrlKey || e.metaKey)) {
                                e.preventDefault();
                                const draft = state.drafts.get(spec.key);
                                if (text) {
                                    if (await saveText(spec, draft) && this.doc.activeElement === input && !state.drafts.size && root.isConnected) {
                                        this.render(state, inv);
                                        focusField(spec.key);
                                    }
                                    return;
                                }
                                await save(spec, (0, authoring_contract_js_1.completeLength)(spec, input.value), draft?.model ?? state.model);
                                if (!this.disposed && root.isConnected) {
                                    this.render(state, inv);
                                    if (!this.automatic() || !state.leaveRequested)
                                        root.querySelector(`[data-ll-field="${spec.key}"] input,[data-ll-field="${spec.key}"] textarea`)?.focus({ preventScroll: true });
                                    this.collapseInactive();
                                }
                            }
                        });
                    }
                }
                if (wrap.querySelector('textarea')) {
                    const commit = el(this.doc, 'button', 'Save');
                    commit.type = 'button';
                    commit.dataset.llExplicitCommit = 'true';
                    commit.addEventListener('click', () => wrap.querySelector('textarea').dispatchEvent(new this.doc.defaultView.KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true })));
                    wrap.append(commit);
                }
                help(wrap, spec, wrap.querySelector('.ll-choice button,select:not([hidden]),input:not([type=checkbox]),textarea'));
            }
        if (state.mode !== 'minimal') {
            const entries = [];
            for (const info of ribbon.groups) {
                const element = groups.get(info.key);
                if (!element)
                    continue;
                (0, ribbon_view_js_1.decorateRibbonGroup)(this.doc, element, info);
                entries.push({ info, element });
                const legend = element.querySelector(':scope>legend');
                for (const { key } of info.links ?? []) {
                    const link = ribbon.links.get(key);
                    const valueLabel = v => { const p = model.all.find(q => q.key === (link.setting.shared ?? link.setting.presentation)); const c = p?.choices?.find(c => c.key === String(v)); return (0, ribbon_model_js_1.ribbonChoiceLabel)(p, String(v), c?.label ?? String(v)); };
                    legend.append((0, ribbon_view_js_1.linkTool)(this.doc, { state: link.state, label: link.setting.label, joinLabel: (0, ribbon_linking_js_1.joinDescription)(link, valueLabel), named: info.links.length > 1 }, {
                        onSplit: () => { if ((0, ribbon_linking_js_1.captionDraftOpen)(link, state.drafts))
                            return feedback('Save the caption before splitting.', true); state.split.add(link.setting.key); this.render(state, inv); focusField(link.setting.presentation); },
                        onJoin: () => { if ((0, ribbon_linking_js_1.captionDraftOpen)(link, state.drafts))
                            return feedback('Save the caption before joining.', true); const plan = (0, ribbon_linking_js_1.joinPlan)(link, state.model.storedValues); const close = () => state.split.delete(link.setting.key); if (plan.length)
                            void immediateMany(plan, close);
                        else {
                            close();
                            this.render(state, inv);
                        } }
                    }));
                }
            }
            (0, ribbon_view_js_1.arrangeRibbonGroups)(this.doc, grid, entries);
        }
        const actions = el(this.doc, 'div');
        actions.className = 'll-inline-actions';
        line.append(actions);
        root.append(status);
        const modeButton = el(this.doc, 'button');
        modeButton.type = 'button';
        modeButton.dataset.llExplicitCommit = 'true';
        modeButton.className = 'll-icon-button ll-mode-button';
        const modeLabel = state.mode === 'minimal' ? (contentFormatting ? (0, formatting_presentation_js_1.formattingEntry)(model).label : 'Edit properties') : state.dirty ? 'Save changes and close' : 'Finish editing';
        modeButton.setAttribute('aria-label', modeLabel);
        modeButton.title = modeLabel;
        modeButton.append((0, outline_menu_js_1.icon)(this.doc, state.mode === 'minimal' ? 'edit' : 'done'));
        if (contentFormatting && state.mode === 'minimal') {
            modeButton.classList.add('ll-formatting-entry');
            modeButton.append(this.doc.createTextNode(modeLabel));
        }
        modeButton.addEventListener('click', () => { if (state.saving)
            return; if (state.mode === 'minimal') {
            state.mode = 'edit';
            state.leaveRequested = false;
            state.feedback = '';
            this.render(state, inv);
            root.querySelector('.ll-ribbon [aria-selected=true]')?.focus({ preventScroll: true });
        }
        else
            void saveDrafts(true); });
        const menuButton = el(this.doc, 'button');
        menuButton.type = 'button';
        menuButton.className = 'll-icon-button ll-menu-button';
        menuButton.setAttribute('aria-label', 'Property actions');
        menuButton.title = 'Property actions';
        menuButton.setAttribute('aria-haspopup', 'menu');
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.append((0, outline_menu_js_1.icon)(this.doc, 'more'));
        const openMenu = () => {
            if (state.saving)
                return;
            this.picker.close(false);
            if (this.menu.trigger === menuButton) {
                this.menu.close(true);
                return;
            }
            const items = [];
            if (state.dirty)
                items.push({ label: 'Save changes', run: () => void saveDrafts() }, { label: 'Discard drafts and reload', run: () => { state.drafts.clear(); state.dirty = false; state.presetDraft = false; state.feedback = ''; state.error = false; state.signature = null; this.schedule(); menuButton.focus(); } }, { separator: true });
            if (!state.dirty)
                for (const preset of (0, authoring_presets_js_1.availablePresets)(this.schema, model))
                    items.push({ label: `Preview preset: ${preset.label}`, run: () => {
                            const changes = (0, authoring_presets_js_1.preparePreset)(this.schema, model, preset.key);
                            for (const change of changes) {
                                state.revealed.add(change.key);
                                state.drafts.set(change.key, { input: change.input, model: state.model });
                            }
                            state.activeTab = (0, ribbon_model_js_1.ribbonPosition)(model.all.find(p => p.key === changes[0].key), displayValues, model.types);
                            state.dirty = true;
                            state.presetDraft = true;
                            state.mode = 'edit';
                            state.feedback = `Preset preview: ${changes.map(c => `${c.label} → ${c.display}`).join('; ')}. Save changes to apply.`;
                            this.render(state, inv);
                        } });
            items.push({ label: state.mode === 'minimal' ? 'Edit properties' : state.dirty ? 'Save changes and close' : 'Minimal view', run: () => modeButton.click() });
            if (this.automatic() && state.mode === 'edit')
                items.push({ label: 'Keep editor open', checked: Boolean(state.pinned), run: () => { state.pinned = !state.pinned; menuButton.focus({ preventScroll: true }); } });
            items.push({ label: 'More settings', run: () => { menuButton.focus(); void (async () => { if (state.graph !== await this.gateway.graphToken())
                    throw new Error('Graph changed. Refresh the controls.'); await this.openInspector(state.uuid); })().catch(e => feedback(e.message, true)); } });
            items.push({ label: state.native ? 'Hide native fields' : 'Native fields', checked: state.native, run: () => { state.native = !state.native; if (state.native)
                    for (const n of state.host.querySelectorAll('.ll-outline-native-duplicate,.ll-outline-native-redundant'))
                        if (owned(state.host, n))
                            n.classList.remove('ll-outline-native-duplicate', 'll-outline-native-redundant'); this.schedule(); menuButton.focus(); } });
            if (!state.dirty)
                items.push({ label: 'Refresh', run: () => { state.feedback = ''; state.error = false; state.signature = null; this.schedule(); menuButton.focus(); } });
            items.push({ separator: true }, { label: 'Diagnose native controls', run: () => { menuButton.focus({ preventScroll: true }); void this.diagnoseNativeControls(state).then(result => this.onDiagnostics(result)).catch(e => feedback(e.message, true)); } });
            this.menu.open(menuButton, items, root);
        };
        menuButton.addEventListener('click', openMenu);
        menuButton.addEventListener('keydown', e => { if (e.key === 'ArrowDown') {
            e.preventDefault();
            openMenu();
        } });
        if (state.mode === 'edit') {
            const addButton = el(this.doc, 'button');
            addButton.type = 'button';
            addButton.className = 'll-icon-button ll-add-property';
            addButton.setAttribute('aria-label', 'Find a field…');
            addButton.title = 'Find a field…';
            addButton.setAttribute('aria-haspopup', 'dialog');
            addButton.setAttribute('aria-expanded', 'false');
            addButton.append((0, outline_menu_js_1.icon)(this.doc, 'plus'));
            const openPicker = () => {
                if (state.saving)
                    return;
                if (this.picker.trigger === addButton) {
                    this.picker.close(true);
                    return;
                }
                this.menu.close(false);
                const items = ribbon.search.map(item => ({ ...item, label: (0, model_js_1.authoredTitle)(item.property, inv.properties.get(item.property.key)) || item.property.label }));
                this.picker.open(addButton, items, root, spec => {
                    if (this.disposed || !root.isConnected || state.renderId !== renderId)
                        return;
                    revealField(spec.key);
                    root.querySelector(`[data-ll-field="${spec.key}"] input,[data-ll-field="${spec.key}"] textarea,[data-ll-field="${spec.key}"] select,[data-ll-field="${spec.key}"] button`)?.focus({ preventScroll: true });
                });
            };
            addButton.addEventListener('click', openPicker);
            addButton.addEventListener('keydown', e => { if (e.key === 'ArrowDown') {
                e.preventDefault();
                openPicker();
            } });
            actions.append(addButton);
        }
        if (model.types?.includes('publication') && model.storedValues?.visibility != null && model.storedValues.visibility !== 'show') {
            const notice = el(this.doc, 'p', 'Existing Lecture visibility restricts export: ' + String(model.storedValues.visibility) + '. ');
            notice.className = 'll-publication-restriction';
            const recover = el(this.doc, 'button', 'Inspect native fields');
            recover.type = 'button';
            recover.addEventListener('click', () => { state.native = true; for (const n of state.host.querySelectorAll('.ll-outline-native-duplicate,.ll-outline-native-redundant'))
                if (owned(state.host, n))
                    n.classList.remove('ll-outline-native-duplicate', 'll-outline-native-redundant'); this.schedule(); });
            notice.append(recover);
            root.append(notice);
        }
        actions.append(modeButton, menuButton);
        if (state.mode === 'edit')
            updateIndicators();
        this.placeDocumentFallback(state);
    }
    dispose() {
        for (const pending of this.pendingTags.values())
            clearTimeout(pending.timer);
        this.pendingTags.clear();
        this.clearTagButtons();
        clearTimeout(this.scrollTimer);
        this.doc?.removeEventListener('scroll', this.onScroll, true);
        (0, ribbon_view_js_1.disposeRibbonDetails)(this.doc);
        (0, property_help_js_1.disposePropertyHelp)(this.doc);
        this.guides?.clear();
        clearTimeout(this.activityTimer);
        this.pendingAuto.clear();
        this.doc?.removeEventListener('click', this.onNativeToggle, true);
        this.doc?.removeEventListener('pointerdown', this.onActivity, true);
        this.doc?.removeEventListener('focusin', this.onActivity, true);
        this.doc?.removeEventListener('focusout', this.onFocusOut, true);
        this.menu?.dispose();
        this.picker?.dispose();
        this.disposed = true;
        this.generation++;
        clearTimeout(this.timer);
        clearTimeout(this.domTimer);
        clearTimeout(this.commitTimer);
        for (const item of this.commitQueue.splice(0))
            item.resolve(false);
        this.baseline = null;
        this.inventory = null;
        this.inventoryRead = null;
        this.modelCache.clear();
        this.jobs.clear();
        this.snapshot = null;
        this.observer?.disconnect();
        for (const s of this.states.values())
            this.remove(s);
        this.states.clear();
        this.style?.remove();
    }
}
exports.OutlineControls = OutlineControls;

}, {"./ribbon-saves.js":"src/ribbon-saves.js","./structure-actions.js":"src/structure-actions.js","./ribbon-text-input.js":"src/ribbon-text-input.js","./formatting-presentation.js":"src/formatting-presentation.js","./ribbon-model.js":"src/ribbon-model.js","./ribbon-view.js":"src/ribbon-view.js","./ribbon-linking.js":"src/ribbon-linking.js","./authoring-contract.js":"src/authoring-contract.js","./authoring-scope.js":"src/authoring-scope.js","./structure-context.js":"src/structure-context.js","./slide-reference.js":"src/slide-reference.js","./refresh-scope.js":"src/refresh-scope.js","./outline-snapshot.js":"src/outline-snapshot.js","./native-structural-tags.js":"src/native-structural-tags.js","./model.js":"src/model.js","./outline-fields.js":"src/outline-fields.js","./compact-values.js":"src/compact-values.js","./artifact-list-control.js":"src/artifact-list-control.js","./app-component-display.js":"src/app-component-display.js","./outline-menu.js":"src/outline-menu.js","./auto-editor.js":"src/auto-editor.js","./native-properties.js":"src/native-properties.js","./native-diagnostics.js":"src/native-diagnostics.js","./property-picker.js":"src/property-picker.js","./property-glyph.js":"src/property-glyph.js","./additional-fields.js":"src/additional-fields.js","./field-ui.js":"src/field-ui.js","./property-help.js":"src/property-help.js","./layout-guides.js":"src/layout-guides.js","./outline-host.js":"src/outline-host.js","./async.js":"src/async.js","./authoring-presets.js":"src/authoring-presets.js","../config/appearance.js":"config/appearance.js"}],
"src/authoring-scope.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withoutRetiredValues = withoutRetiredValues;
exports.retiredInputDiagnostics = retiredInputDiagnostics;
const authoring_contract_js_1 = require("./authoring-contract.js");
/** The Slide background field holds a colour; any other stored value is retired (retire-image-text-fields). */
const isRetiredValue = (key, value) => key === 'slide_background' && !(0, authoring_contract_js_1.isColor)(value);
/** Values to show in the inputs: a retired form of a value appears in the notice only. */
function withoutRetiredValues(values) {
    return Object.fromEntries(Object.entries(values).filter(([key, value]) => value == null || value === '' || !isRetiredValue(key, value)));
}
/** Read-only scope diagnostics, also usable before the future native export. */
function retiredInputDiagnostics(schema, types, values) {
    const diagnostics = [];
    for (const type of types)
        if (schema.tags.some(t => t.key === type && t.legacy))
            diagnostics.push({ code: 'RETIRED_NATIVE_TYPE', key: type });
    for (const p of schema.properties) {
        const value = values[p.key];
        if (value == null || value === '' || Array.isArray(value) && !value.length)
            continue;
        if (p.deprecated)
            diagnostics.push({ code: 'RETIRED_NATIVE_FIELD', key: p.key });
        else if (isRetiredValue(p.key, value))
            diagnostics.push({ code: 'RETIRED_NATIVE_VALUE', key: p.key });
        else
            for (const key of (Array.isArray(value) ? value : [value]))
                if (p.choices?.some(c => c.key === key && c.legacy))
                    diagnostics.push({ code: 'RETIRED_NATIVE_CHOICE', key: p.key, choice: key });
    }
    return diagnostics;
}

}, {"./authoring-contract.js":"src/authoring-contract.js"}],
"src/structure-context.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createFirstSlideResolver = createFirstSlideResolver;
exports.firstSlideContext = firstSlideContext;
/** Native outline facts. One resolver belongs to one graph revision. */
const model_js_1 = require("./model.js");
const api_js_1 = require("./api.js");
const slide_reference_js_1 = require("./slide-reference.js");
const unknown = () => ({ firstSlide: null, reference: null, reason: 'Lecture slide order could not be established.' });
const relevant = ['slide', 'chapter', 'contents'];
const fields = {
    publication: ['outputs', 'chapter_start_mode'],
    chapter: ['chapter_start_mode'],
    slide: ['slide_type', 'include_in_toc'],
    contents: ['contents_outputs', 'presentation_contents_mode', 'contents_scope', 'presentation_contents_depth'],
    'design-profile': ['chapter_start_mode'],
};
async function pullBatches(gateway, ids) {
    const result = [];
    for (let i = 0; i < ids.length; i += 100) {
        const batch = ids.slice(i, i + 100);
        result.push(...(gateway.pullMany ? await gateway.pullMany(batch) : await Promise.all(batch.map(id => gateway.pull(id)))));
    }
    return new Map(result.filter(Boolean).map(row => [(0, model_js_1.entityId)(row), row]));
}
function readValue(raw, spec, property, refs) {
    if (raw === undefined)
        return null;
    if (raw === null)
        return 'unknown';
    if ((0, model_js_1.entityIdent)(raw) === 'logseq.property/empty-placeholder')
        return null;
    if (!spec || (0, model_js_1.propertyType)(property) !== spec.type || (0, model_js_1.propertyCardinality)(property) !== spec.cardinality)
        return 'unknown';
    if (spec.cardinality === 'one' && Array.isArray(raw))
        return 'unknown';
    const ids = (0, api_js_1.propertyReferenceIds)(raw, spec);
    if (ids.some(id => !refs.has(id)))
        return 'unknown';
    const placeholder = id => (0, model_js_1.entityIdent)(refs.get(id)) === 'logseq.property/empty-placeholder';
    if (ids.length && ids.every(placeholder))
        return null;
    const choices = new Map();
    if (spec.choices) {
        for (const id of ids.filter(id => !placeholder(id))) {
            const choice = refs.get(id);
            const owners = (0, model_js_1.referenceIds)((0, model_js_1.attr)(choice, 'block/closed-value-property'));
            owners.push(...(0, model_js_1.referenceIds)((0, model_js_1.attr)(choice, 'logseq.property/created-from-property')));
            const specChoice = spec.choices.find(value => value.uuid === (0, model_js_1.entityUuid)(choice));
            if (!specChoice || !owners.includes((0, model_js_1.entityId)(property)))
                return 'unknown';
            choices.set(id, specChoice);
        }
        const count = Array.isArray(raw) ? raw.length : 1;
        if (ids.length !== count)
            return 'unknown';
    }
    const value = (0, api_js_1.decodePropertyValue)(raw, spec, choices, refs);
    if (spec.cardinality === 'many' && spec.choices) {
        if (!value.length || new Set(value).size !== value.length)
            return 'unknown';
        if (value.includes('none'))
            return value.length === 1 ? [] : 'unknown';
    }
    if (value === 'inherit')
        return null;
    if (spec.type === 'checkbox' && typeof value !== 'boolean')
        return 'unknown';
    if (spec.type === 'number' && (!Number.isInteger(value) || value < 1 || value > 6))
        return 'unknown';
    return value ?? null;
}
function createFirstSlideResolver(inv, gateway, { schema, edges = [], authoredOnly = false } = {}) {
    let index;
    const byTag = new Map([...inv.tags].map(([key, row]) => [(0, model_js_1.entityId)(row), key]));
    const parentsByTag = new Map();
    for (const [child, parent] of edges) {
        if (!parentsByTag.has(child))
            parentsByTag.set(child, []);
        parentsByTag.get(child).push(parent);
    }
    const typeCache = new Map();
    const types = id => {
        if (!typeCache.has(id)) {
            const pending = [id], seen = new Set(), keys = new Set();
            while (pending.length) {
                const tag = pending.pop();
                if (seen.has(tag))
                    continue;
                seen.add(tag);
                if (byTag.has(tag))
                    keys.add(byTag.get(tag));
                pending.push(...(parentsByTag.get(tag) ?? []));
            }
            typeCache.set(id, keys);
        }
        return typeCache.get(id);
    };
    const tags = node => (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags'));
    const kind = node => {
        const keys = new Set(tags(node).flatMap(id => [...types(id)]));
        return ['publication', ...relevant, 'design-profile', 'output-note', 'slide-background', 'block-background', 'logo']
            .find(key => keys.has(key)) ?? 'block';
    };
    const parentOf = node => {
        const parent = (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/parent') ?? (0, model_js_1.attr)(node, 'block/page'));
        return parent.length === 1 ? parent[0] : null;
    };
    const specs = new Map((schema?.properties ?? []).map(spec => [spec.key, spec]));
    const raw = (node, key) => {
        const property = inv.properties?.get(key);
        return (0, model_js_1.attr)(node, property ? (0, model_js_1.entityIdent)(property) : 'plugin.property.logseq-lecturer/logseq_lecturer_' + key);
    };
    const keysFor = node => authoredOnly ? [] : ['visibility', ...(fields[kind(node)] ?? [])];
    const build = async () => {
        const ids = [...new Set([...byTag.keys(), ...parentsByTag.keys()])]
            .filter(id => relevant.some(key => types(id).has(key)));
        const tagged = await gateway.taggedNodes(ids);
        if (tagged.length > 3000)
            return new Map();
        const entities = new Map(tagged.map(row => [(0, model_js_1.entityId)(row), row]));
        let frontier = tagged;
        const requested = new Set(entities.keys());
        for (let depth = 0; frontier.length && depth < 100; depth++) {
            const missing = [...new Set(frontier.filter(row => kind(row) !== 'publication').map(parentOf))]
                .filter(id => id != null && !requested.has(id));
            missing.forEach(id => requested.add(id));
            if (requested.size > 3000)
                return new Map();
            const found = await pullBatches(gateway, missing);
            for (const [id, row] of found)
                entities.set(id, row);
            frontier = [...found.values()];
        }
        const paths = new Map();
        const ancestry = (node, seen = new Set()) => {
            const id = (0, model_js_1.entityId)(node);
            if (id == null || seen.has(id) || seen.size >= 100)
                return null;
            if (paths.has(id)) {
                const cached = paths.get(id);
                return cached && cached.path.length + seen.size < 100 ? cached : null;
            }
            if (kind(node) === 'publication')
                return { publication: id, path: [] };
            const next = entities.get(parentOf(node));
            if (!next)
                return null;
            seen.add(id);
            const parent = ancestry(next, seen);
            seen.delete(id);
            const result = parent ? { publication: parent.publication, path: [...parent.path, (0, model_js_1.attr)(node, 'block/order')] } : null;
            paths.set(id, result);
            return result;
        };
        const groups = new Map(), unplacedPages = new Set();
        for (const node of entities.values()) {
            if (kind(node) === 'publication')
                continue;
            const location = ancestry(node);
            if (!location) {
                if (relevant.includes(kind(node)))
                    for (const page of (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/page')))
                        unplacedPages.add(page);
                continue;
            }
            if (!groups.has(location.publication))
                groups.set(location.publication, []);
            groups.get(location.publication).push([node, location.path]);
        }
        const profileIds = node => authoredOnly ? [] : (0, model_js_1.referenceIds)(raw(node, 'design_profile'));
        const profiles = await pullBatches(gateway, [...new Set([...groups.keys()].flatMap(id => profileIds(entities.get(id))))]);
        const refIds = new Set();
        for (const node of [...entities.values(), ...profiles.values()]) {
            for (const key of keysFor(node)) {
                const spec = specs.get(key);
                if (spec)
                    for (const id of (0, api_js_1.propertyReferenceIds)(raw(node, key), spec))
                        refIds.add(id);
            }
        }
        if (refIds.size > 3000)
            return new Map();
        const refs = await pullBatches(gateway, [...refIds]);
        const values = node => Object.fromEntries(keysFor(node).map(key => [key, readValue(raw(node, key), specs.get(key), inv.properties?.get(key), refs)]));
        const keyOf = node => kind(node) === 'publication' ? (0, model_js_1.entityId)(node) : (0, model_js_1.entityUuid)(node);
        const result = new Map();
        for (const [id, group] of groups) {
            const root = entities.get(id);
            const page = (0, model_js_1.referenceIds)((0, model_js_1.attr)(root, 'block/page'))[0] ?? id;
            if (unplacedPages.has(page))
                continue;
            const ids = profileIds(root), profile = ids.length === 1 ? profiles.get(ids[0]) : null;
            const profileFields = kind(profile) === 'design-profile' ? values(profile) :
                !authoredOnly && raw(root, 'design_profile') != null ? { chapter_start_mode: 'unknown' } : {};
            const nodes = group.map(([node, path]) => {
                const local = values(node);
                if (local.visibility == null && local.slide_type === 'title')
                    local.visibility = 'presentation';
                return { uuid: keyOf(node), path, parent: keyOf(entities.get(parentOf(node))), kind: kind(node), tagged: tags(node).length > 0, fields: local };
            });
            const numbered = (0, slide_reference_js_1.publicationReferences)({ uuid: id, fields: values(root) }, nodes, profileFields);
            if (!numbered)
                continue;
            for (const [uuid, reference] of numbered.slides)
                result.set(uuid, { firstSlide: uuid === numbered.firstSlide, reference, publication: id });
            for (const [uuid, chapter] of numbered.chapters)
                result.set(uuid, { chapter, publication: id });
        }
        return result;
    };
    return async (node) => {
        if (!['slide', 'chapter'].includes(kind(node)))
            return unknown();
        try {
            index ?? (index = build().catch(error => { index = null; throw error; }));
            return (await index).get((0, model_js_1.entityUuid)(node)) ?? unknown();
        }
        catch {
            return unknown();
        }
    };
}
async function firstSlideContext(node, inv, gateway, options) {
    return createFirstSlideResolver(inv, gateway, options)(node);
}

}, {"./model.js":"src/model.js","./api.js":"src/api.js","./slide-reference.js":"src/slide-reference.js"}],
"src/api.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GraphSession = exports.LogseqGateway = void 0;
exports.propertyReferenceIds = propertyReferenceIds;
exports.decodePropertyValue = decodePropertyValue;
exports.directTagIds = directTagIds;
const graph_check_js_1 = require("./graph-check.js");
const publication_metadata_js_1 = require("./publication-metadata.js");
const property_display_js_1 = require("./property-display.js");
/** All Logseq / DB serialization assumptions live in this adapter. */
const choices_js_1 = require("./choices.js");
const tag_properties_js_1 = require("./tag-properties.js");
const errors_js_1 = require("./errors.js");
const async_js_1 = require("./async.js");
const model_js_1 = require("./model.js");
const SCHEMA_QUERY_TIMEOUT_MS = 30000;
// Pauses before repeating a timed-out read-only request during schema setup.
// Large DB graphs can stay busy for tens of seconds after each schema write.
const SETUP_READ_RETRY_DELAYS_MS = [5000, 10000, 20000];
function idLiteral(id) { if (!Number.isInteger(id) || id < 0)
    throw new Error('Expected a database entity ID.'); return String(id); }
function identLiteral(ident) {
    const s = String(ident).replace(/^:/, '');
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.?+-]+$/.test(s))
        throw new Error(`Unsafe or unknown property ident: ${ident}`);
    return `:${s}`;
}
async function queryRows(gateway, query, inputs, readOptions) {
    // All queries explicitly declare $. Logseq supplies that database itself.
    if (!/:in\s+\$(?:\s|\])/.test(query))
        throw new Error(`Lecturer query must declare :in $ before execution.
Query: ${query}`);
    try {
        const result = await gateway.read('DB.datascriptQuery', () => gateway.sdk.DB.datascriptQuery(query, ...inputs), readOptions ?? gateway.queryReadOptions);
        if (!Array.isArray(result))
            throw new Error('Database query returned an unsupported result; operation stopped.');
        return result;
    }
    catch (error) {
        throw (0, errors_js_1.contextualError)(`Lecturer database query failed.
Query: ${query}
Explicit query arguments (${inputs.length}): ${JSON.stringify(inputs)}`, error);
    }
}
class LogseqGateway {
    constructor(sdk, { readTimeoutMs = 8000, onDiagnostic = () => { }, schemaSetup = false, readRetryDelaysMs = schemaSetup ? SETUP_READ_RETRY_DELAYS_MS : [] } = {}) {
        this.hostCalls = 0;
        this.confirmed = null;
        this.confirmedAt = -1;
        this.sdk = (0, graph_check_js_1.countHostCalls)(sdk, () => { this.hostCalls++; });
        sdk = this.sdk;
        this.readTimeoutMs = readTimeoutMs;
        this.readRetryDelaysMs = readRetryDelaysMs;
        this.onDiagnostic = onDiagnostic;
        this.queryReadOptions = schemaSetup ? {
            timeoutMs: SCHEMA_QUERY_TIMEOUT_MS,
            pendingMessage: 'Still waiting for Logseq to finish a schema database query.'
        } : undefined;
        this.tagProperties = new tag_properties_js_1.TagPropertyCompatibility(this, sdk, onDiagnostic);
        this.choiceRegistration = new choices_js_1.ChoiceRegistration(this, sdk, onDiagnostic);
    }
    /** Bounded read. The setup gateway repeats a timed-out request after a
     * pause; callers pass only read-only functions, so no write is repeated. */
    async read(label, fn, { timeoutMs = this.readTimeoutMs, pendingMessage } = {}) {
        try {
            return await (0, async_js_1.retryRead)(async () => {
                const pendingTimer = pendingMessage ? setTimeout(() => this.onDiagnostic(pendingMessage), this.readTimeoutMs) : undefined;
                try {
                    return await (0, async_js_1.withTimeout)(fn, timeoutMs, label);
                }
                finally {
                    clearTimeout(pendingTimer);
                }
            }, {
                delaysMs: this.readRetryDelaysMs,
                onRetry: ({ check, total, delayMs }) => this.onDiagnostic(`${label} timed out while Logseq is busy. Repeating this read-only request in ${delayMs / 1000} s (attempt ${check} of ${total}).`)
            });
        }
        catch (error) {
            throw (0, errors_js_1.contextualError)(`Read failed: ${label}`, error);
        }
    }
    async graphToken() {
        const graph = await this.read('App.getCurrentGraph', () => this.sdk.App.getCurrentGraph());
        if (!graph)
            throw new Error('Open a graph first.');
        const key = graph.url || graph.path;
        if (!key)
            throw new Error('Logseq did not return an unambiguous graph URL/path. No writes were attempted.');
        return key;
    }
    /** The current graph, asked only if this gateway called the host since the last confirmation. */
    async confirmedGraph() {
        if (this.confirmed && this.confirmedAt === this.hostCalls)
            return this.confirmed;
        const token = await this.graphToken();
        this.confirmed = token;
        this.confirmedAt = this.hostCalls;
        return token;
    }
    async confirmGraph(token) {
        if (await this.confirmedGraph() === token)
            return true;
        this.confirmed = null;
        return false;
    }
    async requireDb() {
        if (!await this.read('App.checkCurrentIsDbGraph', () => this.sdk.App.checkCurrentIsDbGraph()))
            throw new Error('Lecturer requires a DB graph, not a Markdown/file graph.');
        return this.graphToken();
    }
    rows(query, ...inputs) {
        return queryRows(this, query, inputs);
    }
    async checkQueryContract() {
        const rows = await this.rows('[:find ?value :in $ :where [(identity 1) ?value]]');
        if (rows.length !== 1 || rows[0]?.[0] !== 1)
            throw new Error('Read-only database query check returned an unexpected result. No writes were attempted.');
    }
    async pull(id, readOptions) {
        return (await queryRows(this, `[:find (pull ?e [*]) :in $ :where [(identity ${idLiteral(id)}) ?e]]`, [], readOptions))[0]?.[0] ?? null;
    }
    async byUuid(uuid) {
        if (!model_js_1.UUID_RE.test(uuid))
            throw new Error('Invalid entity UUID.');
        return (await this.rows(`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"]]`))[0]?.[0] ?? null;
    }
    /** Native type joins preserve getTag/getProperty semantics. Complete pulls
     * include renamed labels, defaults and inherited field definitions. */
    async schemaDefinitions(tagUuids, propertyKeys) {
        for (const uuid of tagUuids)
            if (!model_js_1.UUID_RE.test(uuid))
                throw new Error('Invalid schema tag UUID.');
        const idents = propertyKeys.map(key => identLiteral(`plugin.property.${model_js_1.PLUGIN_ID}/${key}`));
        const [tags, properties] = await Promise.all([
            tagUuids.length ? this.rows('[:find (pull ?e [*]) :in $ [?uuid ...] :where [?e :block/uuid ?uuid] [?e :block/tags ?type] [?type :db/ident :logseq.class/Tag]]', '[' + tagUuids.map(uuid => `#uuid "${uuid}"`).join(' ') + ']') : [],
            idents.length ? this.rows('[:find (pull ?e [*]) :in $ [?ident ...] :where [?e :db/ident ?ident]]', '[' + idents.join(' ') + ']') : []
        ]);
        return { tags: tags.map(r => r[0]), properties: properties.map(r => r[0]) };
    }
    async choicesForProperties(ids) {
        if (!ids.length)
            return [];
        return (await this.rows('[:find (pull ?c [*]) :in $ [?property ...] :where [?c :block/closed-value-property ?property]]', '[' + ids.map(idLiteral).join(' ') + ']')).map(r => r[0]);
    }
    async allTags() {
        const tags = await this.read('Editor.getAllTags', () => this.sdk.Editor.getAllTags());
        if (!Array.isArray(tags))
            throw new Error('This Logseq build did not return DB tags. Check the desktop DB API version.');
        return tags;
    }
    async tag(uuid) { return this.read(`Editor.getTag(${uuid})`, () => this.sdk.Editor.getTag(uuid)); }
    async property(key, pullOptions) {
        // Schema read-back right after a write can exceed the default read budget;
        // the host lookup and the pull share the caller's extended options.
        const p = await this.read(`Editor.getProperty(${key})`, () => this.sdk.Editor.getProperty(key), pullOptions);
        return p ? { ...p, ...await this.pull((0, model_js_1.entityId)(p), pullOptions) } : null;
    }
    async choices(property) {
        return (await this.rows(`[:find (pull ?c [*]) :in $ :where [?c :block/closed-value-property ${idLiteral((0, model_js_1.entityId)(property))}]]`)).map(r => r[0]);
    }
    async allProperties() {
        const result = await this.read('Editor.getAllProperties', () => this.sdk.Editor.getAllProperties());
        if (!Array.isArray(result))
            throw new Error('Property catalogue unavailable; cannot safely check label collisions.');
        return result;
    }
    async renameProperty(entity, title, options) { return (0, property_display_js_1.renameProperty)(this, this.sdk, entity, title, options); }
    async setHideEmpty(entity, value, options) { return (0, property_display_js_1.setHideEmpty)(this, this.sdk, entity, value, options); }
    /** Caller validates a fresh bounded batch and holds a graph session. */
    async writeHideEmpty(entity, value) {
        if (!model_js_1.UUID_RE.test((0, model_js_1.entityUuid)(entity) ?? '') || !(0, model_js_1.entityIdent)(entity)?.startsWith(`plugin.property.${model_js_1.PLUGIN_ID}/`))
            throw new Error('Invalid managed property identity.');
        return this.sdk.Editor.upsertBlockProperty((0, model_js_1.entityUuid)(entity), property_display_js_1.HIDE_EMPTY, value, { reset: true, entityId: false });
    }
    async setDefinitionReference(entity, key, id) {
        return this.sdk.Editor.upsertBlockProperty((0, model_js_1.entityUuid)(entity), key, id, { reset: true, entityId: true });
    }
    async clearDefinitionReference(entity, key) {
        return this.sdk.Editor.removeBlockProperty((0, model_js_1.entityUuid)(entity), key);
    }
    async setDateValue(uuid, property, input, session) {
        await session?.check();
        if (!input)
            return this.setValue(uuid, property, null);
        const iso = (0, publication_metadata_js_1.isoDate)(input);
        const journal = await this.sdk.Editor.createJournalPage(iso);
        if (!journal || !Number.isInteger((0, model_js_1.entityId)(journal)))
            throw new Error('Logseq did not resolve the selected date to a journal node.');
        await session?.check();
        const raw = await this.pull((0, model_js_1.entityId)(journal));
        if (String((0, model_js_1.attr)(raw, 'block/journal-day')) !== iso.replaceAll('-', ''))
            throw new Error('The host resolved a different calendar date; date value was not written.');
        await session?.check();
        await this.setValue(uuid, property, (0, model_js_1.entityId)(journal), { entityId: true });
        await session?.check();
        const result = await this.block(uuid);
        if (!(0, model_js_1.referenceIds)((0, model_js_1.attr)(result, (0, model_js_1.entityIdent)(property))).includes((0, model_js_1.entityId)(journal)))
            throw new Error('Lecture date read-back failed.');
    }
    async nodesWithProperties(properties) {
        const idents = properties.map(model_js_1.entityIdent).filter(Boolean);
        if (!idents.length)
            return [];
        return (await this.rows('[:find (pull ?e [*]) :in $ [?a ...] :where [?e ?a _]]', `[${idents.map(identLiteral).join(' ')}]`)).map(r => r[0]);
    }
    async createTag(name, uuid) { return this.sdk.Editor.createTag(name, { uuid }); }
    async createProperty(p) {
        // Plugin-owned property definitions cannot carry :public? on DB 2.0.2.
        // The host accepts that obsolete option here but later rejects the graph
        // during full native validation/import. Native reads do not require it.
        await this.sdk.Editor.upsertProperty(p.apiKey, { type: p.type, cardinality: p.cardinality, hide: false }, { name: p.apiKey });
        const property = p.label ? `${p.label} [${p.apiKey}]` : p.apiKey;
        // Timed-out reads repeat inside read(); here only a property that the
        // host does not report yet is checked again. The write is never retried.
        const notVisible = new Error(`Logseq does not report property ${property} yet.`);
        try {
            return await (0, async_js_1.retryRead)(async () => {
                const created = await this.property(p.apiKey, {
                    timeoutMs: SCHEMA_QUERY_TIMEOUT_MS,
                    pendingMessage: `Still waiting for Logseq to verify property ${property}.`
                });
                if (!created)
                    throw notVisible;
                return created;
            }, {
                delaysMs: this.readRetryDelaysMs,
                retryable: error => error === notVisible,
                onRetry: ({ check, total, delayMs }) => this.onDiagnostic(`Logseq does not report property ${property} yet. Checking again in ${delayMs / 1000} s (check ${check} of ${total}); the write is not repeated.`)
            });
        }
        catch (error) {
            throw (0, errors_js_1.contextualError)(`Could not verify property ${property}. The write was acknowledged and the property may already exist. Run Preview changes before retrying.`, error);
        }
    }
    async createChoice(property, choice) {
        const c = await this.sdk.Editor.insertBlock((0, model_js_1.entityUuid)(property), choice.label, { sibling: false, end: true, customUUID: choice.uuid });
        if (!c || (0, model_js_1.entityUuid)(c) !== choice.uuid)
            throw new Error(`Failed to create choice ${choice.label}.`);
        return c;
    }
    async registerChoices(property, choices, spec) { return this.choiceRegistration.register(property, choices, spec); }
    async restrictNodeTags(property, tags) { return this.sdk.Editor.setPropertyNodeTags((0, model_js_1.entityUuid)(property), tags.map(model_js_1.entityId)); }
    async renameTag(tag, title) { return this.sdk.Editor.updateBlock((0, model_js_1.entityUuid)(tag), title); }
    async addParent(tag, parent) { return this.sdk.Editor.addTagExtends((0, model_js_1.entityUuid)(tag), (0, model_js_1.entityUuid)(parent)); }
    async removeParent(tag, parent) { return this.sdk.Editor.removeTagExtends((0, model_js_1.entityUuid)(tag), (0, model_js_1.entityUuid)(parent)); }
    async addTagProperty(tag, property, options) { return this.tagProperties.change(tag, property, true, options); }
    async addTagProperties(tag, properties, options) { return this.tagProperties.attach(tag, properties, options); }
    async removeTagProperty(tag, property) { return this.tagProperties.change(tag, property, false); }
    async removeChoice(choice) { return this.sdk.Editor.removeBlock((0, model_js_1.entityUuid)(choice)); }
    async removeProperty(property) { return this.sdk.Editor.removeProperty(property.apiKey); }
    // The DB host resolves UUID strings in deletePage; no ambiguous title lookup.
    async removeTag(tag) { return this.sdk.Editor.deletePage((0, model_js_1.entityUuid)(tag)); }
    async addBlockTag(uuid, tag) { return this.sdk.Editor.addBlockTag(uuid, (0, model_js_1.entityUuid)(tag)); }
    async removeBlockTag(uuid, tag) { return this.sdk.Editor.removeBlockTag(uuid, (0, model_js_1.entityUuid)(tag)); }
    async currentPageUuid() { return (0, model_js_1.entityUuid)(await this.read('Editor.getCurrentPage', () => this.sdk.Editor.getCurrentPage())); }
    async browserChildren(parent) {
        const rows = await this.rows(`[:find (pull ?c [*]) :in $ :where [?c :block/parent ${idLiteral((0, model_js_1.entityId)(parent))}]]`);
        return rows.map(([node]) => node).sort((a, b) => (0, model_js_1.attr)(a, 'block/order') < (0, model_js_1.attr)(b, 'block/order') ? -1 : 1);
    }
    async appendBrowserPane(parent, title) {
        return this.sdk.Editor.insertBlock(parent, title, { sibling: false, end: true });
    }
    async block(uuid) { return this.byUuid(uuid); }
    async blocks(uuids, { attributes = null } = {}) {
        const pattern = attributes ? '[' + ['db/id', ...attributes].map(identLiteral).join(' ') + ']' : '[*]';
        const unique = [...new Set(uuids)];
        for (const uuid of unique)
            if (!model_js_1.UUID_RE.test(uuid))
                throw new Error('Invalid entity UUID.');
        const result = [];
        for (let i = 0; i < unique.length; i += 100) {
            const input = '[' + unique.slice(i, i + 100).map(uuid => `#uuid "${uuid}"`).join(' ') + ']';
            result.push(...(await this.rows(`[:find (pull ?e ${pattern}) :in $ [?uuid ...] :where [?e :block/uuid ?uuid]]`, input)).map(r => r[0]));
        }
        return result;
    }
    async setValue(uuid, property, value, { entityId: asEntityId = false } = {}) {
        if (value === null)
            return this.sdk.Editor.removeBlockProperty(uuid, property.apiKey);
        return this.sdk.Editor.upsertBlockProperty(uuid, property.apiKey, value, { reset: true, entityId: asEntityId });
    }
    /** All read-only deletion blockers. Unknown numeric references are conservative blockers. */
    async usage(entities, properties) {
        const ids = entities.map(model_js_1.entityId).filter(Number.isInteger);
        if (!ids.length)
            return { incoming: [], values: [], children: [] };
        const idInput = `[${ids.map(idLiteral).join(' ')}]`;
        const incoming = await this.referenceRows(await this.rows('[:find ?e ?a ?v :in $ [?v ...] :where [?e ?a ?v]]', idInput));
        const children = await this.rows('[:find ?c ?p :in $ [?p ...] :where (or [?c :block/parent ?p] [?c :block/page ?p])]', idInput);
        const propIdents = properties.map(model_js_1.entityIdent).filter(Boolean);
        const values = propIdents.length ? await this.rows('[:find ?e ?a ?v :in $ [?a ...] :where [?e ?a ?v]]', `[${propIdents.map(identLiteral).join(' ')}]`) : [];
        return { incoming, values, children };
    }
    /**
     * The rows of an `[?e ?a ?v]` match by entity ID whose value is a reference.
     * The match also returns plain numbers that equal an entity ID, such as an
     * image width or a number value. The host pulls a reference as an entity and
     * a scalar as a plain value. A row whose source or attribute cannot be read
     * back is kept, so that an unknown shape still counts as a use.
     */
    async referenceRows(rows) {
        const sources = [...new Set(rows.map(row => row[0]).filter(Number.isInteger))];
        const pulled = new Map((await this.pullMany(sources)).map(entity => [(0, model_js_1.entityId)(entity), entity]));
        return rows.filter(([source, attrName]) => {
            const value = (0, model_js_1.attr)(pulled.get(source), String(attrName));
            const members = Array.isArray(value) ? value : [value];
            return value == null || !members.length || members.some(member => member !== null && typeof member === 'object');
        });
    }
    async parentEdges() { return this.rows('[:find ?child ?parent :in $ :where [?child :logseq.property.class/extends ?parent]]'); }
    /** Every block with one of the tags. `attributes` limits the pull to these attributes and `db/id`;
     * without it every attribute is pulled. */
    async taggedNodes(tagIds, { attributes = null } = {}) {
        if (!tagIds.length)
            return [];
        const pattern = attributes ? '[' + ['db/id', ...attributes].map(identLiteral).join(' ') + ']' : '[*]';
        const rows = await this.rows(`[:find (pull ?b ${pattern}) :in $ [?tag ...] :where [?b :block/tags ?tag]]`, `[${tagIds.map(idLiteral).join(' ')}]`);
        return rows.map(r => r[0]);
    }
    async pullMany(ids) {
        if (!ids.length)
            return [];
        return (await this.rows('[:find (pull ?e [*]) :in $ [?e ...] :where [?e :block/uuid]]', `[${ids.map(idLiteral).join(' ')}]`)).map(r => r[0]);
    }
}
exports.LogseqGateway = LogseqGateway;
/** Stops on a graph switch. The host SDK does not offer a multi-call transaction. */
class GraphSession {
    constructor(gateway, token, epoch, currentEpoch) { Object.assign(this, { gateway, token, epoch, currentEpoch }); }
    async check() {
        if (this.epoch !== this.currentEpoch() || !await (0, graph_check_js_1.isGraph)(this.gateway, this.token))
            throw new Error('Graph changed. Operation stopped; earlier completed steps may remain. Return to the original graph and run Preview.');
    }
    async write(fn) { await this.check(); const result = await fn(); await this.check(); return result; }
}
exports.GraphSession = GraphSession;
/** Scalar numbers/booleans remain literals; DB value nodes are explicit objects.
 * Text, choice, node and date fields also support bare reference IDs. */
function propertyReferenceIds(raw, property) {
    const values = Array.isArray(raw) ? raw : raw == null ? [] : [raw];
    return (0, model_js_1.referenceIds)(['default', 'node', 'date', 'url'].includes(property.type)
        ? values : values.filter(value => value && typeof value === 'object'));
}
/** Resolve only the fields present in the stored entity. No outline/profile cascade. */
function decodePropertyValue(raw, property, choicesById, referenced = new Map()) {
    if (raw == null)
        return undefined;
    const one = value => {
        const id = typeof value === 'object' ? (0, model_js_1.entityId)(value) : (['default', 'node', 'url', 'date'].includes(property.type) && Number.isInteger(value) ? value : null);
        if ((0, model_js_1.entityIdent)(value) === 'logseq.property/empty-placeholder' || (id != null && (0, model_js_1.entityIdent)(referenced.get(id)) === 'logseq.property/empty-placeholder'))
            return undefined;
        if (id != null) {
            const known = choicesById.get(id);
            if (known)
                return known.key;
            const node = referenced.get(id) ?? (typeof value === 'object' ? value : undefined);
            if (property.type === 'date' && (0, model_js_1.attr)(node, 'block/journal-day') != null)
                return (0, publication_metadata_js_1.isoDate)((0, model_js_1.attr)(node, 'block/journal-day'));
            return (0, model_js_1.attr)(node, 'logseq.property/value') ?? (0, model_js_1.attr)(node, 'block/title') ?? (0, model_js_1.entityUuid)(node) ?? id;
        }
        if (typeof value === 'object')
            return (0, model_js_1.attr)(value, 'logseq.property/value') ?? (0, model_js_1.attr)(value, 'block/value') ?? (0, model_js_1.attr)(value, 'block/title');
        if (property.choices && typeof value === 'string')
            return property.choices.find(c => c.key === value || c.label.toLowerCase() === value.toLowerCase())?.key ?? value;
        return value;
    };
    const values = (Array.isArray(raw) ? raw.map(one) : [one(raw)]).filter(v => v !== undefined);
    return property.cardinality === 'many' ? values : values[0];
}
function directTagIds(node) { return (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags')); }

}, {"./graph-check.js":"src/graph-check.js","./publication-metadata.js":"src/publication-metadata.js","./property-display.js":"src/property-display.js","./choices.js":"src/choices.js","./tag-properties.js":"src/tag-properties.js","./errors.js":"src/errors.js","./async.js":"src/async.js","./model.js":"src/model.js"}],
"src/graph-check.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.currentGraph = currentGraph;
exports.isGraph = isGraph;
exports.countHostCalls = countHostCalls;
/**
 * Graph checks without repeated host calls. Logseq can switch the current graph
 * at any moment, so a write is preceded and followed by a check. A gateway that
 * counts its host calls confirms the graph once until it calls the host again:
 * two checks with no host call between them cover the same moment.
 * Other gateways (the test doubles) ask the host every time.
 */
async function currentGraph(gateway) {
    return gateway.confirmedGraph ? gateway.confirmedGraph() : gateway.graphToken();
}
async function isGraph(gateway, token) {
    return gateway.confirmGraph ? gateway.confirmGraph(token) : await gateway.graphToken() === token;
}
/** Counts every call into the SDK's App, DB and Editor APIs. */
function countHostCalls(sdk, onCall) {
    if (!sdk || typeof sdk !== 'object')
        return sdk;
    // The SDK may return a new object per access; a weak cache keeps no area alive.
    const areas = new WeakMap();
    const wrap = area => {
        if (!area || typeof area !== 'object')
            return area;
        if (!areas.has(area))
            areas.set(area, new Proxy(area, {
                get(target, name) {
                    const value = Reflect.get(target, name);
                    return typeof value === 'function' ? (...args) => { onCall(); return value.apply(target, args); } : value;
                }
            }));
        return areas.get(area);
    };
    // Getters run on the SDK object itself, not on the proxy.
    return new Proxy(sdk, { get(target, name) {
            const value = Reflect.get(target, name);
            return ['App', 'DB', 'Editor'].includes(name) ? wrap(value) : value;
        } });
}

}, {}],
"src/property-display.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HIDE_EMPTY = void 0;
exports.labelDecision = labelDecision;
exports.emptyVisibilityDecision = emptyVisibilityDecision;
exports.renameProperty = renameProperty;
exports.setHideEmpty = setHideEmpty;
/** Friendly property titles and native hide-empty metadata; never re-key data. */
const model_js_1 = require("./model.js");
exports.HIDE_EMPTY = 'logseq.property/hide-empty-value';
function labelDecision(spec, entity, previous, allProperties) {
    if (!entity)
        return { action: 'new', title: spec.label };
    const current = (0, model_js_1.entityTitle)(entity);
    if (current === spec.label)
        return { action: 'none', title: current };
    const normalized = x => String(x).trim().toLowerCase();
    if (![spec.apiKey, spec.key, previous, ...(spec.previousLabels ?? [])].filter(Boolean).some(s => normalized(s) === normalized(current)))
        return { action: 'preserve', title: current };
    const collision = allProperties.find(p => (0, model_js_1.entityUuid)(p) !== (0, model_js_1.entityUuid)(entity) && normalized((0, model_js_1.entityTitle)(p)) === normalized(spec.label));
    if (collision)
        return { action: 'conflict', title: current, collision: (0, model_js_1.entityUuid)(collision) };
    return { action: 'rename', title: spec.label, from: current };
}
function emptyVisibilityDecision(spec, entity, previous, { hideEmptyFields = false, newProperty = false } = {}) {
    const desired = hideEmptyFields ? true : spec.ui?.hideWhenEmpty;
    if (typeof desired !== 'boolean')
        return { action: 'none' };
    const current = (0, model_js_1.attr)(entity, exports.HIDE_EMPTY);
    if (current === desired)
        return { action: 'none', value: desired };
    if (hideEmptyFields || newProperty || current === undefined || (previous !== undefined && current === previous))
        return { action: 'set', value: desired };
    return { action: 'preserve', value: current };
}
/** `catalogue` may be the caller's current list of all properties; it saves reading the list per property. */
async function renameProperty(gateway, sdk, entity, title, { catalogue = null } = {}) {
    const uuid = (0, model_js_1.entityUuid)(entity), before = await gateway.byUuid(uuid);
    if (!before || (0, model_js_1.entityIdent)(before) !== (0, model_js_1.entityIdent)(entity))
        throw new Error('Property identity changed before rename.');
    (0, model_js_1.assertOwned)(before, 'property');
    const all = catalogue ?? await gateway.allProperties();
    if (all.some(p => (0, model_js_1.entityUuid)(p) !== uuid && (0, model_js_1.entityTitle)(p).trim().toLowerCase() === title.trim().toLowerCase()))
        throw new Error(`Property label collision: ${title}. No rename attempted.`);
    await sdk.Editor.updateBlock(uuid, title);
    const after = await gateway.byUuid(uuid);
    if (!after || (0, model_js_1.entityId)(after) !== (0, model_js_1.entityId)(before) || (0, model_js_1.entityIdent)(after) !== (0, model_js_1.entityIdent)(before) || (0, model_js_1.entityTitle)(after) !== title || (0, model_js_1.propertyType)(after) !== (0, model_js_1.propertyType)(before) || (0, model_js_1.propertyCardinality)(after) !== (0, model_js_1.propertyCardinality)(before))
        throw new Error(`Property rename verification failed: ${title}. Inspect this UUID before retrying: ${uuid}`);
    return after;
}
/** `fresh` says that `entity` was read back after the caller's last write to it. */
async function setHideEmpty(gateway, sdk, entity, value, { fresh = false } = {}) {
    const before = fresh ? entity : await gateway.byUuid((0, model_js_1.entityUuid)(entity));
    if (!before || (0, model_js_1.entityIdent)(before) !== (0, model_js_1.entityIdent)(entity))
        throw new Error('Property identity changed before UI configuration.');
    (0, model_js_1.assertOwned)(before, 'property');
    if ((0, model_js_1.attr)(before, exports.HIDE_EMPTY) === value)
        return before;
    await sdk.Editor.upsertBlockProperty((0, model_js_1.entityUuid)(before), exports.HIDE_EMPTY, value, { reset: true, entityId: false });
    const after = await gateway.byUuid((0, model_js_1.entityUuid)(before));
    if (!after || (0, model_js_1.attr)(after, exports.HIDE_EMPTY) !== value || (0, model_js_1.entityIdent)(after) !== (0, model_js_1.entityIdent)(before))
        throw new Error(`Native hide-empty setting did not persist for ${(0, model_js_1.entityTitle)(entity)}.`);
    return after;
}

}, {"./model.js":"src/model.js"}],
"src/choices.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChoiceRegistration = exports.CHOICE_LINK = exports.CHOICE_ORIGIN = void 0;
exports.checkChoiceNode = checkChoiceNode;
/**
 * Native text-choice registration.
 *
 * Logseq's closed-value validator REQUIRES created-from-property. insertBlock
 * creates a normal block; addPropertyValueChoices sets closed-value-property,
 * parent and page but does not add that required provenance field. Prepare it
 * through the host's ordinary property API before calling the choice API.
 * Never bypass validation, change a property datatype, or recreate existing IDs.
 */
const model_js_1 = require("./model.js");
const graph_check_js_1 = require("./graph-check.js");
const errors_js_1 = require("./errors.js");
exports.CHOICE_ORIGIN = 'logseq.property/created-from-property';
exports.CHOICE_LINK = 'block/closed-value-property';
const summary = e => ({ uuid: (0, model_js_1.entityUuid)(e), id: (0, model_js_1.entityId)(e), ident: (0, model_js_1.entityIdent)(e), title: (0, model_js_1.entityTitle)(e),
    parent: (0, model_js_1.referenceIds)((0, model_js_1.attr)(e, 'block/parent')), page: (0, model_js_1.referenceIds)((0, model_js_1.attr)(e, 'block/page')),
    origin: (0, model_js_1.referenceIds)((0, model_js_1.attr)(e, exports.CHOICE_ORIGIN)), choiceProperties: (0, model_js_1.referenceIds)((0, model_js_1.attr)(e, exports.CHOICE_LINK)), order: (0, model_js_1.attr)(e, 'block/order') });
/** Pure checks shared with the installer's read-only preflight and final audit. */
function checkChoiceNode(node, property, expected, { requireOrigin = false, requireLink = false } = {}) {
    const id = (0, model_js_1.entityId)(property);
    if (!node || (0, model_js_1.entityUuid)(node) !== expected.uuid || !model_js_1.UUID_RE.test(expected.uuid) || !Number.isSafeInteger((0, model_js_1.entityId)(node)) || (0, model_js_1.entityId)(node) <= 0)
        throw new Error(`Missing or unexpected choice identity: ${expected.label}.`);
    if ((0, model_js_1.entityIdent)(node) || (0, model_js_1.attr)(node, 'block/name') != null || (0, model_js_1.attr)(node, 'logseq.property/deleted-at') != null)
        throw new Error(`Choice is a schema/page/recycled entity, not an owned value block: ${expected.uuid}.`);
    const parent = (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/parent')), page = (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/page'));
    if (parent.length !== 1 || page.length !== 1 || parent[0] !== id || page[0] !== id)
        throw new Error(`Choice UUID belongs to another location: ${expected.label}. Parent and page must be the expected property.`);
    if (!String((0, model_js_1.entityTitle)(node)).trim() || typeof (0, model_js_1.attr)(node, 'block/order') !== 'string' || !(0, model_js_1.attr)(node, 'block/order'))
        throw new Error(`Choice lacks the required title or outline order: ${expected.label}.`);
    const raw = (0, model_js_1.attr)(node, exports.CHOICE_ORIGIN), origin = (0, model_js_1.referenceIds)(raw);
    if (raw != null && (origin.length !== 1 || origin[0] !== id))
        throw new Error(`Conflicting choice provenance: ${expected.label}. Existing created-from-property is not overwritten.`);
    if (requireOrigin && (origin.length !== 1 || origin[0] !== id))
        throw new Error(`Missing choice provenance: ${expected.label} / ${exports.CHOICE_ORIGIN}.`);
    const links = (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, exports.CHOICE_LINK));
    if (links.some(target => target !== id))
        throw new Error(`Choice belongs to a different closed-value property: ${expected.label}.`);
    if (requireLink && !links.includes(id))
        throw new Error(`Missing registered choice: ${expected.label}.`);
    return node;
}
class ChoiceRegistration {
    constructor(gateway, sdk, diagnostic = () => { }) { Object.assign(this, { gateway, sdk, diagnostic }); }
    async sameGraph(token) {
        if (!await (0, graph_check_js_1.isGraph)(this.gateway, token))
            throw new Error('Graph changed during choice registration. No further writes were attempted.');
    }
    /** Stored blocks by UUID; a gateway without a batch read is asked per UUID. */
    async stored(uuids) {
        const rows = this.gateway.blocks ? await this.gateway.blocks(uuids) : await Promise.all(uuids.map(uuid => this.gateway.byUuid(uuid)));
        return new Map(rows.filter(Boolean).map(node => [(0, model_js_1.entityUuid)(node), node]));
    }
    async originDefinition() {
        const field = await this.gateway.property(exports.CHOICE_ORIGIN);
        const cardinality = (0, model_js_1.propertyCardinality)(field);
        if (!field || (0, model_js_1.entityIdent)(field) !== exports.CHOICE_ORIGIN || (0, model_js_1.propertyType)(field) !== 'entity' || (cardinality != null && cardinality !== 'one')) {
            throw new Error('The native Created from property field is unavailable or incompatible. No substitute property was created.');
        }
    }
    async register(expectedProperty, candidates, spec) {
        let detail = { property: summary(expectedProperty), choices: candidates.map(summary), stage: 'Validate existing choice blocks' };
        try {
            if (!spec || !/^[a-z][a-z0-9_]*$/.test(spec.key) || spec.apiKey !== model_js_1.KEY_PREFIX + spec.key || expectedProperty.apiKey !== spec.apiKey || spec.type !== 'default' || !Array.isArray(spec.choices))
                throw new Error('Choice registration requires the matching Lecturer text-property manifest.');
            const token = await (0, graph_check_js_1.currentGraph)(this.gateway);
            // Reuse the independent native Property + plugin ownership validation.
            const property = await this.gateway.tagProperties.definition(expectedProperty, 'property');
            if ((0, model_js_1.propertyType)(property) !== 'default' || (0, model_js_1.propertyCardinality)(property) !== spec.cardinality)
                throw new Error('Choice property schema changed; no metadata or choices were written.');
            const requested = new Set();
            const nodes = [];
            for (const candidate of candidates) {
                const uuid = (0, model_js_1.entityUuid)(candidate), expected = spec.choices.find(c => c.uuid === uuid);
                if (!expected || expected.uuid !== await (0, model_js_1.identity)(`choice:${spec.key}:${expected.key}`) || requested.has(uuid))
                    throw new Error('Choice identity is not a unique deterministic Lecturer manifest identity.');
                requested.add(uuid);
            }
            // One read per stage for all choices of the property, not one per choice.
            const read = async () => { const found = await this.stored([...requested]); return uuid => found.get(uuid) ?? null; };
            const validated = await read();
            for (const candidate of candidates) {
                const uuid = (0, model_js_1.entityUuid)(candidate), expected = spec.choices.find(c => c.uuid === uuid);
                const node = checkChoiceNode(validated(uuid), property, expected);
                if ((0, model_js_1.entityId)(node) !== (0, model_js_1.entityId)(candidate))
                    throw new Error('Choice graph-local identity changed; refresh the graph before retrying.');
                nodes.push({ node, expected });
            }
            if (!nodes.length)
                return [];
            const before = await this.gateway.choices(property);
            for (const { node } of nodes)
                if (before.some(other => (0, model_js_1.entityUuid)(other) !== (0, model_js_1.entityUuid)(node) && (0, model_js_1.entityTitle)(other).toLowerCase() === (0, model_js_1.entityTitle)(node).toLowerCase()))
                    throw new Error(`Another choice already uses this label in ${spec.label}; no automatic adoption or replacement.`);
            const needsOrigin = nodes.filter(({ node }) => (0, model_js_1.attr)(node, exports.CHOICE_ORIGIN) == null);
            if (needsOrigin.length)
                await this.originDefinition();
            await this.sameGraph(token);
            // The complete set was validated before the first write; prepare missing
            // provenance on the same nodes left by a previous interrupted install.
            for (const item of needsOrigin) {
                detail = { ...detail, stage: 'Prepare required choice provenance', choice: summary(item.node), method: 'Editor.upsertBlockProperty', args: [item.expected.uuid, exports.CHOICE_ORIGIN, (0, model_js_1.entityId)(property), { reset: false, entityId: true }] };
                await this.sameGraph(token);
                this.diagnostic(`Prepare choice provenance: ${spec.label} / ${(0, model_js_1.entityTitle)(item.node)}.`);
                await this.sdk.Editor.upsertBlockProperty(...detail.args);
                await this.sameGraph(token);
            }
            // Reread all inputs so registration cannot proceed after a silent no-op.
            const prepared = await read();
            for (const item of nodes)
                item.node = checkChoiceNode(prepared(item.expected.uuid), property, item.expected, { requireOrigin: true });
            const pending = nodes.filter(({ node }) => !(0, model_js_1.referenceIds)((0, model_js_1.attr)(node, exports.CHOICE_LINK)).includes((0, model_js_1.entityId)(property)));
            if (pending.length) {
                detail = { ...detail, stage: 'Register prepared native choices', method: 'Editor.addPropertyValueChoices', args: [(0, model_js_1.entityUuid)(property), pending.map(({ expected }) => expected.uuid)], choices: nodes.map(({ node }) => summary(node)) };
                await this.sameGraph(token);
                await this.sdk.Editor.addPropertyValueChoices(...detail.args);
                await this.sameGraph(token);
            }
            const verified = [], registered = await read();
            for (const item of nodes)
                verified.push(checkChoiceNode(registered(item.expected.uuid), property, item.expected, { requireOrigin: true, requireLink: true }));
            const after = await this.gateway.choices(property), remaining = new Set(after.map(model_js_1.entityUuid));
            if (before.some(node => !remaining.has((0, model_js_1.entityUuid)(node))))
                throw new Error('Unrelated existing choices disappeared during registration. Stop and inspect the graph; no automatic rollback was attempted.');
            await this.sameGraph(token);
            this.diagnostic(`Stored choices verified: ${spec.label}: ${verified.length}/${nodes.length} (origin + choice links).`);
            return verified;
        }
        catch (error) {
            // A generic invalid-data error is not converted to a fallback transaction.
            throw (0, errors_js_1.contextualError)(`Native choice registration failed.\nResolved metadata and API arguments: ${JSON.stringify(detail)}`, error);
        }
    }
}
exports.ChoiceRegistration = ChoiceRegistration;

}, {"./model.js":"src/model.js","./graph-check.js":"src/graph-check.js","./errors.js":"src/errors.js"}],
"src/errors.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorText = errorText;
exports.contextualError = contextualError;
exports.errorDetails = errorDetails;
/** Error transport is inconsistent across host builds: Error, string or object. */
function errorText(error) {
    if (error instanceof Error || error?.message)
        return String(error.message);
    if (typeof error === 'string')
        return error;
    try {
        return JSON.stringify(error) || String(error);
    }
    catch {
        return String(error);
    }
}
function contextualError(stage, error) {
    return new Error(`${stage}\n${errorText(error)}`, { cause: error });
}
function errorDetails(error) {
    const text = errorText(error);
    return error?.stack && !error.stack.startsWith(text) ? `${text}\n${error.stack}` : error?.stack || text;
}

}, {}],
"src/tag-properties.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TagPropertyCompatibility = exports.TAG_PROPERTIES = void 0;
/**
 * Compatibility boundary for native Tag Properties membership.
 *
 * Some desktop builds reject addTagProperty's case-page result as "Not a valid
 * tag", although getTag and database membership both recognize the same UUID.
 * Prefer the dedicated API for a single change; only that precise validation failure
 * permits the public upsertBlockProperty fallback. The installer links the fields of a
 * tag with `attach`, one checked write of the relation. No raw transaction or title
 * lookup is used.
 */
const model_js_1 = require("./model.js");
const graph_check_js_1 = require("./graph-check.js");
const errors_js_1 = require("./errors.js");
exports.TAG_PROPERTIES = 'logseq.property.class/properties';
const classTypes = { class: 'Tag', property: 'Property' };
const validationFailure = error => /^Not a valid (tag|property)[.!]?$/.test((0, errors_js_1.errorText)(error).trim());
const describe = e => ({ uuid: (0, model_js_1.entityUuid)(e), id: (0, model_js_1.entityId)(e), ident: (0, model_js_1.entityIdent)(e), title: (0, model_js_1.entityTitle)(e) });
class TagPropertyCompatibility {
    constructor(gateway, sdk, diagnostic = () => { }) {
        Object.assign(this, { gateway, sdk, diagnostic });
    }
    async definition(expected, kind) {
        const uuid = (0, model_js_1.entityUuid)(expected), nativeType = classTypes[kind];
        if (!nativeType || !model_js_1.UUID_RE.test(uuid))
            throw new Error(`Invalid ${kind} UUID in tag-property operation.`);
        // Join the built-in type in the database, not a shallow SDK tag-page shape.
        const rows = await this.gateway.rows(`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"] [?e :block/tags ?type] [?type :db/ident :logseq.class/${nativeType}]]`);
        const actual = rows[0]?.[0];
        if (rows.length !== 1 || !actual || (0, model_js_1.entityUuid)(actual) !== uuid)
            throw new Error(`Expected a stored native ${nativeType} at UUID ${uuid}; refusing schema changes.`);
        (0, model_js_1.assertOwned)(actual, kind);
        if (!Number.isSafeInteger((0, model_js_1.entityId)(actual)) || (0, model_js_1.entityId)(actual) <= 0 || (0, model_js_1.entityId)(actual) !== (0, model_js_1.entityId)(expected) || (0, model_js_1.entityIdent)(actual) !== (0, model_js_1.entityIdent)(expected)) {
            throw new Error(`Schema identity changed for ${uuid}; refresh the current graph before retrying.`);
        }
        if ((0, model_js_1.attr)(actual, 'logseq.property/deleted-at') != null)
            throw new Error(`Schema definition is recycled: ${uuid}. No automatic restore or replacement was attempted.`);
        return actual;
    }
    async sameGraph(token) {
        if (!await (0, graph_check_js_1.isGraph)(this.gateway, token))
            throw new Error('Graph changed during tag-property attachment. No further writes were attempted.');
    }
    async builtInRelation() {
        const relation = await this.gateway.property(exports.TAG_PROPERTIES);
        if (!relation || (0, model_js_1.entityIdent)(relation) !== exports.TAG_PROPERTIES || (0, model_js_1.propertyType)(relation) !== 'property' || (0, model_js_1.propertyCardinality)(relation) !== 'many') {
            throw new Error('Native Tag Properties relation is missing or has an unsupported schema. No replacement definition was created.');
        }
    }
    async verify(tag, property, before, present) {
        const after = await this.definition(tag, 'class');
        const fieldId = (0, model_js_1.entityId)(property), ids = (0, model_js_1.referenceIds)((0, model_js_1.attr)(after, exports.TAG_PROPERTIES));
        if (ids.includes(fieldId) !== present) {
            throw new Error(`${present ? 'Missing' : 'Remaining'} tag-property assignment: ${(0, model_js_1.entityTitle)(after)} -> ${(0, model_js_1.entityTitle)(property)}. The host did not persist the requested relationship.`);
        }
        const unrelated = before.filter(id => id !== fieldId);
        if (unrelated.some(id => !ids.includes(id)))
            throw new Error('Unrelated tag-property assignments changed during the operation. Stop and inspect the graph; automatic rollback was not attempted.');
        this.diagnostic(`Stored field ${present ? 'link' : 'removal'} verified: #${(0, model_js_1.entityTitle)(after)} -> ${(0, model_js_1.entityTitle)(property)}.`);
        return after;
    }
    /**
     * Link several fields to one tag with one write of the whole Tag Properties relation
     * (todo.md P1). Logseq 2.0.2 rejects Editor.addTagProperty for a tag made by createTag,
     * so a link per field costs one compatibility write each; the relation is a plain
     * many-reference property, which upsertBlockProperty sets as a whole. The fields read
     * before stay, and every requested field must be stored afterwards.
     */
    async attach(tag, properties, { current = null } = {}) {
        const token = await (0, graph_check_js_1.currentGraph)(this.gateway);
        let detail = { tag: describe(tag), properties: properties.map(describe) };
        try {
            const actualTag = current && (0, model_js_1.entityUuid)(current) === (0, model_js_1.entityUuid)(tag) && (0, model_js_1.entityId)(current) === (0, model_js_1.entityId)(tag) ? current : await this.definition(tag, 'class');
            const actual = [];
            for (const property of properties)
                actual.push(await this.definition(property, 'property'));
            const before = (0, model_js_1.referenceIds)((0, model_js_1.attr)(actualTag, exports.TAG_PROPERTIES));
            const missing = actual.filter(property => !before.includes((0, model_js_1.entityId)(property)));
            await this.sameGraph(token);
            if (!missing.length)
                return actualTag;
            await this.builtInRelation();
            await this.sameGraph(token);
            detail = { ...detail, method: 'Editor.upsertBlockProperty', args: [(0, model_js_1.entityUuid)(actualTag), exports.TAG_PROPERTIES, [...before, ...missing.map(model_js_1.entityId)], { reset: true, entityId: true }] };
            await this.sdk.Editor.upsertBlockProperty(...detail.args);
            await this.sameGraph(token);
            const after = await this.definition(actualTag, 'class');
            const ids = (0, model_js_1.referenceIds)((0, model_js_1.attr)(after, exports.TAG_PROPERTIES));
            const lost = missing.find(property => !ids.includes((0, model_js_1.entityId)(property)));
            if (lost)
                throw new Error(`Missing tag-property assignment: ${(0, model_js_1.entityTitle)(after)} -> ${(0, model_js_1.entityTitle)(lost)}. The host did not persist the requested relationship.`);
            if (before.some(id => !ids.includes(id)))
                throw new Error('Unrelated tag-property assignments changed during the operation. Stop and inspect the graph; automatic rollback was not attempted.');
            this.diagnostic(`Stored ${missing.length} field link${missing.length === 1 ? '' : 's'} verified: #${(0, model_js_1.entityTitle)(after)}.`);
            await this.sameGraph(token);
            return after;
        }
        catch (error) {
            throw (0, errors_js_1.contextualError)(`Tag-property attachment failed.\nResolved identities and API arguments: ${JSON.stringify(detail)}`, error);
        }
    }
    /** `current` may be the tag definition that the previous change of the same tag returned and verified. */
    async change(tag, property, present, { current = null } = {}) {
        const token = await (0, graph_check_js_1.currentGraph)(this.gateway);
        let detail = { tag: describe(tag), property: describe(property) };
        try {
            let actualTag = current && (0, model_js_1.entityUuid)(current) === (0, model_js_1.entityUuid)(tag) && (0, model_js_1.entityId)(current) === (0, model_js_1.entityId)(tag) ? current : await this.definition(tag, 'class');
            let actualProperty = await this.definition(property, 'property');
            let before = (0, model_js_1.referenceIds)((0, model_js_1.attr)(actualTag, exports.TAG_PROPERTIES));
            await this.sameGraph(token);
            if (before.includes((0, model_js_1.entityId)(actualProperty)) === present)
                return actualTag;
            const method = present ? 'addTagProperty' : 'removeTagProperty';
            const args = [(0, model_js_1.entityUuid)(actualTag), (0, model_js_1.entityUuid)(actualProperty)];
            detail = { ...detail, method: `Editor.${method}`, args };
            try {
                await this.sdk.Editor[method](...args);
            }
            catch (error) {
                // Permission errors, timeouts, transport errors and unknown failures are
                // never converted into retries of a possibly already-applied mutation.
                if (!validationFailure(error))
                    throw error;
                this.diagnostic(`Compatibility: Editor.${method} rejected a database-verified definition (${(0, errors_js_1.errorText)(error)}). Using the checked native Tag Properties relation.`);
                await this.sameGraph(token);
                actualTag = await this.definition(tag, 'class');
                actualProperty = await this.definition(property, 'property');
                before = (0, model_js_1.referenceIds)((0, model_js_1.attr)(actualTag, exports.TAG_PROPERTIES));
                await this.builtInRelation();
                await this.sameGraph(token);
                const fieldId = (0, model_js_1.entityId)(actualProperty);
                if (before.includes(fieldId) !== present) {
                    if (present) {
                        // A scalar reference, not an array, is appended without replacing
                        // existing fields. Never turn it into a literal numeric property.
                        detail = { ...detail, fallback: 'Editor.upsertBlockProperty', fallbackArgs: [(0, model_js_1.entityUuid)(actualTag), exports.TAG_PROPERTIES, fieldId, { reset: false, entityId: true }] };
                        await this.sdk.Editor.upsertBlockProperty(...detail.fallbackArgs);
                    }
                    else {
                        // Removal is only invoked after the installer's unused-schema check.
                        // Keep every other current assignment; don't delete user field data.
                        const keep = before.filter(id => id !== fieldId);
                        detail = { ...detail, fallback: keep.length ? 'Editor.upsertBlockProperty' : 'Editor.removeBlockProperty' };
                        if (keep.length) {
                            detail.fallbackArgs = [(0, model_js_1.entityUuid)(actualTag), exports.TAG_PROPERTIES, keep, { reset: true, entityId: true }];
                            await this.sdk.Editor.upsertBlockProperty(...detail.fallbackArgs);
                        }
                        else {
                            detail.fallbackArgs = [(0, model_js_1.entityUuid)(actualTag), exports.TAG_PROPERTIES];
                            await this.sdk.Editor.removeBlockProperty(...detail.fallbackArgs);
                        }
                    }
                }
            }
            await this.sameGraph(token);
            const after = await this.verify(actualTag, actualProperty, before, present);
            await this.sameGraph(token);
            return after;
        }
        catch (error) {
            throw (0, errors_js_1.contextualError)(`Tag-property ${present ? 'attachment' : 'removal'} failed.\nResolved identities and API arguments: ${JSON.stringify(detail)}`, error);
        }
    }
}
exports.TagPropertyCompatibility = TagPropertyCompatibility;

}, {"./model.js":"src/model.js","./graph-check.js":"src/graph-check.js","./errors.js":"src/errors.js"}],
"src/async.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sleep = void 0;
exports.withTimeout = withTimeout;
exports.isTimeoutError = isTimeoutError;
exports.retryRead = retryRead;
const errors_js_1 = require("./errors.js");
/** Bound read-only requests. A timeout does not cancel the host's underlying RPC.
 * Never automatically retry a write or release a write lock because of this helper.
 */
function withTimeout(fn, ms = 8000, label = 'Logseq request') {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`${label} did not respond within ${ms} ms. The UI remains available; check Diagnostics.`)), ms);
        Promise.resolve().then(fn).then(resolve, reject).finally(() => clearTimeout(timer));
    });
}
const TIMEOUT_TEXT = /did not respond within \d+ ms|\[deferred timeout\]/;
/** True when the error, or any wrapped cause, is a read timeout from this
 * adapter or from the host's plugin bridge. */
function isTimeoutError(error) {
    for (let e = error, depth = 0; e && depth < 10; e = e.cause, depth++)
        if (TIMEOUT_TEXT.test((0, errors_js_1.errorText)(e)))
            return true;
    return false;
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
exports.sleep = sleep;
/** Repeat a read-only check while the host is busy. Only for reads: the
 * caller must never pass a function that writes. */
async function retryRead(fn, { delaysMs = [], retryable = isTimeoutError, onRetry = () => { } } = {}) {
    for (let attempt = 0;; attempt++) {
        try {
            return await fn(attempt);
        }
        catch (error) {
            if (attempt >= delaysMs.length || !retryable(error))
                throw error;
            onRetry({ check: attempt + 2, total: delaysMs.length + 1, delayMs: delaysMs[attempt], error });
            await (0, exports.sleep)(delaysMs[attempt]);
        }
    }
}

}, {"./errors.js":"src/errors.js"}],
"src/slide-reference.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatSlideReference = void 0;
exports.compareOrderPaths = compareOrderPaths;
exports.publicationReferences = publicationReferences;
const chapter_start_reference_js_1 = require("./chapter-start-reference.js");
/** Compare native order paths (root-to-node lists of block/order keys). */
function compareOrderPaths(a, b) {
    for (let i = 0; i < Math.min(a.length, b.length); i++)
        if (a[i] !== b[i])
            return a[i] < b[i] ? -1 : 1;
    return a.length - b.length;
}
const formatSlideReference = n => 'S' + n;
exports.formatSlideReference = formatSlideReference;
/** Number complete normalized outline facts for one Lecture. */
function publicationReferences(root, nodes, profile = {}) {
    if (nodes.some(node => !node.uuid || !Array.isArray(node.path) || !node.path.length ||
        node.path.some(key => typeof key !== 'string' || !key)))
        return null;
    const ordered = [...nodes].sort((a, b) => compareOrderPaths(a.path, b.path));
    const seen = new Map([[root.uuid, []]]);
    for (const [index, node] of ordered.entries()) {
        const parent = seen.get(node.parent);
        if (!parent || seen.has(node.uuid) || compareOrderPaths(parent, node.path.slice(0, -1)) !== 0 ||
            (index && compareOrderPaths(ordered[index - 1].path, node.path) === 0))
            return null;
        seen.set(node.uuid, node.path);
    }
    const chapters = (0, chapter_start_reference_js_1.chapterStartPositions)(root, ordered, profile);
    const slides = new Map();
    let firstSlide = null, position = 0;
    for (const node of ordered) {
        const chapter = chapters.get(node.uuid);
        if (chapter?.state === 'established')
            chapter.reference = ++position;
        if (node.kind === 'slide') {
            firstSlide ?? (firstSlide = node.uuid);
            slides.set(node.uuid, ++position);
        }
    }
    return { slides, chapters, firstSlide };
}

}, {"./chapter-start-reference.js":"src/chapter-start-reference.js"}],
"src/chapter-start-reference.js": [function(module, exports, require) {
"use strict";
/** Graph-only eligibility. Inputs use null for absence and "unknown" for unreadable values.
 * Retired chapter overview values take no part in presence (refine-content-ribbons). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.chapterStartPositions = chapterStartPositions;
const NO = 0, MAYBE = 1, YES = 2;
const truth = value => value === 'unknown' ? MAYBE : value ? YES : NO;
const permits = value => truth(value === 'unknown' ? value : value == null || ['presentation', 'both', 'show'].includes(value));
const includes = (mode, list) => truth(mode === 'unknown' ? mode : mode === 'both' || mode === list);
const lists = ['roadmap', 'chapter-contents'];
function chapterMode(local, defaults) {
    if (local.chapter_start_mode != null)
        return local.chapter_start_mode;
    return defaults.find(value => value != null);
}
function chapterStartPositions(root, nodes, profile) {
    const outputs = root.fields.outputs;
    const enabled = truth(outputs === 'unknown' ? outputs : outputs == null || outputs.includes('presentation'));
    const context = new Map([[root.uuid, { visible: Math.min(enabled, permits(root.fields.visibility)), structure: 'publication' }]]);
    const chapters = new Map(), conditions = new Map();
    for (const node of nodes) {
        const parent = context.get(node.parent);
        const fields = node.fields;
        const inNote = parent.inNote || node.kind === 'output-note';
        const loose = node.kind === 'block' && !node.tagged && !inNote && ['publication', 'chapter'].includes(parent.structure);
        const removed = loose || ['block-background', 'slide-background', 'logo'].includes(node.kind);
        const localVisibility = Math.min(permits(fields.visibility), node.kind === 'contents' ? permits(fields.contents_outputs) : YES, inNote || removed ? NO : YES);
        const visible = Math.min(parent.visible, localVisibility);
        // Compare descendant eligibility conditional on the containing Chapter
        // being visible. The last uncertain ancestor represents that whole chain.
        const withinChapter = Math.min(parent.withinChapter ?? YES, localVisibility);
        const previous = parent.condition ?? null;
        const condition = localVisibility === MAYBE ? node.uuid : previous;
        if (localVisibility === MAYBE)
            conditions.set(node.uuid, previous);
        const structural = ['chapter', 'slide'].includes(node.kind);
        const newChapter = node.kind === 'chapter';
        const owner = newChapter ? node.uuid : parent.owner;
        const placement = fields.presentation_contents_mode;
        const structure = structural ? node.kind : node.kind === 'contents' && placement != null ? 'slide' : parent.structure;
        context.set(node.uuid, { visible, inNote, owner, structure,
            withinChapter: newChapter ? YES : withinChapter, condition: newChapter ? null : condition });
        if (newChapter)
            chapters.set(owner, { node, visible, members: [], suppression: [NO, NO], matching: [new Set(), new Set()] });
        const chapter = chapters.get(owner);
        if (!chapter || withinChapter === NO)
            continue;
        if (node.kind === 'slide') {
            const included = fields.include_in_toc == null ? YES : truth(fields.include_in_toc);
            chapter.members.push({ condition, eligibility: [withinChapter, Math.min(withinChapter, included)] });
        }
        if (node.kind === 'contents') {
            const legacy = fields.contents_scope;
            const validDepth = fields.presentation_contents_depth === 'unknown' ? MAYBE : YES;
            const supplied = placement == null
                ? [NO, Math.min(truth(legacy === 'unknown' ? legacy : legacy === 'chapter'), validDepth)]
                : lists.map(list => includes(placement, list));
            supplied.forEach((value, i) => {
                chapter.suppression[i] = Math.max(chapter.suppression[i], Math.min(withinChapter, value));
                if (value === YES)
                    chapter.matching[i].add(condition);
            });
        }
    }
    const suppressed = (condition, matching) => {
        for (let current = condition;; current = conditions.get(current)) {
            if (matching.has(current))
                return true;
            if (current === null)
                return false;
        }
    };
    return new Map([...chapters].map(([uuid, { node, visible, members, suppression, matching }]) => {
        const mode = chapterMode(node.fields, [root.fields.chapter_start_mode, profile?.chapter_start_mode]);
        const remaining = Math.max(...lists.map((list, i) => {
            let membership = NO;
            for (const { condition, eligibility } of members) {
                if (!suppressed(condition, matching[i]))
                    membership = Math.max(membership, eligibility[i]);
            }
            return Math.min(visible, includes(mode, list), membership, YES - suppression[i]);
        }));
        if (remaining === YES)
            return [uuid, { state: 'established' }];
        if (remaining === NO)
            return [uuid, { state: 'absent' }];
        const reason = mode === 'unknown' ? 'Chapter-start mode or Design profile' :
            visible === MAYBE ? 'Lecture outputs or Chapter Visibility' : 'Slide eligibility or placed Contents';
        return [uuid, { state: 'unresolved', reason }];
    }));
}

}, {}],
"src/outline-snapshot.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutlineWorkQueue = void 0;
exports.taggedBaseline = taggedBaseline;
exports.outlineReadSnapshot = outlineReadSnapshot;
exports.mapOutlineModels = mapOutlineModels;
exports.trackOutlineReads = trackOutlineReads;
const model_js_1 = require("./model.js");
// The initial tag snapshot already contains full native rows. Keep only a
// complete, bounded result. A subset can never establish Slide order.
function taggedBaseline(graph, tags, nodes) {
    if (!nodes.length || nodes.length > 1000)
        return null;
    const byId = new Map(), byUuid = new Map(), coverage = new Set(tags);
    for (const node of nodes) {
        const id = (0, model_js_1.entityId)(node), uuid = (0, model_js_1.entityUuid)(node);
        if (!Number.isSafeInteger(id) || !uuid || byId.has(id) || byUuid.has(uuid) ||
            !(0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags')).some(tag => coverage.has(tag)))
            return null;
        byId.set(id, node);
        byUuid.set(uuid, node);
    }
    return { graph, byId, byUuid, coverage };
}
/** Read sharing lasts for one data revision: native edits invalidate the
 * snapshot. Bounded read maps also support long scrolling sessions. In-flight promises also deduplicate slide/ancestor reads. */
function outlineReadSnapshot(gateway) {
    const view = Object.create(gateway);
    const loaded = new Map();
    // blocks() and pull() both return full native rows. Share parents already
    // in the visible batch only within this data revision.
    view.rememberBlocks = nodes => {
        for (const node of nodes) {
            const id = (0, model_js_1.entityId)(node);
            if (!Number.isSafeInteger(id) || id <= 0)
                continue;
            if (loaded.size >= 1000)
                loaded.delete(loaded.keys().next().value);
            loaded.set(id, node);
        }
    };
    for (const name of ['pull', 'pullMany', 'taggedNodes']) {
        const reads = new Map();
        view[name] = (...args) => {
            if (name === 'pull' && args.length === 1 && loaded.has(args[0]))
                return Promise.resolve(loaded.get(args[0]));
            const seed = view.baseline;
            if (seed && args.length === 1) {
                const [ids] = args;
                if (name === 'pull' && seed.byId.has(ids))
                    return Promise.resolve(seed.byId.get(ids));
                if (name === 'pullMany' && ids.every(id => seed.byId.has(id)))
                    return Promise.resolve(ids.map(id => seed.byId.get(id)));
                if (name === 'taggedNodes' && ids.every(id => seed.coverage.has(id))) {
                    const included = new Set(ids);
                    return Promise.resolve([...seed.byId.values()].filter(row => (0, model_js_1.referenceIds)((0, model_js_1.attr)(row, 'block/tags')).some(id => included.has(id))));
                }
            }
            const key = JSON.stringify(args);
            if (!reads.has(key)) {
                if (reads.size >= 512)
                    reads.delete(reads.keys().next().value);
                const pending = Promise.resolve().then(() => gateway[name](...args)).catch(error => { if (reads.get(key) === pending)
                    reads.delete(key); throw error; });
                reads.set(key, pending);
            }
            return reads.get(key);
        };
    }
    return view;
}
/** Bound model work rather than flooding the iframe/host bridge. */
async function mapOutlineModels(items, read, { concurrency = 8 } = {}) {
    const results = new Array(items.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
        while (next < items.length) {
            const index = next++;
            results[index] = await read(items[index]);
        }
    }));
    return results;
}
/** Slow slide ordering cannot occupy the ordinary-block lane. */
class OutlineWorkQueue {
    constructor() { this.lanes = [{ limit: 8, active: 0, pending: [] }, { limit: 2, active: 0, pending: [] }]; }
    run(read, slide = false) {
        const lane = this.lanes[slide ? 1 : 0];
        return new Promise((resolve, reject) => { lane.pending.push({ read, resolve, reject }); this.drain(lane); });
    }
    drain(lane) {
        while (lane.active < lane.limit && lane.pending.length) {
            const job = lane.pending.shift();
            lane.active++;
            Promise.resolve().then(job.read).then(job.resolve, job.reject).finally(() => { lane.active--; this.drain(lane); });
        }
    }
}
exports.OutlineWorkQueue = OutlineWorkQueue;
// Keep the actual data dependencies of a model, including unsuccessful lookups
// and ancestors of blocks without controls. Shared reads still use one snapshot.
function trackOutlineReads(reads, dependencies, parents = dependencies) {
    const tracked = Object.create(reads);
    tracked.pull = (id, ...args) => {
        parents.add(id);
        return reads.pull(id, ...args);
    };
    tracked.pullMany = (ids, ...args) => {
        for (const id of ids)
            dependencies.add(id);
        return reads.pullMany(ids, ...args);
    };
    tracked.taggedNodes = async (...args) => {
        const rows = await reads.taggedNodes(...args);
        for (const row of rows)
            dependencies.add((0, model_js_1.entityId)(row));
        return rows;
    };
    return tracked;
}

}, {"./model.js":"src/model.js"}],
"src/outline-fields.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appIdSuggestions = appIdSuggestions;
exports.typeContext = typeContext;
exports.browserContext = browserContext;
exports.outlineModel = outlineModel;
exports.parseOutlineValue = parseOutlineValue;
exports.isOutputCaption = isOutputCaption;
exports.saveRibbonText = saveRibbonText;
exports.saveOutlineField = saveOutlineField;
const formatting_context_js_1 = require("./formatting-context.js");
/** A view model for both native-outline controls and the fixture. No DOM writes. */
const model_js_1 = require("./model.js");
const api_js_1 = require("./api.js");
const style_engine_js_1 = require("./style-engine.js");
const field_ui_js_1 = require("./field-ui.js");
const structure_context_js_1 = require("./structure-context.js");
const publication_metadata_js_1 = require("./publication-metadata.js");
const tag_selector_js_1 = require("./tag-selector.js");
const native_type_js_1 = require("./native-type.js");
const visibility_js_1 = require("./visibility.js");
const authoring_defaults_js_1 = require("./authoring-defaults.js");
const content_context_js_1 = require("./content-context.js");
const authoring_contract_js_1 = require("./authoring-contract.js");
const authoring_scope_js_1 = require("./authoring-scope.js");
const artifact_list_js_1 = require("./artifact-list.js");
async function appIdSuggestions(node, schema, inv, reads, edges) {
    const spec = schema.properties.find(property => property.key === 'apps');
    const apps = inv.properties.get('apps');
    if (!spec || !apps || !inv.tags.has('publication'))
        return [];
    const readApps = async (owner) => {
        const raw = (0, model_js_1.attr)(owner, (0, model_js_1.entityIdent)(apps));
        const ids = (0, api_js_1.propertyReferenceIds)(raw, spec);
        const references = new Map((ids.length ? await reads.pullMany(ids) : []).map(entity => [(0, model_js_1.entityId)(entity), entity]));
        return (0, artifact_list_js_1.readArtifactList)(spec, (0, api_js_1.decodePropertyValue)(raw, spec, new Map(), references));
    };
    try {
        const seen = new Set();
        let owner = node;
        while (owner && !(0, formatting_context_js_1.formattingTypes)(owner, inv, edges).includes('publication')) {
            const id = (0, model_js_1.entityId)(owner);
            if (seen.has(id) || seen.size >= 128 || (0, model_js_1.attr)(owner, 'block/link'))
                return [];
            seen.add(id);
            const parents = (0, model_js_1.referenceIds)((0, model_js_1.attr)(owner, 'block/parent') ?? (0, model_js_1.attr)(owner, 'block/page'));
            if (parents.length !== 1)
                return [];
            owner = await reads.pull(parents[0]);
            if ((0, model_js_1.entityId)(owner) !== parents[0])
                return [];
        }
        if (!owner)
            return [];
        const local = await readApps(owner);
        if (local.kind !== 'inherit')
            return local.ids;
        const ref = inv.properties.get('design_profile');
        const profileIds = ref ? (0, model_js_1.referenceIds)((0, model_js_1.attr)(owner, (0, model_js_1.entityIdent)(ref))) : [];
        if (profileIds.length !== 1)
            return [];
        const profile = await reads.pull(profileIds[0]);
        if ((0, model_js_1.entityId)(profile) !== profileIds[0] || !(0, formatting_context_js_1.formattingTypes)(profile, inv, edges).includes('design-profile'))
            return [];
        return (await readApps(profile)).ids;
    }
    catch {
        return [];
    }
}
/** The types of the node directly above: a Logo belongs directly under a Design profile. */
async function typeContext(node, inv, edges, gateway) {
    const parent = (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/parent') ?? (0, model_js_1.attr)(node, 'block/page'))[0];
    const owner = parent == null ? null : await gateway.pull(parent);
    return owner ? (0, style_engine_js_1.tagKeyClosure)((0, api_js_1.directTagIds)(owner), new Map([...inv.tags].map(([key, e]) => [(0, model_js_1.entityId)(e), key])), edges) : [];
}
async function browserContext(node, inv, edges, gateway) {
    const seen = new Set();
    const known = new Map([...inv.tags].map(([key, e]) => [(0, model_js_1.entityId)(e), key]));
    let direct;
    while (node) {
        const id = (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/parent'))[0];
        if (id == null || seen.has(id))
            break;
        seen.add(id);
        node = await gateway.pull(id);
        if (!node)
            throw Error('Browser parent unavailable. Refresh before editing.');
        const types = (0, style_engine_js_1.tagKeyClosure)((0, api_js_1.directTagIds)(node), known, edges);
        direct ?? (direct = types);
        if (types.includes('browser'))
            return { $insideBrowser: true, $context: direct, $browserOwner: (0, model_js_1.entityUuid)(node) };
        if (!types.includes('group'))
            break;
    }
    return { $insideBrowser: false, $context: direct ?? [] };
}
async function outlineModel(node, schema, inv, gateway, edges) {
    node = structuredClone(node);
    const known = new Map([...inv.tags].map(([key, e]) => [(0, model_js_1.entityId)(e), key]));
    const types = (0, style_engine_js_1.tagKeyClosure)((0, api_js_1.directTagIds)(node), known, edges);
    if ((0, model_js_1.entityIdent)(node))
        return null;
    const context = types.length ? { kind: 'tagged' } : await (0, formatting_context_js_1.resolveFormattingContext)(node, inv, edges, gateway);
    // A failed read is not an answer: callers must not keep it as "no controls" (todo.md P7).
    if (context.kind === 'unavailable') {
        if (context.reason === 'parent-read-failed')
            throw context.error;
        return null;
    }
    const background = types.some(t => ['slide-background', 'block-background'].includes(t));
    const tags = new Set((0, api_js_1.directTagIds)(node));
    // slide-context-formatting: a link to a native asset block shows that asset, unless the asset
    // block has a Caption of its own; then the link is a figure reference (as in the app).
    const linked = new Set((0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/refs')).filter(id => !tags.has(id)));
    const refs = new Set(linked);
    for (const p of schema.properties)
        if (inv.properties.has(p.key))
            for (const id of (0, api_js_1.propertyReferenceIds)((0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(inv.properties.get(p.key))), p))
                refs.add(id);
    const referenced = new Map((await gateway.pullMany([...refs])).map(e => [(0, model_js_1.entityId)(e), e]));
    const captions = schema.properties.filter(p => p.export?.path === 'figure.caption' && inv.properties.has(p.key));
    const captioned = entity => captions.some(p => String((0, model_js_1.attr)(entity, (0, model_js_1.entityIdent)(inv.properties.get(p.key))) ?? '').trim() !== '');
    const media = new Map([...referenced].filter(([id, entity]) => !linked.has(id) || background || !captioned(entity)));
    // Most children of a Slide are paragraphs. Resolve content and referenced
    // assets first, before decoding every field for an editor that cannot appear.
    const content = context.kind === 'contextual' ? (0, content_context_js_1.withContentContext)({}, node, types, media) : null;
    const contextual = content ? (0, formatting_context_js_1.contextualFieldKeys)(schema, content) : null;
    if (contextual && !contextual.length)
        return null;
    const choices = new Map();
    for (const p of schema.properties)
        for (const c of p.choices ?? []) {
            const e = inv.choices.get(c.uuid);
            if (e)
                choices.set((0, model_js_1.entityId)(e), c);
        }
    const storedValues = Object.fromEntries(schema.properties.map(p => [p.key, inv.properties.has(p.key) ? (0, api_js_1.decodePropertyValue)((0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(inv.properties.get(p.key))), p, choices, referenced) : undefined]));
    const values = (0, authoring_scope_js_1.withoutRetiredValues)(structuredClone(storedValues));
    values.date_mode = (0, publication_metadata_js_1.resolvedDateMode)(values);
    let conflict = '';
    if (types.includes('block')) {
        const selector = schema.selectors.find(s => s.nativeProperty === 'block_type'), state = (0, tag_selector_js_1.familyState)(node, schema, selector, inv);
        try {
            const request = (0, native_type_js_1.nativeTypeKey)(node, schema, selector, inv);
            if (request && request !== state.key)
                conflict = `Block type differs from the actual tag. Select the intended type to apply it.`;
        }
        catch (e) {
            conflict = e.message;
        }
        if (state.conflict)
            conflict = 'Multiple Lecturer block types. Select one type to resolve.';
        // Actual tag governs fields. Never pretend that an unsynchronized native choice is applied.
        values.block_type = state.key;
        if (['browser-pane', 'group'].includes(state.key))
            Object.assign(values, await browserContext(node, inv, edges, gateway));
        else
            values.$context = await typeContext(node, inv, edges, gateway);
    }
    Object.assign(values, (0, content_context_js_1.withContentContext)(values, node, types, media));
    if (types.includes('slide') || types.includes('chapter')) {
        const context = await (gateway.firstSlideContext ? gateway.firstSlideContext(node) : (0, structure_context_js_1.firstSlideContext)(node, inv, gateway, { schema, edges }));
        if (types.includes('slide')) {
            values.$firstSlide = context.firstSlide;
            values.$slideReference = Number.isInteger(context.reference) ? context.reference : null;
        }
        else {
            values.$chapterStartReference = context.chapter ?? null;
        }
    }
    const keys = contextual ?? (0, model_js_1.inheritedPropertyKeys)(schema, types);
    const all = (0, field_ui_js_1.orderedFields)(schema, keys).filter(p => inv.properties.has(p.key) && !p.deprecated);
    const suggestedAppIds = types.includes('app-component') && all.some(p => p.key === 'app_component_app_id')
        ? await appIdSuggestions(node, schema, inv, gateway, edges) : [];
    return { uuid: (0, model_js_1.entityUuid)(node), node, types, context, keys, values, storedValues, all, conflict,
        suggestedAppIds, visible: all.filter(p => (0, field_ui_js_1.fieldIsVisible)(p, values)) };
}
function parseOutlineValue(spec, input, inv) {
    if (spec.ui?.trim && typeof input === 'string')
        input = input.trim();
    (0, authoring_contract_js_1.validateAuthoringValue)(spec, input);
    if (spec.choices) {
        const list = spec.cardinality === 'many' ? input : (input == null || input === '' ? [] : [input]);
        if (!Array.isArray(list))
            throw new Error('Expected a choice list.');
        const ids = list.map(key => (0, model_js_1.entityId)((0, authoring_defaults_js_1.choiceEntity)(spec, key, inv)));
        return { value: spec.cardinality === 'many' ? (ids.length ? ids : null) : ids[0] ?? null, entityId: true };
    }
    if (input == null || input === '')
        return { value: null, entityId: false };
    if (spec.type === 'date')
        return { value: (0, publication_metadata_js_1.isoDate)(input), entityId: false };
    if (spec.type === 'number') {
        const n = Number(input);
        if (!Number.isFinite(n) || (spec.integer && !Number.isInteger(n)) || (spec.min != null && n < spec.min) || (spec.max != null && n > spec.max))
            throw new Error(`Invalid ${spec.label}: check its numeric range.`);
        return { value: n, entityId: false };
    }
    if (spec.type === 'checkbox')
        return { value: input === true || input === 'true', entityId: false };
    if (!['default', 'url'].includes(spec.type) || spec.cardinality === 'many')
        throw new Error('Edit this field in More settings or Native fields.');
    if (spec.type === 'url')
        new URL(input);
    return { value: String(input), entityId: false };
}
/** Read-back verification concerns the stored field, not contextual defaults,
 * slide ordering, or unrelated references elsewhere in the node. */
const normalizedField = value => Array.isArray(value) ? JSON.stringify([...value].sort()) : JSON.stringify(value ?? null);
async function readOutlineField(node, spec, inv, gateway) {
    const choices = new Map();
    for (const choice of spec.choices ?? []) {
        const entity = inv.choices.get(choice.uuid);
        if (entity)
            choices.set((0, model_js_1.entityId)(entity), choice);
    }
    const raw = (0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(inv.properties.get(spec.key)));
    const ids = (0, api_js_1.propertyReferenceIds)(raw, spec).filter(id => !choices.has(id));
    const referenced = new Map((ids.length ? await gateway.pullMany(ids) : []).map(e => [(0, model_js_1.entityId)(e), e]));
    return (0, api_js_1.decodePropertyValue)(raw, spec, choices, referenced);
}
function isOutputCaption(key) {
    return key === 'presentation_figure_caption' || key === 'document_figure_caption';
}
// A missing native value falls back to the shared caption. Materialize the other
// output before clearing that fallback, even when the edited field is blank.
async function saveRibbonText(options) {
    const { key, model } = options;
    const shared = model.storedValues.figure_caption;
    if (!isOutputCaption(key) || !shared)
        return saveOutlineField(options);
    const peer = key === 'presentation_figure_caption' ? 'document_figure_caption' : 'presentation_figure_caption';
    const changes = {};
    if (!model.storedValues[peer])
        changes[peer] = shared;
    changes[key] = options.input;
    changes.figure_caption = null;
    let result;
    const stored = {};
    try {
        for (const [field, input] of Object.entries(changes)) {
            result = await saveOutlineField({ ...options, key: field, input });
            stored[field] = result.stored;
        }
    }
    catch (error) {
        if (Object.keys(stored).length)
            throw new Error('Caption partly saved. Refresh and review both outputs. ' + error.message);
        throw error;
    }
    return { ...result, stored: stored[key], captionChanges: stored };
}
async function saveOutlineField({ gateway, installer, schema, inv, model, graph, key, input, visibilityMigration, defaultSettings = {}, onProgress = () => { } }) {
    const spec = schema.properties.find(p => p.key === key), property = inv.properties.get(key);
    if (!spec || !property)
        throw new Error('Install the requested property first.');
    return installer.exclusive(async () => {
        const session = await installer.session();
        if (session.token !== graph)
            throw new Error('Graph changed. Reload the outline control.');
        const node = await gateway.block(model.uuid);
        if (!node)
            throw new Error('This node no longer exists.');
        const edges = await gateway.parentEdges();
        const known = new Map([...inv.tags].map(([key, tag]) => [(0, model_js_1.entityId)(tag), key]));
        const types = (0, style_engine_js_1.tagKeyClosure)((0, api_js_1.directTagIds)(node), known, edges);
        if ((0, model_js_1.entityIdent)(node))
            throw new Error('The node type changed. Refresh before editing.');
        const current = types.length ? { context: { kind: 'tagged' }, keys: (0, model_js_1.inheritedPropertyKeys)(schema, types) } : await outlineModel(node, schema, inv, gateway, edges);
        if (!current || !current.keys.includes(key))
            throw new Error('The node type changed, content is unsupported or Slide context is unavailable. Refresh and reopen formatting before editing.');
        if (model.context?.kind === 'contextual' && (current.context.kind !== 'contextual' || current.context.slideId !== model.context.slideId))
            throw new Error('Slide context changed. Refresh and reopen formatting.');
        if (current.context.kind === 'contextual') {
            const definition = await gateway.property(spec.apiKey);
            const slideDefinition = await gateway.tag((0, model_js_1.entityUuid)(inv.tags.get('slide')));
            if (!slideDefinition || (0, model_js_1.entityId)(slideDefinition) !== (0, model_js_1.entityId)(inv.tags.get('slide')) || (0, model_js_1.entityIdent)(slideDefinition) !== (0, model_js_1.entityIdent)(inv.tags.get('slide')) || (0, model_js_1.attr)(slideDefinition, 'logseq.property/deleted-at') != null)
                throw new Error('Slide schema definition changed. Refresh Setup before editing.');
            if (!definition || (0, model_js_1.entityId)(definition) !== (0, model_js_1.entityId)(property) || (0, model_js_1.entityUuid)(definition) !== (0, model_js_1.entityUuid)(property) || (0, model_js_1.entityIdent)(definition) !== (0, model_js_1.entityIdent)(property) || (0, model_js_1.attr)(definition, 'logseq.property/deleted-at') != null || (0, model_js_1.propertyType)(definition) !== spec.type || (0, model_js_1.propertyCardinality)(definition) !== spec.cardinality)
                throw new Error('Property schema definition changed. Refresh Setup before editing.');
            if (input != null && input !== '' && !(0, field_ui_js_1.fieldIsRelevant)(spec, current.values))
                throw new Error('This field is no longer applicable to the content. Refresh and reopen formatting.');
        }
        if (spec.export?.path?.startsWith('browser.')) {
            const latest = await outlineModel(node, schema, inv, gateway, edges);
            if (!latest || !(0, field_ui_js_1.fieldIsRelevant)(spec, latest.values) ||
                JSON.stringify((0, model_js_1.attr)(node, 'block/parent')) !== JSON.stringify((0, model_js_1.attr)(model.node, 'block/parent')) ||
                model.values && model.values.$browserOwner !== latest.values.$browserOwner)
                throw Error('Browser placement or source changed. Refresh before saving.');
            if (key === 'browser_initial' && input === 'tab' && latest.values.browser_locked)
                throw Error('Unlock this pane before switching to Tab only.');
            if (key === 'browser_locked' && input === true && latest.values.browser_initial === 'tab')
                throw Error('Choose Shown before locking a Tab only pane.');
        }
        if (spec.deprecated)
            throw new Error('Retired Lecturer field: use Native fields to inspect preserved data.');
        const oldValue = await readOutlineField(node, spec, inv, gateway);
        if (current.context.kind === 'contextual' && model.storedValues && Object.hasOwn(model.storedValues, key) && normalizedField(model.storedValues[key]) !== normalizedField(oldValue))
            throw new Error('This field changed elsewhere. Refresh and review before saving.');
        const requested = Array.isArray(input) ? input : [input], old = Array.isArray(oldValue) ? oldValue : [oldValue];
        if (requested.some(v => spec.choices?.some(c => c.key === v && c.legacy) && !old.includes(v)))
            throw new Error('Retired Lecturer choice is not available for new authoring.');
        // Never overwrite an external edit made after these controls were rendered.
        const before = (0, model_js_1.attr)(model.node, (0, model_js_1.entityIdent)(property)), now = (0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(property));
        if (JSON.stringify(before) !== JSON.stringify(now))
            throw new Error('This field changed elsewhere. Refresh and review before saving.');
        onProgress('Writing property');
        if (key === 'block_type') {
            const selector = schema.selectors.find(s => s.nativeProperty === key);
            await (0, tag_selector_js_1.switchTagFamily)(gateway, session, model.uuid, schema, selector, input, inv);
            await (0, native_type_js_1.syncNativeType)(gateway, session, model.uuid, schema, selector, inv);
            await (0, authoring_defaults_js_1.initializeDefaults)(gateway, session, model.uuid, schema, inv, [input], () => { }, { overrides: defaultSettings });
            return { node: await gateway.block(model.uuid), edges };
        }
        await session.check();
        const parsed = parseOutlineValue(spec, input, inv);
        if (current.context.kind === 'contextual') {
            const latest = await gateway.block(model.uuid);
            const context = await (0, formatting_context_js_1.resolveFormattingContext)(latest, inv, await gateway.parentEdges(), gateway);
            if (context.kind !== 'contextual' || context.slideId !== current.context.slideId)
                throw new Error('Slide context changed. Refresh and reopen formatting.');
            if (['block/title', 'logseq.property.node/display-type', 'logseq.property.code/lang'].some(k => JSON.stringify((0, model_js_1.attr)(latest, k)) !== JSON.stringify((0, model_js_1.attr)(node, k))) || JSON.stringify((0, model_js_1.attr)(latest, (0, model_js_1.entityIdent)(property))) !== JSON.stringify((0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(property))))
                throw new Error('Content or field changed elsewhere. Refresh and review before saving.');
            if (normalizedField(await readOutlineField(latest, spec, inv, gateway)) !== normalizedField(oldValue))
                throw new Error('This field changed elsewhere. Refresh and review before saving.');
            await session.check();
        }
        if (key === 'visibility') {
            await visibilityMigration.commit(session, inv, (0, visibility_js_1.visibilitySnapshot)(node, schema, inv), input || null);
            return { node: await gateway.block(model.uuid), edges };
        }
        if (spec.type === 'date')
            await gateway.setDateValue(model.uuid, property, parsed.value, session);
        else
            await session.write(() => gateway.setValue(model.uuid, property, parsed.value, { entityId: parsed.entityId }));
        onProgress('Verifying stored property');
        const after = await gateway.block(model.uuid);
        if (!after)
            throw new Error('The saved node is no longer available.');
        const stored = await readOutlineField(after, spec, inv, gateway);
        await session.check();
        const expected = parsed.value == null ? undefined : spec.choices ? input : parsed.value;
        const normalize = v => Array.isArray(v) ? JSON.stringify([...v].sort()) : JSON.stringify(v ?? null);
        // Verify stored data only; inferred display defaults do not belong here.
        if (normalize(stored) !== normalize(expected))
            throw new Error(`Stored ${spec.label} failed read-back verification.`);
        return { node: after, edges, stored };
    });
}

}, {"./formatting-context.js":"src/formatting-context.js","./model.js":"src/model.js","./api.js":"src/api.js","./style-engine.js":"src/style-engine.js","./field-ui.js":"src/field-ui.js","./structure-context.js":"src/structure-context.js","./publication-metadata.js":"src/publication-metadata.js","./tag-selector.js":"src/tag-selector.js","./native-type.js":"src/native-type.js","./visibility.js":"src/visibility.js","./authoring-defaults.js":"src/authoring-defaults.js","./content-context.js":"src/content-context.js","./authoring-contract.js":"src/authoring-contract.js","./authoring-scope.js":"src/authoring-scope.js","./artifact-list.js":"src/artifact-list.js"}],
"src/style-engine.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StyleController = exports.validateCondition = exports.matches = void 0;
exports.declarations = declarations;
exports.validateStyles = validateStyles;
exports.computeVisual = computeVisual;
exports.cssString = cssString;
exports.compileCss = compileCss;
exports.tagKeyClosure = tagKeyClosure;
exports.styleProperties = styleProperties;
const visibility_js_1 = require("./visibility.js");
const model_js_1 = require("./model.js");
const api_js_1 = require("./api.js");
const outline_host_js_1 = require("./outline-host.js");
const conditions_js_1 = require("./conditions.js");
var conditions_js_2 = require("./conditions.js");
Object.defineProperty(exports, "matches", { enumerable: true, get: function () { return conditions_js_2.matches; } });
Object.defineProperty(exports, "validateCondition", { enumerable: true, get: function () { return conditions_js_2.validateCondition; } });
/** Deliberately not a raw CSS editor: declarations only, no remote URL loads. */
function declarations(input = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input))
        throw new Error('CSS declarations must be an object.');
    return Object.entries(input).map(([key, value]) => {
        if (!/^(--[a-zA-Z0-9_-]+|[a-z][a-z-]*)$/.test(key))
            throw new Error(`Invalid CSS property: ${key}`);
        const s = String(value);
        if (/[;{}<>@\\]/.test(s) || /(?:url|expression|image|image-set|-webkit-image-set|src)\s*\(/i.test(s))
            throw new Error(`Unsafe CSS value for ${key}. Use a local declaration, not a selector or URL.`);
        return `${key}:${s}`;
    }).join(';');
}
function validateStyles(styles, schema) {
    if (!styles || typeof styles.tags !== 'object')
        throw new Error('Styles need a tags object.');
    const tags = new Set(schema.tags.map(t => t.key)), props = new Set(schema.properties.map(p => p.key));
    declarations(styles.defaults?.frame);
    declarations(styles.defaults?.labelStyle);
    for (const [key, rule] of Object.entries(styles.tags)) {
        if (!tags.has(key))
            throw new Error(`Style references unknown tag key: ${key}`);
        if (rule.priority !== undefined && !Number.isFinite(rule.priority))
            throw new Error(`Invalid style priority: ${key}`);
        declarations(rule.frame);
        declarations(rule.labelStyle);
        for (const v of rule.variants ?? []) {
            (0, conditions_js_1.validateCondition)(v.when, props);
            declarations(v.frame);
            declarations(v.labelStyle);
        }
    }
    for (const [key, rule] of Object.entries(styles.visibility ?? {})) {
        if (!['show', 'presentation', 'document', 'hidden'].includes(key))
            throw new Error(`Unknown visibility style: ${key}`);
        declarations(rule.frame);
        if (rule.suffix !== undefined && typeof rule.suffix !== 'string')
            throw new Error('Visibility suffix must be text.');
    }
    for (const [category, rules] of Object.entries(styles.appearance ?? {})) {
        const field = category === 'views' ? 'view' : category === 'tones' ? 'tone' : null;
        if (!field)
            throw new Error('Unknown appearance category.');
        const keys = new Set(schema.properties.find(p => p.key === field)?.choices?.map(c => c.key));
        for (const [key, rule] of Object.entries(rules)) {
            if (!keys.has(key))
                throw new Error(`Unknown appearance value: ${key}`);
            declarations(rule.frame);
            declarations(rule.labelStyle);
        }
    }
    return styles;
}
function computeVisual(keys, values, schema, styles) {
    values = (0, visibility_js_1.visibilityStyleValues)(values);
    const selected = new Set(keys), byKey = new Map(schema.tags.map(t => [t.key, t]));
    function addParents(k) { const t = byKey.get(k); if (!t)
        return; for (const p of t.parents)
        if (!selected.has(p)) {
            selected.add(p);
            addParents(p);
        } }
    for (const k of [...selected])
        addParents(k);
    // Kahn ordering: parent-before-child always wins; priority orders ready siblings.
    const pending = new Map((0, model_js_1.topologicalTags)(schema.tags).filter(t => selected.has(t.key)).map(t => [t.key, t]));
    const ordered = [];
    while (pending.size) {
        const next = [...pending.values()].filter(t => t.parents.every(p => !pending.has(p))).sort((a, b) => (styles.tags[a.key]?.priority ?? 0) - (styles.tags[b.key]?.priority ?? 0))[0];
        if (!next)
            throw new Error('Cyclic style inheritance.');
        pending.delete(next.key);
        if (styles.tags[next.key])
            ordered.push(next);
    }
    const result = { frame: { ...styles.defaults?.frame }, labelStyle: { ...styles.defaults?.labelStyle }, label: false };
    const apply = rule => {
        Object.assign(result.frame, rule.frame);
        Object.assign(result.labelStyle, rule.labelStyle);
        if (Object.hasOwn(rule, 'label'))
            result.label = rule.label;
    };
    for (const t of ordered) {
        const rule = styles.tags[t.key];
        apply(rule);
        for (const variant of rule.variants ?? [])
            if ((0, conditions_js_1.matches)(variant.when, values))
                apply(variant);
    }
    if (selected.has('block') && !selected.has('output-note')) {
        const view = styles.appearance?.views?.[values.view];
        if (view)
            apply(view);
        const tone = styles.appearance?.tones?.[values.tone];
        if (tone) {
            apply(tone);
            if (tone.suffix)
                result.label = [result.label, tone.suffix].filter(Boolean).join(' / ');
        }
    }
    const decoration = styles.visibility?.[values.visibility];
    if (decoration && ordered.length) {
        Object.assign(result.frame, decoration.frame);
        if (decoration.suffix)
            result.label = [result.label, decoration.suffix].filter(Boolean).join(' / ');
    }
    return ordered.length ? result : null;
}
function cssString(text) { return '"' + String(text).replace(/[\x00-\x1f\x7f"\\<>]/g, c => '\\' + c.charCodeAt(0).toString(16) + ' ') + '"'; }
/** UUID selectors avoid depending on tag-label markup or CSS :has(). */
function compileCss(nodes, schema, styles, { showLabels = true } = {}) {
    validateStyles(styles, schema);
    const groups = new Map();
    for (const node of [...nodes].sort((a, b) => a.uuid.localeCompare(b.uuid))) {
        if (!model_js_1.UUID_RE.test(node.uuid))
            throw new Error('Invalid UUID in style data.');
        const visual = computeVisual(node.tagKeys, node.values, schema, styles);
        if (!visual)
            continue;
        const signature = JSON.stringify(visual);
        if (!groups.has(signature))
            groups.set(signature, { visual, selectors: [] });
        groups.get(signature).selectors.push(...(0, outline_host_js_1.outlineStyleSelectors)(node.uuid));
    }
    const css = ['/* Lecturer editor-only decorations. No content is rewritten. */'];
    for (const { visual, selectors } of groups.values()) {
        const label = showLabels && visual.label;
        // The inline header and the CSS-only fallback share the same configured
        // label. Set explicit empty values so nested blocks never inherit a title.
        // Native selection and navigation highlights own the background while
        // active. Keep the frame, but let Logseq's theme supply its highlight.
        const background = {}, frame = {};
        for (const [key, value] of Object.entries(visual.frame)) {
            (key === 'background' || key.startsWith('background-') ? background : frame)[key] = value;
        }
        css.push(`${selectors.join(',\n')}{${declarations(frame)};--ll-outline-label:${label ? cssString(label) : 'none'};--ll-outline-label-display:${label ? 'inline' : 'none'}}`);
        if (Object.keys(background).length)
            css.push(`${selectors.map(s => s + ':not(.selected):not(.block-highlight)').join(',\n')}{${declarations(background)}}`);
        if (label) {
            css.push(`${selectors.map(s => s + '::before').join(',\n')}{content:${cssString(label)};${declarations(visual.labelStyle)}}`);
            css.push(`${selectors.map(s => s + ' > .ll-outline-controls > .ll-topline > .ll-type-label').join(',\n')}{${declarations(visual.labelStyle)};margin-bottom:0}`);
        }
    }
    return css.join('\n');
}
function tagKeyClosure(tagIds, known, edges) {
    const parents = new Map();
    for (const [c, p] of edges) {
        if (!parents.has(c))
            parents.set(c, []);
        parents.get(c).push(p);
    }
    const result = new Set(), seen = new Set();
    function visit(id) { if (seen.has(id))
        return; seen.add(id); if (known.has(id))
        result.add(known.get(id)); for (const p of parents.get(id) ?? [])
        visit(p); }
    for (const id of tagIds)
        visit(id);
    return [...result];
}
// Include both legacy visibility axes because visibilityStyleValues can
// derive either representation. Custom variants may nest all/any conditions.
function styleProperties(schema, styles) {
    const keys = new Set(['visibility', 'presentation_visibility', 'document_visibility', 'view', 'tone']);
    function visit(condition) {
        if (condition.property)
            keys.add(condition.property);
        for (const child of condition.all ?? condition.any ?? [])
            visit(child);
    }
    for (const rule of Object.values(styles.tags)) {
        for (const variant of rule.variants ?? [])
            visit(variant.when);
    }
    return schema.properties.filter(property => keys.has(property.key));
}
class StyleController {
    constructor(sdk, gateway, schema, styles, getRuntime, settings, onStatus = () => { }, { isBusy = () => false } = {}) {
        Object.assign(this, { sdk, gateway, schema, styles, getRuntime, settings, onStatus, isBusy });
        this.initialSchedule = true;
        this.timer = null;
        this.running = false;
        this.again = false;
        this.generation = 0;
        this.disposed = false;
        this.lastCss = null;
        this.cssGraph = null;
        this.lastError = null;
    }
    inject(css) {
        if (css !== this.lastCss) {
            this.sdk.provideStyle({ key: 'lecturer-authoring', style: css });
            this.lastCss = css;
        }
    }
    clear() { this.projection = null; this.cssGraph = null; this.inject('/* Lecturer decorations disabled. */'); }
    // Invalidate pending work, not the visible decoration. Same-graph refreshes
    // replace CSS only after the complete new stylesheet is ready.
    invalidate() {
        this.generation++;
        if (!this.settings().enableStyles)
            this.clear();
        this.schedule();
    }
    // A graph boundary is different: never carry graph A's CSS into graph B.
    reset() { this.generation++; this.lastError = null; this.clear(); this.schedule(); }
    dataChanged(scope) {
        if (!this.settings().enableStyles || this.disposed)
            return;
        const previous = this.projection;
        // A cold projection can span several keystrokes. Keep that read alive,
        // but recheck membership before committing it if a row lost its tag.
        if (!previous && scope?.plain && (this.timer || this.running)) {
            if (this.running) {
                for (const id of scope.ids)
                    this.duringRead.add(id);
                if (this.duringRead.size > 1000) {
                    this.duringRead.clear();
                    this.invalidate();
                }
            }
            return;
        }
        if (!scope || !previous || [...scope.ids].some(id => previous.refs.has(id))) {
            this.invalidate();
            return;
        }
        // A formerly tagged row can now be an ordinary paragraph. Never skip
        // removal on the strength of the new shape alone.
        if (scope.plain && scope.rows.every(row => !previous.rows.has(row.uuid) && !previous.ids.has(row.id)))
            return;
        this.generation++;
        for (const row of scope.rows) {
            if (scope.tagged?.has(row.uuid) || previous.rows.has(row.uuid) || previous.ids.has(row.id))
                previous.pending.add(row.uuid);
        }
        this.schedule(true);
    }
    schedule(scoped = false) {
        if (!scoped)
            this.projection = null;
        if (this.disposed || this.timer)
            return;
        // First paint need not wait for the edit-throttling interval. Later
        // graph-wide updates remain throttled while typing.
        const delay = this.initialSchedule ? 0 : 650;
        this.initialSchedule = false;
        this.timer = setTimeout(() => { this.timer = null; void this.refresh(); }, delay);
    }
    async refresh() {
        if (this.disposed)
            return;
        if (this.running) {
            this.again = true;
            return;
        }
        if (!this.settings().enableStyles) {
            this.clear();
            return;
        }
        // Authoring defaults/type synchronization uses the same lock as the
        // installer. Ordinary keystrokes can hold it. Busy is NOT disabled.
        if (this.isBusy()) {
            this.schedule(true);
            return;
        }
        this.running = true;
        const generation = this.generation;
        this.duringRead = new Set();
        try {
            const graph = await this.gateway.graphToken();
            if (this.cssGraph && this.cssGraph !== graph)
                this.clear();
            const previous = this.projection;
            if (previous?.pending.size && previous.pending.size <= 100) {
                const changed = await this.gateway.blocks([...previous.pending], { attributes: previous.attributes });
                if (generation !== this.generation || this.disposed)
                    return;
                // Only a complete, identical projected read can cancel the full pass.
                if (changed.length === previous.pending.size && new Set(changed.map(model_js_1.entityUuid)).size === changed.length && changed.every(row => previous.pending.has((0, model_js_1.entityUuid)(row)) && previous.rows.get((0, model_js_1.entityUuid)(row)) === JSON.stringify(row))) {
                    if (graph === await this.gateway.graphToken() && generation === this.generation && !this.disposed) {
                        previous.pending.clear();
                        return;
                    }
                }
            }
            const runtime = await this.getRuntime();
            const known = new Map([...runtime.tags].map(([key, e]) => [(0, model_js_1.entityId)(e), key]));
            if (!known.size) {
                if (graph === await this.gateway.graphToken() && generation === this.generation && !this.disposed) {
                    this.clear();
                    this.lastError = null;
                    this.projection = { rows: new Map(), ids: new Set(), refs: new Set(), pending: new Set(), attributes: [] };
                    this.onStatus('Install the schema to enable tag styles.');
                }
                return;
            }
            const edges = await this.gateway.parentEdges();
            const candidates = [...new Set([...known.keys(), ...edges.flat()])].filter(id => tagKeyClosure([id], known, edges).length);
            // Only what the styles decode: no titles or contents of the tagged blocks.
            const fields = styleProperties(this.schema, this.styles)
                .filter(p => runtime.properties.has(p.key))
                .map(p => [p, (0, model_js_1.entityIdent)(runtime.properties.get(p.key))]);
            const attributes = ['block/uuid', 'block/tags', ...fields.map(([, ident]) => ident)];
            const raw = await this.gateway.taggedNodes(candidates, { attributes });
            const choicesById = new Map();
            for (const [p] of fields)
                for (const c of p.choices ?? []) {
                    const entity = runtime.choices.get(c.uuid);
                    if (entity)
                        choicesById.set((0, model_js_1.entityId)(entity), c);
                }
            const refs = new Set();
            for (const node of raw)
                for (const [p, ident] of fields) {
                    const value = (0, model_js_1.attr)(node, ident);
                    for (const id of (0, api_js_1.propertyReferenceIds)(value, p))
                        if (!choicesById.has(id))
                            refs.add(id);
                }
            if (generation !== this.generation || this.disposed)
                return;
            const referenced = new Map((await this.gateway.pullMany([...refs])).map(n => [(0, model_js_1.entityId)(n), n]));
            const nodes = raw.filter(n => (0, model_js_1.entityUuid)(n)).map(n => ({
                uuid: (0, model_js_1.entityUuid)(n), tagKeys: tagKeyClosure((0, api_js_1.directTagIds)(n), known, edges),
                values: Object.fromEntries(fields.map(([p, ident]) => [p.key, (0, api_js_1.decodePropertyValue)((0, model_js_1.attr)(n, ident), p, choicesById, referenced)]))
            }));
            const css = compileCss(nodes, this.schema, this.styles, this.settings());
            if (graph === await this.gateway.graphToken() && generation === this.generation && !this.disposed) {
                if (!this.settings().enableStyles) {
                    this.clear();
                    return;
                }
                if (this.isBusy()) {
                    this.again = true;
                    return;
                }
                if (raw.some(row => this.duringRead.has((0, model_js_1.entityId)(row))) || [...refs].some(id => this.duringRead.has(id))) {
                    this.again = true;
                    return;
                }
                this.inject(css);
                this.cssGraph = graph;
                this.lastError = null;
                this.projection = { attributes, refs, pending: new Set(), ids: new Set(raw.map(model_js_1.entityId)),
                    rows: new Map(raw.map(row => [(0, model_js_1.entityUuid)(row), JSON.stringify(row)])) };
                this.onStatus(`Decorating ${nodes.length} Lecturer node(s).`);
            }
        }
        catch (error) {
            if (!this.disposed && generation === this.generation) {
                // A failed read is not a successful empty result. Keep the last working
                // CSS on this graph; reset()/dispose()/disable still clear immediately.
                this.projection = null;
                this.onStatus(`Style refresh failed${this.cssGraph ? '; keeping previous decorations' : ''}: ${error.message}`);
                if (this.lastError !== error.message)
                    console.error('[Lecturer styles]', error);
                this.lastError = error.message;
            }
        }
        finally {
            this.duringRead = null;
            this.running = false;
            if (this.again && !this.disposed) {
                this.again = false;
                this.schedule(true);
            }
        }
    }
    dispose() { this.disposed = true; this.generation++; clearTimeout(this.timer); this.clear(); }
}
exports.StyleController = StyleController;

}, {"./visibility.js":"src/visibility.js","./model.js":"src/model.js","./api.js":"src/api.js","./outline-host.js":"src/outline-host.js","./conditions.js":"src/conditions.js"}],
"src/visibility.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VisibilityMigration = exports.VISIBILITIES = exports.LEGACY_VISIBILITY = void 0;
exports.visibilitySnapshot = visibilitySnapshot;
exports.classifyVisibility = classifyVisibility;
exports.visibilityMask = visibilityMask;
exports.visibilityStyleValues = visibilityStyleValues;
/** Visibility storage/migration. Only explicitly reviewed changes retract legacy data. */
const model_js_1 = require("./model.js");
const api_js_1 = require("./api.js");
exports.LEGACY_VISIBILITY = ['presentation_visibility', 'document_visibility'];
exports.VISIBILITIES = ['show', 'presentation', 'document', 'hidden'];
const rawKey = raw => raw == null ? null : typeof raw === 'object' ? (Array.isArray(raw) ? raw.map(rawKey) : (0, model_js_1.entityId)(raw) ?? raw) : raw;
function visibilitySnapshot(node, schema, inv) {
    const raw = {}, values = {};
    for (const key of ['visibility', ...exports.LEGACY_VISIBILITY]) {
        const p = schema.properties.find(p => p.key === key), installed = inv.properties.get(key);
        raw[key] = installed ? (0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(installed)) ?? null : null;
        const choices = new Map((p?.choices ?? []).map(c => [(0, model_js_1.entityId)(inv.choices.get(c.uuid)), c]));
        values[key] = p ? (0, api_js_1.decodePropertyValue)(raw[key], p, choices) : undefined;
    }
    return { uuid: (0, model_js_1.entityUuid)(node), raw, values, signature: JSON.stringify(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, rawKey(v)]))) };
}
function classifyVisibility(values) {
    const { visibility: current, presentation_visibility: p, document_visibility: d } = values;
    if (current != null)
        return { status: 'existing', reason: 'A unified Visibility value already exists; legacy data is left untouched.' };
    const inherit = v => v == null || v === 'inherit';
    if (inherit(p) && inherit(d))
        return { status: 'inherited', target: null, reason: 'Both axes inherit; no local override is necessary.' };
    if (['show', 'hide'].includes(p) && ['show', 'hide'].includes(d))
        return { status: 'exact', target: p === 'show' ? d === 'show' ? 'show' : 'presentation' : d === 'show' ? 'document' : 'hidden' };
    return { status: 'review', reason: 'Mixed inherited/explicit or unrecognized legacy values cannot be converted losslessly.' };
}
/** Pure helper for the future exporter: ancestor exclusion gates the subtree. */
function visibilityMask(value, inherited = { presentation: true, document: true }) {
    if (value == null)
        return { ...inherited };
    if (!exports.VISIBILITIES.includes(value))
        throw new Error(`Unknown visibility: ${value}`);
    return { presentation: inherited.presentation && ['show', 'presentation'].includes(value), document: inherited.document && ['show', 'document'].includes(value) };
}
/** Backwards compatibility for saved style configs, NOT a write to graph data. */
function visibilityStyleValues(values) {
    const copy = { ...values };
    if (exports.VISIBILITIES.includes(copy.visibility)) {
        copy.presentation_visibility = ['show', 'presentation'].includes(copy.visibility) ? 'show' : 'hide';
        copy.document_visibility = ['show', 'document'].includes(copy.visibility) ? 'show' : 'hide';
    }
    else if (copy.visibility == null) {
        const mapping = classifyVisibility(copy);
        if (mapping.status === 'exact')
            copy.visibility = mapping.target;
    }
    return copy;
}
class VisibilityMigration {
    constructor(installer) { this.installer = installer; this.gateway = installer.gateway; this.schema = installer.schema; }
    async inspect() {
        return this.installer.exclusive(async () => {
            const session = await this.installer.session(), inv = await this.installer.inventory();
            if (!inv.properties.has('visibility'))
                throw new Error('Install the updated schema before previewing Visibility migration.');
            const nodes = await this.gateway.nodesWithProperties(exports.LEGACY_VISIBILITY.map(k => inv.properties.get(k)).filter(Boolean));
            const seen = new Set(), records = [];
            for (const node of nodes) {
                const snapshot = visibilitySnapshot(node, this.schema, inv);
                if (!snapshot.uuid || seen.has(snapshot.uuid))
                    continue;
                seen.add(snapshot.uuid);
                records.push({ ...snapshot, ...classifyVisibility(snapshot.values) });
            }
            await session.check();
            return { graph: session.token, createdAt: new Date().toISOString(), records, counts: records.reduce((r, x) => (r[x.status] = (r[x.status] || 0) + 1, r), {}) };
        });
    }
    async remember(session, snapshot, target) {
        const store = this.installer.store, state = store.get(session.token) ?? {};
        const record = { ...snapshot, target, recordedAt: new Date().toISOString() };
        await session.check();
        await store.set(session.token, { ...state, visibilityBackups: [...(state.visibilityBackups ?? []), record] });
    }
    async commit(session, inv, snapshot, target, { removeLegacy = true } = {}) {
        if (target !== null && !exports.VISIBILITIES.includes(target))
            throw new Error('Invalid Visibility choice.');
        await session.check();
        const before = await this.gateway.block(snapshot.uuid);
        if (!before || visibilitySnapshot(before, this.schema, inv).signature !== snapshot.signature)
            throw new Error(`Visibility changed since preview: ${snapshot.uuid}. Preview again; no write was attempted for this node.`);
        const property = inv.properties.get('visibility');
        if (!property)
            throw new Error('Unified Visibility is not installed.');
        const spec = this.schema.properties.find(p => p.key === 'visibility');
        const choice = target === null ? null : inv.choices.get(spec.choices.find(c => c.key === target).uuid);
        if (target !== null && !choice)
            throw new Error(`Visibility choice is not installed: ${target}`);
        // Save raw old values before writes. Graph backup is still required: local
        // plugin settings do not constitute a transactional or synchronized backup.
        await this.remember(session, snapshot, target);
        await session.write(() => this.gateway.setValue(snapshot.uuid, property, target === null ? null : (0, model_js_1.entityId)(choice), { entityId: true }));
        let check = visibilitySnapshot(await this.gateway.block(snapshot.uuid), this.schema, inv);
        const intended = target ?? undefined;
        if (check.values.visibility !== intended)
            throw new Error(`Visibility write did not persist for ${snapshot.uuid}; legacy values have NOT been removed.`);
        if (removeLegacy)
            for (const key of exports.LEGACY_VISIBILITY) {
                await session.check();
                check = visibilitySnapshot(await this.gateway.block(snapshot.uuid), this.schema, inv);
                if (check.values.visibility !== intended || JSON.stringify(rawKey(check.raw[key])) !== JSON.stringify(rawKey(snapshot.raw[key])))
                    throw new Error(`Concurrent Visibility change detected: ${snapshot.uuid}. Remaining legacy values were retained.`);
                if (check.raw[key] === null)
                    continue;
                await session.write(() => this.gateway.setValue(snapshot.uuid, inv.properties.get(key), null));
                if (visibilitySnapshot(await this.gateway.block(snapshot.uuid), this.schema, inv).raw[key] !== null)
                    throw new Error(`Could not clear legacy field ${key}: ${snapshot.uuid}. Backup is retained.`);
            }
        return { uuid: snapshot.uuid, target };
    }
    async apply(preview) {
        return this.installer.exclusive(async () => {
            const session = await this.installer.session();
            if (!preview || preview.graph !== session.token)
                throw new Error('Preview Visibility migration in this graph first.');
            const inv = await this.installer.inventory(), done = [];
            for (const record of preview.records) {
                // Do not trust a caller-modified target; recompute from the preview values.
                const mapping = classifyVisibility(record.values);
                if (!['exact', 'inherited'].includes(mapping.status))
                    continue;
                this.installer.progress(`Convert Visibility: ${record.uuid} -> ${mapping.target ?? 'Use parent setting'}`);
                done.push(await this.commit(session, inv, record, mapping.target));
            }
            await session.check();
            return done;
        });
    }
}
exports.VisibilityMigration = VisibilityMigration;

}, {"./model.js":"src/model.js","./api.js":"src/api.js"}],
"src/outline-host.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OUTLINE_HOST = void 0;
exports.isReferenceSurface = isReferenceSurface;
exports.outlineStyleSelectors = outlineStyleSelectors;
exports.placedBefore = placedBefore;
exports.headerPlaced = headerPlaced;
// Logseq reuses outline identity attributes for rows, previews, and property references.
exports.OUTLINE_HOST = '.ls-block[blockid],.ls-block[originalblockid]';
const referenceSurfaces = ['.ls-view-body', '.ls-table-row', '.ls-preview-popup', '.property-value-container'];
const referenceSelector = referenceSurfaces.join(',');
const referenceScope = referenceSurfaces.flatMap(selector => [selector, `${selector} *`]).join(',');
function isReferenceSurface(element) {
    return Boolean(element.closest(referenceSelector));
}
function outlineStyleSelectors(uuid) {
    return ['blockid', 'originalblockid'].map(attribute => `.ls-block[${attribute}="${uuid}"]:not(:where(${referenceScope}))`);
}
// The parts of a block element that Logseq renders itself, in document order.
const NATIVE_BLOCK_PARTS = ['block-main-container', 'ls-block-content-indent', 'block-children-container'];
const nativeBlockPart = node => NATIVE_BLOCK_PARTS.some(name => node.classList?.contains(name));
/**
 * Whether `node` sits before `anchor` with no native block part in between.
 * Another extension may place an element of its own at the same position.
 * Requiring the position directly before the anchor makes both extensions move
 * their elements in turn without end, which freezes the Logseq window.
 */
function placedBefore(node, anchor) {
    if (!node || !anchor || node.parentElement !== anchor.parentElement)
        return false;
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling) {
        if (next === anchor)
            return true;
        if (nativeBlockPart(next))
            return false;
    }
    return false;
}
/**
 * Whether an extension header sits above the native content of its block. A
 * block without a known native part keeps the earlier rule: the header is the
 * first child apart from the layout guide.
 */
function headerPlaced(host, root, guideClass) {
    if (!host.contains(root))
        return false;
    if (!host.children)
        return true;
    const children = [...host.children];
    const content = children.find(nativeBlockPart);
    if (content)
        return placedBefore(root, content);
    return children.find(node => !node.classList.contains(guideClass)) === root;
}

}, {}],
"src/tag-selector.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.familyTags = familyTags;
exports.familyState = familyState;
exports.switchTagFamily = switchTagFamily;
/** A selector is derived from actual tags; no redundant Block type property. */
const model_js_1 = require("./model.js");
function familyTags(schema, selector) {
    const found = new Set([selector.parentTag]);
    let changed = true;
    while (changed) {
        changed = false;
        for (const t of schema.tags)
            if (!found.has(t.key) && t.parents.some(p => found.has(p))) {
                found.add(t.key);
                changed = true;
            }
    }
    return schema.tags.filter(t => found.has(t.key) && (t.key === selector.parentTag ? selector.includeParent : !t.abstract));
}
function familyState(node, schema, selector, inv) {
    const ids = new Set((0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags'))), family = familyTags(schema, selector);
    const applied = family.filter(t => ids.has((0, model_js_1.entityId)(inv.tags.get(t.key))));
    const byKey = new Map(schema.tags.map(t => [t.key, t]));
    function extendsType(child, parent, seen = new Set()) { if (seen.has(child))
        return false; seen.add(child); return (byKey.get(child)?.parents ?? []).some(k => k === parent || extendsType(k, parent, seen)); }
    const specific = applied.filter(t => !applied.some(other => other.key !== t.key && extendsType(other.key, t.key)));
    return { family, applied, key: specific.length > 1 ? '__conflict' : specific[0]?.key ?? applied[0]?.key ?? '', conflict: specific.length > 1 };
}
async function switchTagFamily(gateway, session, nodeUuid, schema, selector, targetKey, inv) {
    await session.check();
    const node = await gateway.block(nodeUuid);
    if (!node)
        throw new Error('Selected node no longer exists.');
    const state = familyState(node, schema, selector, inv);
    if (!state.family.some(t => t.key === targetKey))
        throw new Error('Unknown type in this selector.');
    const target = inv.tags.get(targetKey);
    if (!target)
        throw new Error('Install this tag before selecting its type.');
    const stored = Object.fromEntries([...inv.properties.values()].map(p => [String((0, model_js_1.attr)(p, 'db/ident') ?? p.ident).replace(/^:/, ''), null]).map(([key]) => [key, (0, model_js_1.attr)(node, key)]).filter(([, v]) => v !== undefined));
    const ids = (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags')), knownIds = new Set(state.family.map(t => (0, model_js_1.entityId)(inv.tags.get(t.key))));
    const parent = (0, model_js_1.entityId)(inv.tags.get(selector.parentTag)), edges = await gateway.parentEdges();
    function descendant(id, seen = new Set()) { if (id === parent)
        return true; if (seen.has(id))
        return false; seen.add(id); return edges.filter(([c]) => c === id).some(([, p]) => descendant(p, seen)); }
    if (ids.some(id => !knownIds.has(id) && descendant(id)))
        throw new Error('An external subtype belongs to this family. Lecturer will not remove it automatically; resolve that tag before switching type.');
    // Add and read back before removing anything. A partial failure retains data
    // and appears as multiple tags on the next render, never an invisible type.
    if (!ids.includes((0, model_js_1.entityId)(target)))
        await session.write(() => gateway.addBlockTag(nodeUuid, target));
    if (!(0, model_js_1.referenceIds)((0, model_js_1.attr)(await gateway.block(nodeUuid), 'block/tags')).includes((0, model_js_1.entityId)(target)))
        throw new Error('New type tag was not stored; previous type retained.');
    for (const t of state.applied)
        if (t.key !== targetKey)
            await session.write(() => gateway.removeBlockTag(nodeUuid, inv.tags.get(t.key)));
    const after = await gateway.block(nodeUuid), finalIds = (0, model_js_1.referenceIds)((0, model_js_1.attr)(after, 'block/tags'));
    if (familyState(after, schema, selector, inv).key !== targetKey || state.applied.some(t => t.key !== targetKey && finalIds.includes((0, model_js_1.entityId)(inv.tags.get(t.key)))) || ids.some(id => !knownIds.has(id) && !finalIds.includes(id)))
        throw new Error('Type-switch verification failed. Inspect actual tags; stored property values were not deleted.');
    const valueKey = v => Array.isArray(v) ? JSON.stringify(v.map(x => JSON.stringify(x)).sort()) : JSON.stringify(v);
    for (const [key, value] of Object.entries(stored))
        if (valueKey((0, model_js_1.attr)(after, key)) !== valueKey(value))
            throw new Error(`Stored field changed during type switch: ${key}. Inspect the node; no automatic data deletion was requested.`);
    await session.check();
    return after;
}

}, {"./model.js":"src/model.js"}],
"src/native-type.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nativeTypeKey = nativeTypeKey;
exports.syncNativeType = syncNativeType;
exports.eventEdits = eventEdits;
/** Native property is an editable projection/command, not an export type. */
const model_js_1 = require("./model.js");
const tag_selector_js_1 = require("./tag-selector.js");
const authoring_defaults_js_1 = require("./authoring-defaults.js");
function nativeTypeKey(node, schema, selector, inv) {
    const p = inv.properties.get(selector.nativeProperty), spec = schema.properties.find(p => p.key === selector.nativeProperty);
    if (!p || !spec)
        throw new Error('Native Block type is not installed. Run Install / update.');
    const raw = (0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(p));
    if ((0, authoring_defaults_js_1.rawIsAbsent)(raw))
        return '';
    const id = (0, model_js_1.referenceIds)(raw)[0];
    const key = spec.choices.find(c => (0, model_js_1.entityId)(inv.choices.get(c.uuid)) === id)?.key;
    if (!key)
        throw new Error('Unknown Block type choice. No tags were changed.');
    return key;
}
async function syncNativeType(gateway, session, uuid, schema, selector, inv, { direction = 'tags' } = {}) {
    await session.check();
    let node = await gateway.block(uuid);
    if (!node)
        return;
    const property = inv.properties.get(selector.nativeProperty), spec = schema.properties.find(p => p.key === selector.nativeProperty);
    if (!property)
        throw new Error('Install native Block type first.');
    const initial = (0, tag_selector_js_1.familyState)(node, schema, selector, inv);
    if (direction === 'request') {
        const requested = nativeTypeKey(node, schema, selector, inv);
        if (requested)
            node = await (0, tag_selector_js_1.switchTagFamily)(gateway, session, uuid, schema, selector, requested, inv);
    }
    const state = (0, tag_selector_js_1.familyState)(node, schema, selector, inv);
    if (state.conflict)
        throw new Error('Multiple Block type tags: resolve the conflict in Lecturer. No type was selected automatically.');
    if (!state.key)
        return { status: 'not-a-managed-block' };
    const choice = (0, authoring_defaults_js_1.choiceEntity)(spec, state.key, inv), id = (0, model_js_1.entityId)(choice);
    if ((0, model_js_1.referenceIds)((0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(property)))[0] !== id) {
        await session.write(() => gateway.setValue(uuid, property, id, { entityId: true }));
        const after = await gateway.block(uuid);
        if ((0, model_js_1.referenceIds)((0, model_js_1.attr)(after, (0, model_js_1.entityIdent)(property)))[0] !== id || (0, tag_selector_js_1.familyState)(after, schema, selector, inv).key !== state.key)
            throw new Error('Native Block type synchronization was not persisted.');
    }
    return { status: 'synchronized', key: state.key };
}
/** Only explicit changed datoms trigger native controls. Unrecognized events do not guess. */
function eventEdits(event) {
    const out = new Map();
    for (const d of event?.txData ?? []) {
        const [id, a, v, , added] = Array.isArray(d) ? d : [d.e, d.a, d.v, d.tx, d.added];
        if (!Number.isInteger(id) || typeof a !== 'string')
            continue;
        const key = a.replace(/^:/, '');
        if (key !== 'block/tags' && !(key.startsWith('plugin.property.logseq-lecturer/') && (key.endsWith('/logseq_lecturer_block_type') || key.endsWith('/logseq-lecturer-block-type'))))
            continue;
        const item = out.get(id) ?? { id, tags: false, type: false, addedTags: [], removedTags: [] };
        if (key === 'block/tags') {
            item.tags = true;
            const tag = (0, model_js_1.entityId)(v);
            if (Number.isInteger(tag) && added === true)
                item.addedTags.push(tag);
            if (Number.isInteger(tag) && added === false)
                item.removedTags.push(tag);
        }
        else
            item.type = true;
        out.set(id, item);
    }
    return out;
}

}, {"./model.js":"src/model.js","./tag-selector.js":"src/tag-selector.js","./authoring-defaults.js":"src/authoring-defaults.js"}],
"src/authoring-defaults.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_CHOICE = void 0;
exports.choiceEntity = choiceEntity;
exports.rawIsAbsent = rawIsAbsent;
exports.initializeDefaults = initializeDefaults;
exports.configureNativeDefault = configureNativeDefault;
/** Initialize authoring defaults only on explicit requests or newly added tags. */
const model_js_1 = require("./model.js");
const api_js_1 = require("./api.js");
const default_settings_js_1 = require("./default-settings.js");
const structure_context_js_1 = require("./structure-context.js");
exports.DEFAULT_CHOICE = 'logseq.property/default-value';
function choiceEntity(spec, key, inv) {
    const definition = spec.choices?.find(c => c.key === key), entity = definition && inv.choices.get(definition.uuid);
    if (!entity || !Number.isInteger((0, model_js_1.entityId)(entity)))
        throw new Error(`Choice is not installed: ${spec.label} / ${key}. Run Install / update first.`);
    return entity;
}
function rawIsAbsent(value) { return value === undefined || value === null || (0, model_js_1.entityIdent)(value) === 'logseq.property/empty-placeholder' || Array.isArray(value) && value.every(rawIsAbsent); }
async function initializeDefaults(gateway, session, uuid, schema, inv, tagKeys, progress = () => { }, { overrides = {} } = {}) {
    const planned = (0, default_settings_js_1.resolvedDefaults)(schema, tagKeys, overrides);
    if (tagKeys.includes('slide') && !planned.has('slide_type')) {
        await session.check();
        const node = await gateway.block(uuid);
        if (node && (await (0, structure_context_js_1.firstSlideContext)(node, inv, gateway, { edges: await gateway.parentEdges(), authoredOnly: true })).firstSlide === true)
            planned.set('slide_type', { value: 'title', explicit: false });
    }
    for (const [key, entry] of planned)
        (0, default_settings_js_1.validateDefaultValue)(schema.properties.find(p => p.key === key), entry.value);
    const changes = [];
    for (const [key, entry] of planned) {
        const configured = entry.value;
        if (configured === null)
            continue;
        await session.check();
        const node = await gateway.block(uuid), property = inv.properties.get(key), spec = schema.properties.find(p => p.key === key);
        if (!node || !property)
            throw new Error(`Default initialization needs installed property ${key}.`);
        const raw = (0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(property));
        const ids = (0, api_js_1.propertyReferenceIds)(raw, spec);
        const referenced = ids.length ? await gateway.pullMany(ids) : [];
        const empty = rawIsAbsent(raw) || (referenced.length > 0 && referenced.length === ids.length && referenced.every(e => (0, model_js_1.entityIdent)(e) === 'logseq.property/empty-placeholder'));
        if (!empty)
            continue;
        // Preserve legacy labels/dates even if Date source has never been set.
        let value = configured;
        if (key === 'date_mode') {
            const legacy = inv.properties.get('date_label'), fixed = inv.properties.get('publication_date');
            if (legacy && !rawIsAbsent((0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(legacy))))
                value = 'custom';
            else if (fixed && !rawIsAbsent((0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(fixed))))
                value = 'fixed';
        }
        if (spec.choices) {
            let ids = (Array.isArray(value) ? value : [value]).map(k => (0, model_js_1.entityId)(choiceEntity(spec, k, inv)));
            // Explicit graph preferences are authoritative for a MISSING value. For
            // source defaults, preserve a custom native Structure default as before.
            if (spec.nativeDefaultChoice && !entry.explicit && !(key === 'date_mode' && value !== configured)) {
                const definition = await gateway.byUuid((0, model_js_1.entityUuid)(property)), native = (0, model_js_1.referenceIds)((0, model_js_1.attr)(definition, exports.DEFAULT_CHOICE));
                if (native.length === 1)
                    ids = native;
            }
            await session.write(() => gateway.setValue(uuid, property, spec.cardinality === 'many' ? ids : ids[0], { entityId: true }));
            const stored = (0, model_js_1.referenceIds)((0, model_js_1.attr)(await gateway.block(uuid), (0, model_js_1.entityIdent)(property))).sort((a, b) => a - b);
            if (JSON.stringify(stored) !== JSON.stringify([...ids].sort((a, b) => a - b)))
                throw new Error(`Default read-back failed: ${key}. No other values were replaced.`);
        }
        else if (spec.type === 'date') {
            await session.check();
            await gateway.setDateValue(uuid, property, value, session);
            await session.check();
        }
        else {
            await session.write(() => gateway.setValue(uuid, property, value, { entityId: false }));
            const after = await gateway.block(uuid), rawAfter = (0, model_js_1.attr)(after, (0, model_js_1.entityIdent)(property));
            const idsAfter = (0, api_js_1.propertyReferenceIds)(rawAfter, spec);
            const refs = idsAfter.length ? await gateway.pullMany(idsAfter) : [];
            const stored = (0, api_js_1.decodePropertyValue)(rawAfter, spec, new Map(), new Map(refs.map(e => [(0, model_js_1.entityId)(e), e])));
            if (stored !== value)
                throw new Error(`Default read-back failed: ${key}. No other values were replaced.`);
        }
        changes.push(key);
        progress(`Initialized missing ${spec.label} on ${uuid}.`);
    }
    return changes;
}
async function configureNativeDefault(gateway, spec, property, inv, previous) {
    const desired = (0, model_js_1.entityId)(choiceEntity(spec, spec.nativeDefaultChoice, inv));
    const before = await gateway.byUuid((0, model_js_1.entityUuid)(property));
    (0, model_js_1.assertOwned)(before, 'property');
    const current = (0, model_js_1.referenceIds)((0, model_js_1.attr)(before, exports.DEFAULT_CHOICE))[0];
    if (current === desired)
        return { status: 'unchanged', key: spec.nativeDefaultChoice };
    if (current != null) {
        const old = spec.choices?.find(c => c.key === previous), oldId = old ? (0, model_js_1.entityId)(inv.choices.get(old.uuid)) : null;
        if (oldId !== current)
            return { status: 'preserved', message: `Preserved custom native default for ${spec.label}.` };
    }
    await gateway.setDefinitionReference(before, exports.DEFAULT_CHOICE, desired);
    const after = await gateway.byUuid((0, model_js_1.entityUuid)(property));
    if ((0, model_js_1.entityId)(after) !== (0, model_js_1.entityId)(before) || (0, model_js_1.entityIdent)(after) !== (0, model_js_1.entityIdent)(before) || (0, model_js_1.referenceIds)((0, model_js_1.attr)(after, exports.DEFAULT_CHOICE))[0] !== desired)
        throw new Error(`Native default read-back failed: ${spec.label}`);
    return { status: 'set', key: spec.nativeDefaultChoice };
}

}, {"./model.js":"src/model.js","./api.js":"src/api.js","./default-settings.js":"src/default-settings.js","./structure-context.js":"src/structure-context.js"}],
"src/content-context.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectContent = detectContent;
exports.withContentContext = withContentContext;
const model_js_1 = require("./model.js");
/** Read-only authoring hints. Code examples never become graph metadata. */
function detectContent(text = '') {
    const kinds = new Set(), languages = new Set(), outside = [];
    let fence = null;
    for (const line of String(text).split(/\r?\n/)) {
        if (fence) {
            if (new RegExp(`^\\s{0,3}${fence.char}{${fence.length},}\\s*$`).test(line))
                fence = null;
            continue;
        }
        const open = line.match(/^\s{0,3}(`{3,}|~{3,})\s*([^\s`]*)/);
        if (open) {
            fence = { char: open[1][0], length: open[1].length };
            const language = open[2].toLowerCase();
            if (language === 'mermaid')
                kinds.add('diagram');
            else {
                kinds.add('code');
                if (language)
                    languages.add(language);
            }
            continue;
        }
        // Properties are not content and inline code is never media syntax.
        if (/^\s*[\w.-]+::/.test(line))
            continue;
        outside.push(line.replace(/(`+)([^`]|(?!\1)`)*?\1/g, '').replace(/\\[!$`]/g, ''));
    }
    const body = outside.join('\n');
    const image = /!\[(?:\\.|[^\]\\])*\]\(([^\n]+?)\)|!\[([^\]]*)\]\[([^\]]*)\]/g;
    for (const match of body.matchAll(image)) {
        const source = (match[1] ?? '').split(/[?#]/)[0].replace(/[)>"'\s]+$/, '');
        kinds.add(/\.(mp4|webm|ogg|mov|m4v)$/i.test(source) ? 'video' : 'image');
    }
    if (/<video\b/i.test(body))
        kinds.add('video');
    if (/<img\b/i.test(body))
        kinds.add('image');
    if (/\{\{\s*renderer\s+:?drawio\b/i.test(body) || /^\s*\{\{\s*renderer\s*:(bermaid|mermaid(?:_[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})?)\s*(?:,[^{}]*)?\}\}\s*$/i.test(body))
        kinds.add('diagram');
    if (/\$[^$\n]+\$|\$\$[\s\S]*?\$\$|\\\(|\\\[/.test(body))
        kinds.add('math');
    if (/^\s*\|?.+\|.+\n\s*\|?\s*:?-{3,}:?\s*\|/m.test(body))
        kinds.add('table');
    return { kinds: [...kinds], languages: [...languages] };
}
function withContentContext(values, node, types = [], references = new Map()) {
    const text = node?.['block/title'] ?? node?.[':block/title'] ?? node?.title ?? node?.content ?? '';
    const display = String((0, model_js_1.attr)(node, 'logseq.property.node/display-type') ?? '').replace(/^:/, '');
    const language = (0, model_js_1.attr)(node, 'logseq.property.code/lang');
    const lang = typeof language === 'string' ? language.toLowerCase() : '';
    const content = display === 'code'
        ? lang === 'mermaid' ? { kinds: ['diagram'], languages: [] } : { kinds: ['code'], languages: lang ? [lang] : [] }
        : display === 'math' ? { kinds: ['math'], languages: [] } : detectContent(text);
    for (const entity of [node, ...references.values()]) {
        const extension = String((0, model_js_1.attr)(entity, 'logseq.property.asset/type') ?? '').toLowerCase().replace(/^:/, '');
        const kind = ['mp4', 'webm', 'mov', 'ogg', 'm4v'].includes(extension) ? 'video' : ['svg', 'drawio'].includes(extension) ? 'diagram' : ['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(extension) ? 'image' : null;
        if (kind && !content.kinds.includes(kind))
            content.kinds.push(kind);
    }
    return { ...values, $content: content.kinds, $languages: content.languages, $types: types,
        $hasChildren: Boolean((node?.children ?? node?.['block/children'] ?? []).length),
        $kind: values.block_type === 'table' ? 'table' : 'content' };
}

}, {"./model.js":"src/model.js"}],
"src/artifact-list-control.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.artifactListControl = artifactListControl;
exports.showAppIdSuggestions = showAppIdSuggestions;
const artifact_list_js_1 = require("./artifact-list.js");
const authoring_contract_js_1 = require("./authoring-contract.js");
const artifactListStyle = `
.ll-artifact-list{display:grid;gap:5px;min-width:0}
.ll-artifact-list ul{margin:0;padding:0;list-style:none;display:grid;gap:4px}
.ll-artifact-list label{margin:0}
.ll-artifact-list li,.ll-artifact-list-add{display:flex;align-items:center;gap:6px}
.ll-artifact-list li{justify-content:space-between}
.ll-artifact-list code{overflow-wrap:anywhere;min-width:0}
.ll-artifact-list-add input{flex:1;min-width:0}
.ll-artifact-list button{flex:none}
.ll-artifact-list > button{justify-self:start}
.ll-artifact-list [hidden]{display:none}
`;
function artifactListControl(doc, spec, value, onChange) {
    if (!doc.head.querySelector('[data-ll-artifact-list-style]')) {
        const style = doc.createElement('style');
        style.dataset.llArtifactListStyle = 'true';
        style.textContent = artifactListStyle;
        doc.head.append(style);
    }
    const root = doc.createElement('div');
    root.className = 'll-artifact-list';
    const state = doc.createElement('small');
    state.setAttribute('aria-live', 'polite');
    const list = doc.createElement('ul');
    list.setAttribute('aria-label', spec.label);
    const addRow = doc.createElement('div');
    addRow.className = 'll-artifact-list-add';
    const entry = doc.createElement('input');
    entry.type = 'text';
    entry.placeholder = 'Artifact ID';
    entry.setAttribute('aria-label', spec.label + ' artifact ID');
    entry.spellcheck = false;
    const button = label => {
        const node = doc.createElement('button');
        node.type = 'button';
        node.textContent = label;
        return node;
    };
    const add = button('Add ID');
    const mode = button('');
    const error = doc.createElement('small');
    error.setAttribute('role', 'alert');
    error.hidden = true;
    addRow.append(entry, add);
    root.append(state, list, addRow, mode, error);
    let current;
    function render(raw) {
        current = (0, artifact_list_js_1.readArtifactList)(spec, raw);
        const { kind, ids } = current;
        state.textContent = kind === 'inherit' ? 'Inherit' : kind === 'invalid'
            ? 'Stored list is invalid. Choose Inherit to replace it.' : ids.length ? '' : 'Using an empty list';
        list.hidden = !ids.length;
        addRow.hidden = kind === 'invalid';
        mode.textContent = kind === 'inherit' ? 'Use an empty list' : 'Inherit';
        list.replaceChildren(...ids.map((id, index) => {
            const row = doc.createElement('li');
            const label = doc.createElement('code');
            label.textContent = id;
            const remove = button('Remove');
            remove.setAttribute('aria-label', 'Remove ' + id);
            remove.addEventListener('click', () => {
                change(JSON.stringify(ids.filter((_, i) => i !== index)));
                (list.children[index]?.lastElementChild ?? entry).focus();
            });
            row.append(label, remove);
            return row;
        }));
    }
    function change(raw) {
        error.hidden = true;
        entry.removeAttribute('aria-invalid');
        render(raw);
        onChange(raw);
    }
    function insert() {
        if (current.kind === 'invalid')
            return;
        const id = entry.value.trim();
        if (!id)
            return;
        if (current.ids.includes(id)) {
            error.textContent = 'This ID is already in the list.';
        }
        else {
            const raw = JSON.stringify([...current.ids, id]);
            try {
                (0, authoring_contract_js_1.validateAuthoringValue)(spec, raw);
                entry.value = '';
                change(raw);
                entry.focus();
                return;
            }
            catch {
                error.textContent = 'Use the exact ID with lowercase letters, digits, dots, underscores or hyphens.';
            }
        }
        error.hidden = false;
        entry.setAttribute('aria-invalid', 'true');
        entry.focus();
    }
    add.addEventListener('click', insert);
    entry.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || event.isComposing)
            return;
        event.preventDefault();
        event.stopPropagation();
        insert();
    });
    mode.addEventListener('click', () => change(current.kind === 'inherit' ? '[]' : ''));
    render(value);
    return { root, entry, render };
}
let suggestionSerial = 0;
function showAppIdSuggestions(input, ids) {
    let list = input.parentElement.querySelector('datalist');
    if (!list && ids.length) {
        list = input.ownerDocument.createElement('datalist');
        list.id = 'll-app-id-suggestions-' + ++suggestionSerial;
        input.parentElement.append(list);
    }
    if (!list)
        return;
    list.replaceChildren(...ids.map(id => {
        const option = input.ownerDocument.createElement('option');
        option.value = id;
        return option;
    }));
    if (ids.length)
        input.setAttribute('list', list.id);
    else
        input.removeAttribute('list');
}

}, {"./artifact-list.js":"src/artifact-list.js","./authoring-contract.js":"src/authoring-contract.js"}],
"src/app-component-display.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appComponentName = appComponentName;
exports.appComponentTitle = appComponentTitle;
exports.documentFallbackHint = documentFallbackHint;
const property_glyph_js_1 = require("./property-glyph.js");
function appComponentName(componentId) {
    if (typeof componentId !== 'string')
        return '';
    const name = componentId.trim()
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .split(/[._\s-]+/).filter(Boolean);
    return name.map((word, index) => index === 0
        ? word[0].toUpperCase() + word.slice(1)
        : /^[A-Z0-9]+$/.test(word) ? word : word.toLowerCase()).join(' ');
}
const titleStyle = `
.ll-app-component-heading{display:inline-flex;align-items:flex-start;gap:6px;min-width:0;max-width:100%;color:var(--ll-c-text,var(--ll-panel-text,CanvasText))}
.ll-app-component-heading>.ll-property-glyph{flex:none;width:16px;height:16px;margin-top:1px}
.ll-app-component-heading-text{display:grid;min-width:0;overflow-wrap:anywhere}
.ll-app-component-name{font-size:.875rem;font-weight:650;line-height:1.3}
.ll-app-component-kind{font-size:.6875rem;line-height:1.4;color:var(--ll-c-muted,var(--ll-panel-muted,CanvasText))}
`;
function appComponentTitle(doc, componentId) {
    if (!doc.head.querySelector('[data-ll-app-component-title-style]')) {
        const style = doc.createElement('style');
        style.dataset.llAppComponentTitleStyle = 'true';
        style.textContent = titleStyle;
        doc.head.append(style);
    }
    const name = appComponentName(componentId);
    const root = doc.createElement('span');
    root.className = 'll-app-component-heading';
    if (name)
        root.title = componentId;
    const text = doc.createElement('span');
    text.className = 'll-app-component-heading-text';
    const title = doc.createElement('strong');
    title.className = 'll-app-component-name';
    title.textContent = name || 'App Component';
    text.append(title);
    if (name) {
        const kind = doc.createElement('span');
        kind.className = 'll-app-component-kind';
        kind.textContent = 'App Component';
        text.append(kind);
    }
    root.append((0, property_glyph_js_1.glyph)(doc, 'plug'), text);
    return root;
}
function documentFallbackHint(doc) {
    const hint = doc.createElement('p');
    hint.className = 'll-document-fallback';
    const label = doc.createElement('strong');
    label.textContent = 'Document fallback';
    hint.append(label, doc.createTextNode(' Add static content as child blocks. Use Document only for PDF-only content, or Always to also make it available as a Reveal fallback.'));
    return hint;
}

}, {"./property-glyph.js":"src/property-glyph.js"}],
"src/auto-editor.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initialOutlineMode = initialOutlineMode;
exports.mayAutoCollapse = mayAutoCollapse;
exports.holdsAutoCollapse = holdsAutoCollapse;
/** View-only decisions. No database mutation and no implicit save-on-blur. */
function initialOutlineMode(setting) { return setting === 'edit' ? 'edit' : 'minimal'; }
function mayAutoCollapse(state, { automatic = true, inside = false, auxiliary = false } = {}) {
    return automatic && state.mode === 'edit' && !inside && !auxiliary &&
        !state.dirty && !state.saving && !state.error && !state.model?.conflict && !state.pinned;
}
function holdsAutoCollapse(state) { return state.mode === 'edit' && (state.dirty || state.saving || state.error || Boolean(state.model?.conflict) || state.pinned); }

}, {}],
"src/layout-guides.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LayoutGuides = void 0;
exports.layoutCellLabels = layoutCellLabels;
/** Read-only DOM guides; the outline retains its normal reading order. */
const outline_host_js_1 = require("./outline-host.js");
const modes = { columns: 'Column', rows: 'Row', 'split-x': 'Column', 'split-y': 'Row', stack: 'Layer', 'centered-stack': 'Layer' };
function layoutCellLabels(values, index, total) {
    const labels = [], shared = values.layout_common;
    for (const [scope, mode] of [['Presentation', values.slide_layout ?? shared], ['Document', values.document_layout ?? shared]])
        if (modes[mode])
            labels.push(`${scope} · ${modes[mode]} ${index + 1} of ${total}`);
    return labels;
}
class LayoutGuides {
    constructor(doc) { this.doc = doc; this.badges = new Map(); }
    refresh(states, { enabled = true, showLabels = true } = {}) {
        if (!enabled) {
            this.clear();
            return;
        }
        const desired = new Map(), list = [...states], byHost = new Map(list.map(s => [s.host, s]));
        for (const state of list) {
            if (!state.host.isConnected)
                continue;
            // Most nodes cannot contribute a layout badge. Avoid walking every
            // nested subtree once for each of its ancestors.
            if (!layoutCellLabels(state.model.values, 0, 1).length)
                continue;
            const children = [...state.host.querySelectorAll(outline_host_js_1.OUTLINE_HOST)].filter(child => child.parentElement?.closest(outline_host_js_1.OUTLINE_HOST) === state.host && !(0, outline_host_js_1.isReferenceSurface)(child) && !child.closest('[contenteditable=true]'));
            for (const scope of ['Presentation', 'Document']) {
                const eligible = children.filter(child => { const m = byHost.get(child)?.model, v = m?.values.visibility; return !child.hidden && !m?.types.includes('output-note') && v !== 'hidden' && v !== (scope === 'Presentation' ? 'document' : 'presentation'); });
                for (const [i, child] of eligible.entries()) {
                    const labels = layoutCellLabels(state.model.values, i, eligible.length).filter(label => label.startsWith(scope));
                    if (labels.length)
                        desired.set(child, [desired.get(child), ...labels].filter(Boolean).join(' · '));
                }
            }
        }
        for (const [host, badge] of this.badges)
            if (!desired.has(host)) {
                badge.remove();
                host.classList.remove('ll-layout-cell');
                this.badges.delete(host);
            }
        for (const [host, label] of desired) {
            if (!host.classList.contains('ll-layout-cell'))
                host.classList.add('ll-layout-cell');
            let badge = this.badges.get(host);
            if (!badge || !host.contains(badge)) {
                badge = this.doc.createElement('span');
                badge.className = 'll-layout-guide';
                badge.contentEditable = 'false';
                host.prepend(badge);
                this.badges.set(host, badge);
            }
            if (badge.textContent !== label)
                badge.textContent = label;
            if (badge.hidden === showLabels)
                badge.hidden = !showLabels;
        }
    }
    clear() { for (const [host, badge] of this.badges) {
        badge.remove();
        host.classList.remove('ll-layout-cell');
    } this.badges.clear(); }
}
exports.LayoutGuides = LayoutGuides;

}, {"./outline-host.js":"src/outline-host.js"}],
"src/authoring-presets.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.availablePresets = availablePresets;
exports.preparePreset = preparePreset;
const authoring_contract_js_1 = require("./authoring-contract.js");
function availablePresets(schema, model) {
    const type = model.values.block_type ?? (model.types.includes('slide') ? 'slide' : '');
    return (schema.presets ?? []).filter(p => p.types.includes(type) && Object.keys(p.values).every(key => model.keys.includes(key)));
}
function preparePreset(schema, model, key) {
    const preset = availablePresets(schema, model).find(p => p.key === key);
    if (!preset)
        throw new Error('This preset is not available for the current type.');
    return Object.entries(preset.values).map(([key, input]) => {
        const spec = schema.properties.find(p => p.key === key);
        if (!spec || spec.choices && !spec.choices.some(c => c.key === input))
            throw new Error(`Invalid preset setting: ${key}`);
        (0, authoring_contract_js_1.validateAuthoringValue)(spec, input);
        return { key, input, previous: model.values[key], label: spec.label,
            display: spec.choices?.find(c => c.key === input)?.label ?? String(input) };
    });
}

}, {"./authoring-contract.js":"src/authoring-contract.js"}],
"src/authoring-controller.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthoringController = void 0;
/** Defaults follow observed tag additions, never arbitrary edits or rendering.
 * DB graphs may publish changed blocks without transaction datoms. Establish a
 * read-only baseline once per graph, then reread only the changed identities.
 */
const model_js_1 = require("./model.js");
const native_type_js_1 = require("./native-type.js");
const authoring_defaults_js_1 = require("./authoring-defaults.js");
const style_engine_js_1 = require("./style-engine.js");
const tag_selector_js_1 = require("./tag-selector.js");
const refresh_scope_js_1 = require("./refresh-scope.js");
const authoring_changes_js_1 = require("./authoring-changes.js");
class AuthoringController {
    constructor({ gateway, installer, schema, getRuntime, enabled = () => true, onMessage = () => { }, onComplete = () => { }, getDefaultSettings = () => ({}), onTagged = () => { }, beginBaseline = () => null }) {
        Object.assign(this, { gateway, installer, schema, getRuntime, enabled, onMessage, onComplete, getDefaultSettings, onTagged, beginBaseline });
        this.pending = new Map();
        this.running = false;
        this.timer = null;
        this.disposed = false;
        this.generation = 0;
        this.activeIds = new Set();
        this.assignedTags = new Map();
        this.snapshots = new Map();
        this.baselineGraph = null;
        this.priming = null;
        this.snapshotNotice = false;
        this.refreshAfterBusy = false;
    }
    async prime() {
        if (this.disposed || !this.enabled() || this.installer.busy)
            return false;
        if (this.priming)
            return this.priming;
        const generation = this.generation;
        const work = (async () => {
            const graph = await this.gateway.graphToken();
            if (this.baselineGraph === graph)
                return true;
            const inv = await this.getRuntime(), known = new Map([...inv.tags].map(([key, e]) => [(0, model_js_1.entityId)(e), key]));
            const edges = known.size ? await this.gateway.parentEdges() : [];
            const candidates = [...new Set([...known.keys(), ...edges.flat()])].filter(id => (0, style_engine_js_1.tagKeyClosure)([id], known, edges).length);
            const definitions = new Set([...inv.tags.values(), ...inv.properties.values(), ...inv.choices.values()].map(model_js_1.entityId));
            const publish = this.beginBaseline();
            const nodes = candidates.length ? await this.gateway.taggedNodes(candidates) : [], baseline = new Map();
            for (const node of nodes) {
                const snap = (0, authoring_changes_js_1.authoringSnapshot)(node, inv);
                if (snap && !(0, model_js_1.entityIdent)(node) && !definitions.has(snap.id))
                    baseline.set(snap.id, snap);
            }
            if (this.disposed || !this.enabled() || generation !== this.generation || graph !== await this.gateway.graphToken())
                return false;
            this.snapshots = baseline;
            this.baselineGraph = graph;
            this.typeIdent = (0, model_js_1.entityIdent)(inv.properties.get('block_type'));
            publish?.(graph, candidates, nodes);
            this.onMessage(`Start-value tracking ready: ${baseline.size} existing Lecturer node(s) recorded read-only. New tag changes are tracked; existing empty fields are not backfilled.`);
            return true;
        })();
        this.priming = work;
        try {
            return await work;
        }
        finally {
            if (this.priming === work)
                this.priming = null;
        }
    }
    // The explicit action already owns Start values for this verified addition.
    // Keep the notification queued so other edits on this node are still observed.
    acknowledgeTag(node, tag, graph) {
        if (this.disposed || !this.enabled())
            return;
        this.assignedTags.set((0, model_js_1.entityId)(node), { uuid: (0, model_js_1.entityUuid)(node), tag: (0, model_js_1.entityId)(tag), graph });
    }
    enqueue(id, next) {
        if (this.activeIds.has(id))
            return; // exclude our own writes, not all DB writes
        const old = this.pending.get(id);
        this.pending.set(id, old ? { id, tags: old.tags || next.tags, type: old.type || next.type, snapshot: old.snapshot || next.snapshot,
            addedTags: [...new Set([...(old.addedTags ?? []), ...(next.addedTags ?? [])])] } : next);
    }
    notify(event, scope) {
        if (this.disposed || !this.enabled())
            return;
        // A complete untagged post-image cannot add a tag or request a type.
        // Previously tracked tags/types and in-flight work still need read-back.
        if (scope && (this.baselineGraph || (this.priming && scope.plain)) && !this.installer.busy) {
            const blocks = scope.rows.filter(row => {
                const before = this.snapshots.get(row.id);
                if (this.activeIds.has(row.id) || this.pending.has(row.id))
                    return true;
                if (scope.nativeView && before?.uuid === row.uuid && !before.type.length &&
                    before.tags.length === 1 && before.tags[0] === row.tags?.[0]?.id)
                    return false;
                if (scope.tagged?.has(row.uuid))
                    return !(0, refresh_scope_js_1.unchangedTags)(row, before, scope.rows.length > scope.tagged.size ? this.typeIdent : null);
                return before && (before.uuid !== row.uuid || before.tags.length || before.type.length);
            });
            if (!blocks.length)
                return;
            event = { ...event, blocks };
        }
        // Queuing while another Lecturer operation is busy is safe: no writes are
        // made until exclusive processing. Dropping these events loses page tags.
        // main.js cannot schedule its normal refresh during exclusive operations.
        if (this.installer.busy)
            this.refreshAfterBusy = true;
        for (const [id, next] of (0, native_type_js_1.eventEdits)(event)) {
            if (next.removedTags.includes(this.assignedTags.get(id)?.tag))
                this.assignedTags.delete(id);
            this.enqueue(id, next);
        }
        const ids = (0, authoring_changes_js_1.changedSnapshotIds)(event);
        if (ids.length && !this.snapshotNotice) {
            this.snapshotNotice = true;
            this.onMessage('DB changed-node events detected without transaction datoms; using stored tag snapshots for start values and type controls.');
        }
        for (const id of ids)
            this.enqueue(id, { id, tags: false, type: false, addedTags: [], snapshot: true });
        const deleted = new Set(event?.deletedBlockUuids ?? event?.['deleted-block-uuids'] ?? []);
        if (deleted.size) {
            for (const [id, s] of this.snapshots)
                if (deleted.has(s.uuid)) {
                    this.snapshots.delete(id);
                    this.pending.delete(id);
                }
            for (const [id, s] of this.assignedTags)
                if (deleted.has(s.uuid))
                    this.assignedTags.delete(id);
        }
        this.schedule();
    }
    schedule() { if (!this.pending.size || this.timer || this.disposed)
        return; this.timer = setTimeout(() => { this.timer = null; void this.flush(); }, 180); }
    invalidate() { this.refreshAfterBusy = false; this.generation++; this.pending.clear(); this.assignedTags.clear(); this.snapshots.clear(); this.typeIdent = null; this.baselineGraph = null; this.priming = null; clearTimeout(this.timer); this.timer = null; }
    async flush() {
        if (!this.enabled()) {
            this.pending.clear();
            return;
        }
        if (this.disposed || this.running || !this.pending.size)
            return;
        if (this.installer.busy) {
            this.schedule();
            return;
        }
        this.running = true;
        const generation = this.generation;
        try {
            const inv = await this.getRuntime();
            if (!inv.properties.has('block_type') || !inv.properties.has('date_mode')) {
                this.pending.clear();
                return;
            }
            const known = new Map([...inv.tags].map(([k, e]) => [(0, model_js_1.entityId)(e), k]));
            let edges, refresh = false;
            const selector = this.schema.selectors.find(s => s.nativeProperty === 'block_type');
            const definitions = new Set([...inv.tags.values(), ...inv.properties.values(), ...inv.choices.values()].map(model_js_1.entityId));
            // A delayed initial read must not reinterpret existing tagged pages as new.
            // Datom-backed events do not need the baseline; they already prove the edit.
            if ([...this.pending.values()].some(e => e.snapshot) && !this.baselineGraph) {
                await this.prime();
                if (!this.baselineGraph)
                    throw new Error('Cannot establish a read-only baseline. Use Apply missing start values for the selected node.');
            }
            while (this.pending.size && !this.disposed && generation === this.generation) {
                if (this.installer.busy)
                    break;
                const [id, queued] = this.pending.entries().next().value;
                this.pending.delete(id);
                this.activeIds.add(id);
                try {
                    await this.installer.exclusive(async () => {
                        const session = await this.installer.session(), node = await this.gateway.pull(id);
                        if (!node) {
                            this.snapshots.delete(id);
                            this.assignedTags.delete(id);
                            return;
                        }
                        if ((0, model_js_1.entityIdent)(node) || definitions.has(id))
                            return;
                        if (generation !== this.generation)
                            return;
                        const uuid = (0, model_js_1.entityUuid)(node);
                        if (!uuid)
                            return;
                        let edit = queued;
                        if (queued.snapshot) {
                            if (this.baselineGraph !== session.token)
                                throw new Error('Graph changed before processing snapshot event. No defaults applied.');
                            const delta = (0, authoring_changes_js_1.snapshotEdit)(this.snapshots.get(id), (0, authoring_changes_js_1.authoringSnapshot)(node, inv));
                            edit = { id, tags: queued.tags || delta.tags, type: queued.type || delta.type,
                                addedTags: [...new Set([...queued.addedTags, ...delta.addedTags])] };
                        }
                        const snapshot = (0, authoring_changes_js_1.authoringSnapshot)(node, inv);
                        if (snapshot)
                            this.snapshots.set(id, snapshot);
                        const assigned = this.assignedTags.get(id);
                        if (assigned) {
                            if (assigned.graph !== session.token || assigned.uuid !== uuid || !snapshot?.tags.includes(assigned.tag)) {
                                this.assignedTags.delete(id);
                            }
                            else {
                                // Snapshot and datom notifications can arrive in separate batches.
                                edit.addedTags = edit.addedTags.filter(tag => tag !== assigned.tag);
                            }
                        }
                        // The incoming DB event already scheduled an outline and style refresh.
                        // No tag/type work means no writes to read back and no second refresh.
                        if (!edit.tags && !edit.type && !edit.addedTags.length)
                            return;
                        refresh = true;
                        edges ?? (edges = await this.gateway.parentEdges());
                        if (generation !== this.generation)
                            return;
                        const present = (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags'));
                        const added = (0, style_engine_js_1.tagKeyClosure)(edit.addedTags.filter(id => present.includes(id)), known, edges);
                        if (added.length) {
                            this.onTagged({ uuid, graph: session.token, tagKeys: added });
                            const changed = await (0, authoring_defaults_js_1.initializeDefaults)(this.gateway, session, uuid, this.schema, inv, added, this.onMessage, { overrides: await this.getDefaultSettings(session.token) });
                            this.onMessage(`Start values checked for ${uuid}: ${changed.length} missing field(s) initialized; existing values preserved.`);
                        }
                        if (edit.type && edit.tags) {
                            const current = await this.gateway.block(uuid), state = (0, tag_selector_js_1.familyState)(current, this.schema, selector, inv), requested = (0, native_type_js_1.nativeTypeKey)(current, this.schema, selector, inv);
                            if (requested && state.key && requested !== state.key)
                                throw new Error('Tags and Block type changed together and disagree. Resolve in Lecturer; no type was chosen automatically.');
                        }
                        if (edit.type)
                            await (0, native_type_js_1.syncNativeType)(this.gateway, session, uuid, this.schema, selector, inv, { direction: 'request' });
                        else if (edit.tags && (0, style_engine_js_1.tagKeyClosure)((0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags')), known, edges).includes('block'))
                            await (0, native_type_js_1.syncNativeType)(this.gateway, session, uuid, this.schema, selector, inv);
                        // Reflect our own writes so the next title/value edit is not mistaken
                        // for another native type request or another newly added tag.
                        await session.check();
                        const after = await this.gateway.block(uuid), fresh = after && (0, authoring_changes_js_1.authoringSnapshot)(after, inv);
                        if (fresh && generation === this.generation)
                            this.snapshots.set(id, fresh);
                    });
                }
                catch (error) {
                    this.onMessage(`Native authoring control stopped for entity ${id}: ${error.message}`);
                }
                finally {
                    this.activeIds.delete(id);
                }
            }
            if (generation === this.generation && (refresh || this.refreshAfterBusy)) {
                this.refreshAfterBusy = false;
                this.onComplete();
            }
        }
        catch (error) {
            if (generation === this.generation) {
                this.pending.clear();
                this.onMessage(`Native authoring controls paused: ${error.message}`);
            }
        }
        finally {
            this.running = false;
            this.schedule();
        }
    }
    dispose() { this.disposed = true; this.invalidate(); }
}
exports.AuthoringController = AuthoringController;

}, {"./model.js":"src/model.js","./native-type.js":"src/native-type.js","./authoring-defaults.js":"src/authoring-defaults.js","./style-engine.js":"src/style-engine.js","./tag-selector.js":"src/tag-selector.js","./refresh-scope.js":"src/refresh-scope.js","./authoring-changes.js":"src/authoring-changes.js"}],
"src/authoring-changes.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authoringSnapshot = authoringSnapshot;
exports.snapshotEdit = snapshotEdit;
exports.changedSnapshotIds = changedSnapshotIds;
/** Read-only snapshots for DB builds that send blocks with an empty txData.
 * Only tags and the native type request are compared. An edit to a title or a
 * cleared property is NOT evidence that start values should be applied again.
 */
const model_js_1 = require("./model.js");
function authoringSnapshot(node, inv) {
    const id = (0, model_js_1.entityId)(node), uuid = (0, model_js_1.entityUuid)(node);
    if (!Number.isInteger(id) || !uuid)
        return null;
    const property = inv.properties.get('block_type');
    return { id, uuid, tags: [...new Set((0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/tags')))].sort((a, b) => a - b),
        type: property ? [...new Set((0, model_js_1.referenceIds)((0, model_js_1.attr)(node, (0, model_js_1.entityIdent)(property))))].sort((a, b) => a - b) : [] };
}
function snapshotEdit(before, after) {
    if (!after)
        return null;
    // A recycled numeric ID is a different node, not a continuation of the old one.
    if (before?.uuid !== after.uuid)
        before = null;
    const oldTags = before?.tags ?? [], oldType = before?.type ?? [];
    const tags = JSON.stringify(oldTags) !== JSON.stringify(after.tags);
    const type = JSON.stringify(oldType) !== JSON.stringify(after.type);
    return { id: after.id, tags, type, addedTags: after.tags.filter(id => !oldTags.includes(id)) };
}
function changedSnapshotIds(event) {
    if (Array.isArray(event?.txData) && event.txData.length)
        return [];
    return [...new Set((Array.isArray(event?.blocks) ? event.blocks : []).map(model_js_1.entityId).filter(Number.isInteger))];
}

}, {"./model.js":"src/model.js"}],
"src/report.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OperationReport = exports.ROUTINE_MESSAGE = void 0;
exports.summaryLine = summaryLine;
exports.availableReportStorage = availableReportStorage;
exports.coalesce = coalesce;
/** Append-only operation history. No graph API calls and no implicit clear on errors.
 * Routine start-up messages are shown for the current session but never persisted. */
exports.ROUTINE_MESSAGE = /^(Ready\. Lecturer |Start-value tracking ready:)/;
class OperationReport {
    constructor({ render = () => { }, storage = null, key = 'logseq-lecturer-operation-history-v1', maxChars = 524288, clock = () => new Date().toISOString() } = {}) {
        Object.assign(this, { render, storage, key, maxChars, clock });
        this.text = '';
        this.persisted = '';
        this.storageAvailable = Boolean(storage);
        try {
            this.persisted = this.text = storage?.getItem(key) || '';
        }
        catch {
            this.storageAvailable = false;
        }
        this.render(this.text);
    }
    append(message) { return this.add(message, true); }
    /** Show a start-up or housekeeping message without adding it to the persisted history. */
    routine(message) { return this.add(message, false); }
    add(message, persist) {
        const entry = `[${this.clock()}] ${String(message)}`;
        const grow = text => {
            const next = text ? `${text}\n${entry}` : entry;
            return next.length > this.maxChars ? '[Older history truncated at the local storage limit]\n' + next.slice(-this.maxChars) : next;
        };
        this.text = grow(this.text);
        if (persist)
            this.persisted = grow(this.persisted);
        this.commit(persist);
        return entry;
    }
    begin(label) { this.append(`----- ${label} -----`); }
    error(message) { this.append(`ERROR\n${String(message)}`); }
    clear() { this.text = ''; this.persisted = ''; this.commit(true); }
    snapshot() { return this.text; }
    commit(persist = true) {
        this.render(this.text);
        if (persist && this.storageAvailable)
            try {
                this.storage.setItem(this.key, this.persisted);
            }
            catch {
                this.storageAvailable = false;
            }
    }
}
exports.OperationReport = OperationReport;
/** The latest meaningful entry for the collapsed report: no timestamp, section marker or routine message. */
function summaryLine(text) {
    const lines = String(text).split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
        const line = lines[i].trim().replace(/^\[[^\]]+\]\s*/, '');
        if (!line || /^-+ .* -+$/.test(line) || exports.ROUTINE_MESSAGE.test(line) || line === 'ERROR')
            continue;
        return line;
    }
    return '';
}
function availableReportStorage() {
    try {
        return globalThis.localStorage;
    }
    catch {
        return null;
    }
}
/**
 * Coalesce repeated calls into at most one call per interval (leading and trailing).
 * The operation report can hold up to 512 KiB; re-rendering it for every appended line
 * kept the plugin's main thread busy for seconds during Install schema.
 */
function coalesce(fn, { interval = 100, now = () => Date.now(), setTimer = (f, ms) => setTimeout(f, ms) } = {}) {
    let pending = false, last = -Infinity;
    const run = () => { pending = false; last = now(); fn(); };
    return () => {
        if (pending)
            return;
        const wait = interval - (now() - last);
        if (wait <= 0) {
            run();
            return;
        }
        pending = true;
        setTimer(run, wait);
    };
}

}, {}],
"src/startup.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SETTINGS = exports.VERSION = exports.errorText = void 0;
exports.launch = launch;
const native_controls_js_1 = require("../config/native-controls.js");
/** Small, graph-independent startup shell. Keep graph/schema work out of this file. */
const errors_js_1 = require("./errors.js");
const appearance_js_1 = require("../config/appearance.js");
var errors_js_2 = require("./errors.js");
Object.defineProperty(exports, "errorText", { enumerable: true, get: function () { return errors_js_2.errorText; } });
exports.VERSION = "0.11.0";
exports.SETTINGS = [
    { key: 'nativeStructuralTags', type: 'string', default: native_controls_js_1.DEFAULT_NATIVE_STRUCTURAL_TAGS_TEXT, title: 'Structural tag allowlist', description: 'Built-in tag IDs treated as structural, one per line. Edit in Lecturer → Appearance.' },
    { key: 'compactNativeControls', type: 'boolean', default: true, title: 'Hide redundant native property controls', description: 'Hide native property controls on nodes that only use Lecturer fields.' },
    { key: 'outlineMode', type: 'enum', enumChoices: ['auto', 'minimal', 'edit'], enumPicker: 'select', default: appearance_js_1.DEFAULT_OUTLINE_MODE, title: 'Default outline view', description: 'Automatic opens fields after tagging and collapses them when you leave the block.' },
    { key: 'tagPrefix', type: 'string', default: 'll.', title: 'Tag prefix', description: 'Change it in Lecturer → Setup → Options; it applies with the next installation.' },
    { key: 'showSlideReferences', type: 'boolean', default: true, title: 'Show slide references', description: 'Show each Slide\'s reference number (S1, S2, ...) in its outline controls. Lecturer problem reports use the same numbers. Display only; nothing is written to the graph.' },
    { key: 'inlineControls', type: 'boolean', default: true, title: 'Inline progressive controls', description: 'Show Lecturer fields directly in the outline.' },
    { key: 'nativeAuthoring', type: 'boolean', default: true, title: 'Native type controls and configured start values', description: 'Fill start values when you add a Lecturer tag. Existing content is not changed.' },
    { key: 'enableStyles', type: 'boolean', default: true, title: 'Enable authoring styles', description: 'Decorate Lecturer nodes without changing their content.' },
    { key: 'showLabels', type: 'boolean', default: true, title: 'Show concept labels', description: 'Show Slide, Question, Exercise and other CSS labels.' }
];
/**
 * The real SDK calls ready's callback without awaiting its returned Promise.
 * Therefore handle initialization errors INSIDE that callback, not only on ready().
 * view is injected so startup behavior can be tested without a browser or host.
 */
function launch(sdk, initialize, view = {}, { handshakeWarningMs = 12000 } = {}) {
    const started = Date.now(), events = [], off = [];
    let actions, disposed = false, entered = false, resolveReady;
    const settled = new Promise(resolve => { resolveReady = resolve; });
    const note = text => {
        events.push(`${Date.now() - started} ms | ${text}`);
        if (events.length > 100)
            events.shift();
        view.diagnostics?.([`Lecturer ${exports.VERSION}`, ...events].join('\n'));
    };
    const fail = (stage, error) => {
        const message = `${stage}: ${(0, errors_js_1.errorText)(error)}`;
        note(message);
        view.report?.(message);
        console.error('[Lecturer]', message, error);
    };
    const register = (label, fn) => {
        try {
            const result = fn();
            if (typeof result === 'function')
                off.push(result);
            else if (result && typeof result.then === 'function')
                result.catch(error => fail(label, error));
        }
        catch (error) {
            fail(label, error);
        }
    };
    const invoke = (tab = 'setup', uuid) => {
        if (disposed)
            return;
        if (actions)
            return Promise.resolve().then(() => actions.open(tab, uuid)).catch(error => fail('Open Lecturer', error));
        register('Show setup', () => sdk.showMainUI());
        view.selectTab?.(tab === 'diagnostics' ? 'diagnostics' : 'setup');
        view.report?.('Lecturer initialization has not completed. Open Diagnostics for details.');
    };
    const dispose = () => {
        disposed = true;
        clearTimeout(watchdog);
        for (const fn of off.splice(0)) {
            try {
                fn();
            }
            catch { }
        }
        actions?.dispose?.();
        resolveReady(null);
    };
    note('Entry loaded; waiting for Logseq SDK connection.');
    const build = globalThis.__logseqLecturerBuild;
    if (build)
        note(`Loaded ${build.entry}; build ${build.fingerprint}; version ${build.version}.`);
    const watchdog = setTimeout(() => {
        if (!entered && !disposed)
            fail('SDK connection', new Error('No ready callback received. Check Logseq developer console and the loaded plugin folder.'));
    }, handshakeWarningMs);
    const onReady = () => {
        if (disposed || entered)
            return;
        entered = true;
        clearTimeout(watchdog);
        note('SDK connected. Registering settings and entry points before graph queries.');
        register('Settings schema', () => sdk.useSettingsSchema(exports.SETTINGS));
        register('Panel position', () => sdk.setMainUIInlineStyle({ position: 'fixed', zIndex: 100, left: '50%', top: '5vh', transform: 'translateX(-50%)', width: 'min(860px, 94vw)', height: '90vh', borderRadius: '12px', boxShadow: '0 12px 60px rgba(0,0,0,0.25)' }));
        register('Toolbar model', () => sdk.provideModel({ openLecturer: () => invoke('toolbar') }));
        register('Toolbar', () => sdk.App.registerUIItem('toolbar', { key: 'lecturer-toolbar', template: '<a class="button ll-toolbar-trigger" role="button" tabindex="0" aria-haspopup="menu" data-on-click="openLecturer" title="Lecturer" aria-label="Lecturer"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1 9v11a2 2 0 0 0 2 2h15M4 6v11a2 2 0 0 0 2 2h15"/><rect x="7" y="2" width="16" height="14" rx="2.5"/><path d="M14 6.8h5.5m-3.5 4.4h3.5"/></g><g fill="currentColor"><circle cx="10.8" cy="6.8" r="1.35"/><circle cx="12.8" cy="11.2" r="1.15"/></g></svg></a>' }));
        register('Configuration command', () => sdk.App.registerCommandPalette({ key: 'lecturer-open', label: 'Lecturer: open configuration' }, () => invoke()));
        register('Inspector command', () => sdk.App.registerCommandPalette({ key: 'lecturer-inspect', label: 'Lecturer: edit selected node' }, () => invoke('inspector')));
        register('Diagnostics command', () => sdk.App.registerCommandPalette({ key: 'lecturer-diagnostics', label: 'Lecturer: diagnostics' }, () => invoke('diagnostics')));
        register('Block menu', () => sdk.Editor.registerBlockContextMenuItem('Lecturer: type and properties', event => invoke('inspector', event?.uuid)));
        register('Slash command', () => sdk.Editor.registerSlashCommand('Lecturer: choose type', () => invoke('inspector')));
        register('Page menu', () => sdk.App.registerPageMenuItem('Lecturer: open configuration', () => invoke()));
        register('Unload handler', () => sdk.beforeunload(async () => dispose()));
        note('Entry points registered. Initializing local configuration.');
        Promise.resolve().then(() => initialize({ sdk, note })).then(result => {
            if (disposed) {
                result?.dispose?.();
                return;
            }
            actions = result;
            note('Authoring UI ready. Schema installation only runs on explicit request.');
            resolveReady(actions);
        }).catch(error => {
            fail('Initialization failed', error);
            register('Show startup failure', () => sdk.showMainUI());
            resolveReady(null);
        });
    };
    try {
        if (!sdk || typeof sdk.ready !== 'function')
            throw new Error('Official Logseq SDK missing. Load the folder containing package.json in Logseq, not index.html.');
        const result = sdk.ready(onReady);
        if (result && typeof result.catch === 'function')
            result.catch(error => { fail('SDK connection failed', error); clearTimeout(watchdog); resolveReady(null); });
    }
    catch (error) {
        fail('SDK bootstrap failed', error);
        clearTimeout(watchdog);
        resolveReady(null);
    }
    return { settled, dispose, invoke, note, get events() { return [...events]; } };
}

}, {"../config/native-controls.js":"config/native-controls.js","./errors.js":"src/errors.js","../config/appearance.js":"config/appearance.js"}],
"config/schema.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const glyphs_js_1 = require("./glyphs.js");
const design_schema_js_1 = require("./design-schema.js");
const editor_schema_js_1 = require("./editor-schema.js");
const property_help_js_1 = require("./property-help.js");
const authoring_semantics_js_1 = require("./authoring-semantics.js");
const source_schema_js_1 = require("./source-schema.js");
const authoring_scope_js_1 = require("./authoring-scope.js");
/**
 * AUTHORING SCHEMA - the main extension point.
 *
 * key: permanent machine identity; NEVER change after release.
 * name: visible suffix; the UI prefix is added separately.
 * parents: tag inheritance ("is a kind of"), NOT outline containment.
 * contexts: suggested nearest outline contexts; guidance, not a restriction.
 * properties: keys from properties below. Inherited fields are automatic.
 * abstract: a catalogue heading; omitted from the normal tag chooser.
 *
 * Property types: default (text), number, checkbox, url, node, date.
 * choices: optional [{key, label}] for text fields; installed as native choices.
 * tag.defaults initializes missing values only when that tag is newly applied
 * or the author explicitly chooses Apply missing defaults. It is not inheritance.
 * nativeDefaultChoice is a single-choice native default on the property definition.
 */
const choices = (...pairs) => pairs.map(([key, label]) => ({ key, label }));
const text = (key, label, extra = {}) => ({ key, label, type: 'default', cardinality: 'one', ...extra });
const enumeration = (key, label, pairs, extra = {}) => text(key, label, { choices: choices(...pairs), ...extra });
const visibility = [['inherit', 'Inherit'], ['show', 'Show'], ['hide', 'Hide']];
const schema = {
    version: 4,
    properties: [
        enumeration('outputs', 'Outputs', [['presentation', 'Presentation'], ['document', 'Document']], { cardinality: 'many' }),
        { key: 'design_profile', label: 'Design profile', type: 'node', cardinality: 'one', nodeTags: ['design-profile'] },
        enumeration('structure', 'Structure', [['flat', 'Flat slides'], ['chapters', 'Chapters and slides']]),
        text('author', 'Author'), text('subtitle', 'Subtitle'), text('date_label', 'Date label'),
        enumeration('date_mode', 'Date', [['generation', 'Generated'], ['fixed', 'Custom'], ['custom', 'Custom label'], ['none', 'None']], { previousLabels: ['Date source'] }),
        { key: 'publication_date', label: 'Custom date', previousLabels: ['Publication date'], type: 'date', cardinality: 'one' },
        text('preset_id', 'Preset ID'), text('description', 'Description'),
        enumeration('numbering', 'Numbering', [['inherit', 'Inherit'], ['none', 'None'], ['decimal', '1, 2, 3'], ['roman', 'i, ii, iii'], ['alpha', 'a, b, c']]),
        enumeration('chapter_heading', 'Chapter heading', visibility),
        enumeration('repeat_chapter_heading', 'Repeat chapter heading', [['inherit', 'Inherit'], ['first', 'First slide only'], ['every', 'Every slide']]),
        enumeration('slide_type', 'Slide type', [['standard', 'Standard'], ['title', 'Title']]),
        enumeration('slide_layout', 'Layout', [['flow', 'Flow'], ['stack', 'Stack'], ['columns', 'Columns'], ['rows', 'Rows'], ['split-x', 'Side by side'], ['split-y', 'Top and bottom']]),
        enumeration('placement', 'Placement', [['inherit', 'Inherit'], ['start', 'Start'], ['center', 'Center'], ['end', 'End'], ['stretch', 'Stretch']]),
        enumeration('transition', 'Transition', [['inherit', 'Inherit'], ['none', 'None'], ['fade', 'Fade'], ['slide', 'Slide'], ['convex', 'Convex'], ['concave', 'Concave'], ['zoom', 'Zoom']]),
        text('column_tracks', 'Column tracks'), text('row_tracks', 'Row tracks'),
        enumeration('visibility', 'Visibility', [['show', 'Show'], ['presentation', 'Presentation'], ['document', 'Document'], ['hidden', 'Hidden']]),
        enumeration('presentation_visibility', 'Presentation visibility', visibility, { deprecated: true }),
        enumeration('document_visibility', 'Document visibility', visibility, { deprecated: true }),
        enumeration('reveal_effect', 'Reveal effect', [['immediate', 'Immediate'], ['fade-in', 'Fade in'], ['fade-up', 'Fade up'], ['zoom-in', 'Zoom in'], ['fade-in-then-out', 'Fade in then out']]),
        { key: 'reveal_step', label: 'Reveal step', type: 'number', cardinality: 'one', integer: true, min: 0 },
        enumeration('child_reveal', 'Child reveal', [['with-parent', 'With parent'], ['immediately', 'Immediately']]),
        enumeration('sequence_mode', 'Sequence mode', [['none', 'None'], ['slides', 'Slide sequence'], ['overlay', 'Overlay sequence']]),
        enumeration('advance_mode', 'Advance mode', [['manual', 'Manual'], ['automatic', 'Automatic']]),
        { key: 'advance_interval', label: 'Advance interval (ms)', type: 'number', cardinality: 'one', min: 0 },
        { key: 'animation_duration', label: 'Animation duration (ms)', type: 'number', cardinality: 'one', min: 0 },
        enumeration('callout_kind', 'Kind', [['info', 'Information'], ['warning', 'Warning'], ['success', 'Success'], ['important', 'Important']]),
        text('quote_author', 'Attribution'),
        enumeration('note_outputs', 'Note outputs', [['presentation', 'Presentation'], ['document', 'Document']], { cardinality: 'many' }),
        { key: 'browser_url', label: 'URL', type: 'url', cardinality: 'one' },
        text('domain_preset', 'Domain preset'), text('project_directory', 'Project directory'),
        { key: 'port', label: 'Port', type: 'number', cardinality: 'one', integer: true, min: 1, max: 65535 },
        text('icon', 'Icon'),
        text('app_component_app_id', 'App ID', { export: { path: 'appComponent.appId', target: 'presentation', legacy: [] } }),
        text('app_component_id', 'Component ID', { export: { path: 'appComponent.id', target: 'presentation', legacy: [] } }),
        { key: 'document_columns', label: 'Document columns', type: 'number', cardinality: 'one', integer: true, min: 1, max: 2 },
        { key: 'page_break', label: 'Page break before', type: 'checkbox', cardinality: 'one' }
    ],
    tags: [
        { key: 'node', name: 'Node', abstract: true, parents: [], properties: [], description: 'All Logseq Lecturer schema types.' },
        { key: 'structure', name: 'Structure', abstract: true, parents: ['node'], properties: [], description: 'Lecture structure. Inheritance does not imply containment.' },
        { key: 'publication', name: 'Lecture', parents: ['structure'], contexts: [], properties: ['outputs', 'design_profile', 'structure', 'author', 'subtitle', 'date_mode', 'publication_date', 'date_label', 'visibility'], description: 'One lecture, with presentation and/or document output.' },
        { key: 'publication-group', name: 'LectureGroup', parents: ['structure'], contexts: [], properties: ['description'], description: 'An ordered batch index. Add lecture references as child blocks.' },
        { key: 'chapter', name: 'Chapter', parents: ['structure'], contexts: ['publication'], properties: ['numbering', 'chapter_heading', 'repeat_chapter_heading', 'page_break', 'visibility'], description: 'A section containing slides or document content.' },
        { key: 'slide', name: 'Slide', parents: ['structure'], contexts: ['publication', 'chapter'], properties: ['slide_type', 'slide_layout', 'placement', 'transition', 'column_tracks', 'row_tracks', 'visibility', 'sequence_mode', 'advance_mode', 'advance_interval', 'animation_duration'], description: 'A slide. Its children are the slide content, not inherited tag subtypes.' },
        { key: 'block', name: 'Block', selectorLabel: 'Text', abstract: false, contexts: ['slide', 'chapter', 'publication'], parents: ['node'], properties: ['visibility', 'reveal_effect', 'reveal_step', 'child_reveal'], description: 'Generic content block with shared controls. Choose a Block type to specialize it. Ordinary text still needs no Lecturer tag.' },
        { key: 'callout', name: 'Block.Callout', parents: ['block'], contexts: ['slide', 'chapter', 'publication'], properties: ['callout_kind'], description: 'Visible information, warning, success or takeaway box. Not a speaker note.' },
        { key: 'question', name: 'Block.Question', parents: ['block'], contexts: ['slide', 'chapter', 'publication'], properties: [], description: 'A question presented to the audience.' },
        { key: 'exercise', name: 'Block.Exercise', parents: ['block'], contexts: ['slide', 'chapter', 'publication'], properties: [], description: 'An exercise or task for the audience.' },
        { key: 'quote', name: 'Block.Quote', parents: ['block'], contexts: ['slide', 'chapter', 'publication'], properties: ['quote_author'], description: 'A quotation with optional attribution.' },
        { key: 'output-note', name: 'Block.OutputNote', parents: ['block'], contexts: ['slide', 'chapter', 'publication'], properties: ['note_outputs'], description: 'Presenter/document notes; these remain visible while authoring.' },
        { key: 'browser-pane', name: 'Block.BrowserPane', parents: ['block'], contexts: ['slide'], properties: ['browser_url', 'domain_preset', 'project_directory', 'port', 'icon'], description: 'Browser-pane export metadata. The extension does not launch servers or embed sites.' },
        { key: 'app-component', name: 'Block.AppComponent', parents: ['block'], contexts: ['slide'], properties: ['app_component_app_id', 'app_component_id'], description: 'A component from a selected app. Child blocks are static fallback content.' },
        { key: 'configuration', name: 'Configuration', abstract: true, parents: ['node'], properties: [], description: 'Reusable Lecturer settings.' },
        { key: 'design-profile', name: 'DesignProfile', parents: ['configuration'], contexts: [], properties: ['preset_id', 'description', 'transition', 'document_columns'], description: 'A named profile referring to a Lecturer preset. Export resolution is separate.' }
    ]
};
(0, design_schema_js_1.extendDesignSchema)(schema);
(0, editor_schema_js_1.extendEditorSchema)(schema);
(0, source_schema_js_1.extendSourceSchema)(schema);
/** UI behavior is independent of property identity and native data types.
 * showWhen is evaluated in both the Lecturer inspector and inline outline controls.
 * hideWhenEmpty initializes the native empty-field setting; explicit user
 * changes are preserved on later installs. No hidden value is deleted.
 */
const animated = { any: ['fade-in', 'fade-up', 'zoom-in', 'fade-in-then-out'].map(equals => ({ property: 'reveal_effect', equals })) };
const sequence = { any: ['slides', 'overlay'].map(equals => ({ property: 'sequence_mode', equals })) };
const ui = {
    outputs: { group: 'Lecture' }, design_profile: { group: 'Lecture' }, structure: { group: 'Lecture' },
    author: { group: 'Metadata' }, subtitle: { group: 'Metadata' },
    date_mode: { group: 'Metadata', hideWhenEmpty: false, emptyLabel: 'Generated (automatic)', help: 'Generated is resolved at export. Custom reveals a calendar date. Custom label retains free text.' },
    publication_date: { group: 'Metadata', showWhen: { property: 'date_mode', equals: 'fixed' } },
    date_label: { group: 'Metadata', showWhen: { property: 'date_mode', equals: 'custom' } },
    preset_id: { group: 'Profile' }, description: { group: 'Metadata' },
    visibility: { group: 'General', hideWhenEmpty: true, emptyLabel: 'Use parent setting', help: 'Show = both outputs; Presentation = presentation only; Document = document only; Hidden = neither. Export exclusion never hides content while authoring.' },
    slide_type: { group: 'General', hideWhenEmpty: false }, slide_layout: { group: 'Layout', hideWhenEmpty: false },
    placement: { group: 'Layout', showWhen: { any: ['stack', 'columns', 'rows', 'split-x', 'split-y'].map(equals => ({ property: 'slide_layout', equals })) } },
    column_tracks: { group: 'Layout', showWhen: { property: 'slide_layout', equals: 'columns' } },
    row_tracks: { group: 'Layout', showWhen: { property: 'slide_layout', equals: 'rows' } },
    transition: { group: 'Animation', advanced: true },
    reveal_effect: { group: 'Animation', hideWhenEmpty: false },
    reveal_step: { group: 'Animation', showWhen: animated }, child_reveal: { group: 'Animation', showWhen: animated },
    sequence_mode: { group: 'Sequence', advanced: true }, advance_mode: { group: 'Sequence', showWhen: sequence, advanced: true },
    advance_interval: { group: 'Sequence', showWhen: { all: [sequence, { property: 'advance_mode', equals: 'automatic' }] }, advanced: true },
    animation_duration: { group: 'Sequence', showWhen: { property: 'sequence_mode', equals: 'overlay' }, advanced: true },
    callout_kind: { group: 'Content', hideWhenEmpty: false }, quote_author: { group: 'Content' },
    note_outputs: { group: 'Content' }, browser_url: { group: 'Browser' }, domain_preset: { group: 'Browser', advanced: true },
    app_component_app_id: { group: 'Content', hideWhenEmpty: false }, app_component_id: { group: 'Content', hideWhenEmpty: false },
    project_directory: { group: 'Browser', advanced: true }, port: { group: 'Browser', advanced: true }, icon: { group: 'Browser', advanced: true },
    numbering: { group: 'Chapter' }, chapter_heading: { group: 'Chapter', advanced: true }, repeat_chapter_heading: { group: 'Chapter', advanced: true },
    page_break: { group: 'Document', advanced: true }, document_columns: { group: 'Document', advanced: true },
    presentation_visibility: { group: 'Legacy visibility', advanced: true }, document_visibility: { group: 'Legacy visibility', advanced: true }
};
for (const p of schema.properties)
    p.ui = { hideWhenEmpty: true, ...(ui[p.key] ?? { group: 'Other' }), ...p.ui };
schema.ui = { groups: ['Layout', 'Appearance', 'Content', 'Table', 'Media', 'Code', 'Figure', 'Diagram', 'Sources', 'Contents', 'Lecture', 'General', 'Metadata', 'Chapter', 'Slide', 'Background', 'Animation', 'Sequence', 'Browser', 'Document', 'Text', 'Spacing', 'Output overrides', 'Design defaults', 'Theme', 'Composition', 'Profile', 'Compatibility', 'Other', 'Legacy visibility'] };
schema.selectors = [{ key: 'block-type', label: 'Block type', parentTag: 'block', includeParent: true, selection: 'single', source: 'actual-tags', nativeProperty: 'block_type' }];
// Derive native choice keys from the same hierarchy as the panel's tag selector.
const blockKeys = new Set(['block']);
let changed = true;
while (changed) {
    changed = false;
    for (const t of schema.tags)
        if (!blockKeys.has(t.key) && t.parents.some(p => blockKeys.has(p))) {
            blockKeys.add(t.key);
            changed = true;
        }
}
schema.properties.push(enumeration('block_type', 'Block type', schema.tags.filter(t => blockKeys.has(t.key) && !t.abstract).map(t => [t.key, t.selectorLabel ?? t.name.split('.').at(-1).replace(/([a-z])([A-Z])/g, '$1 $2')]), { export: { path: 'kind', target: 'shared', legacy: ['block'] }, ui: { group: 'Content', hideWhenEmpty: false, help: 'A native control synchronized with the actual Block tag while Lecturer is active. Tags remain authoritative for export.' } }));
for (const c of schema.properties.find(p => p.key === 'block_type').choices)
    c.legacy = Boolean(schema.tags.find(t => t.key === c.key)?.legacy);
// A Logo has no meaning outside a Design profile, so the selector offers it only there.
schema.properties.find(p => p.key === 'block_type').choices.find(c => c.key === 'logo').contexts = ['design-profile'];
schema.tags.find(t => t.key === 'block').properties.unshift('block_type');
schema.tags.find(t => t.key === 'publication').defaults = { outputs: ['presentation', 'document'], structure: 'chapters', date_mode: 'generation' };
schema.properties.find(p => p.key === 'structure').nativeDefaultChoice = 'chapters';
// Display labels migrate, but choice keys and UUIDs remain stable.
const dateModes = schema.properties.find(p => p.key === 'date_mode');
dateModes.choices.find(c => c.key === 'generation').previousLabels = ['Date of generation'];
dateModes.choices.find(c => c.key === 'fixed').previousLabels = ['Fixed date'];
// One importance order is shared by outline controls and the inspector.
const importance = { slide_layout: 10, block_type: 5, outputs: 10, structure: 20, slide_type: 20,
    placement: 21, column_tracks: 22, row_tracks: 23, callout_kind: 21, quote_author: 21,
    note_outputs: 21, browser_url: 21, date_mode: 30, publication_date: 31, date_label: 32,
    reveal_effect: 30, reveal_step: 31, child_reveal: 32, design_profile: 40,
    transition: 40, sequence_mode: 50, advance_mode: 51, advance_interval: 52, animation_duration: 53,
    author: 50, subtitle: 60, visibility: 90 };
for (const p of schema.properties)
    p.ui.order = importance[p.key] ?? p.ui.order ?? 70;
// Compact controls. Conditional fields disclose even if their stored value is empty.
const inline = ['slide_layout', 'slide_type', 'block_type', 'reveal_effect', 'outputs', 'structure', 'date_mode', 'callout_kind', 'quote_author', 'note_outputs', 'browser_url'];
for (const p of schema.properties)
    p.ui.inline = p.ui.inline ?? (inline.includes(p.key) || Boolean(p.ui.showWhen));
// Explicitly retired associations, not a general remove-everything migration.
// Values/definitions survive; exact conversions are a separate user action.
schema.retiredAssociations = ['slide', 'block'].map(tag => ({ tag, properties: ['presentation_visibility', 'document_visibility'] }));
const groupGlyphs = { Appearance: 'block', Layout: 'layout', Table: 'rows', Media: 'image', Code: 'code', Figure: 'image', Diagram: 'structure', Sources: 'book', Contents: 'structure', Theme: 'profile', Composition: 'plug', 'Design defaults': 'profile', 'Output overrides': 'outputs', Spacing: 'align', Slide: 'slide', Background: 'image', Text: 'text', Document: 'page-break' };
for (const p of schema.properties)
    if (p.ui.glyph === undefined)
        p.ui.glyph = glyphs_js_1.PROPERTY_GLYPHS[p.key] ?? groupGlyphs[p.ui.group] ?? 'property';
for (const [field, previous] of [
    ['contents_scope', 'Whole publication'],
    ['bibliography_scope', 'Publication']
]) {
    const choice = schema.properties.find(p => p.key === field).choices.find(c => c.key === 'publication');
    choice.previousLabels = [previous];
}
(0, property_help_js_1.addPropertyHelp)(schema);
schema.ui.groups.push('Source records');
(0, authoring_scope_js_1.restrictAuthoringScope)(schema);
(0, authoring_semantics_js_1.extendAuthoringSemantics)(schema);
exports.default = schema;

}, {"./glyphs.js":"config/glyphs.js","./design-schema.js":"config/design-schema.js","./editor-schema.js":"config/editor-schema.js","./property-help.js":"config/property-help.js","./authoring-semantics.js":"config/authoring-semantics.js","./source-schema.js":"config/source-schema.js","./authoring-scope.js":"config/authoring-scope.js"}],
"config/design-schema.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LAYOUT_LABELS = exports.SLIDE_VARIANTS = exports.TONE_CHOICES = exports.VIEW_CHOICES = void 0;
exports.extendDesignSchema = extendDesignSchema;
/** Additive authoring contract. Native keys and choice UUIDs survive upgrades.
 * export describes intent for the Lecturer app; it does not claim
 * that the current Python exporter consumes these native properties.
 */
exports.VIEW_CHOICES = [
    ...['plain', 'card', 'callout', 'statement', 'hero'].map(key => ({ key, label: key[0].toUpperCase() + key.slice(1), kinds: ['content'] })),
    ...['plain', 'band', 'panel', 'lane', 'card', 'showcase', 'step', 'tag', 'outline'].map(name => ({ key: `table-${name}`, label: `Table: ${name[0].toUpperCase() + name.slice(1)}`, kinds: ['table'] })),
    ...['support', 'compact', 'definition', 'example', 'question', 'quote', 'panel', 'compare', 'flow', 'timeline', 'split', 'table'].map(key => ({ key, label: `Legacy: ${key}`, legacy: true }))
];
exports.TONE_CHOICES = ['neutral', 'info', 'success', 'warning', 'danger', 'important', 'tip', 'question', 'exercise', 'solution', 'definition', 'example', 'summary', 'caution', 'failure'].map(key => ({ key, label: key[0].toUpperCase() + key.slice(1), legacy: ['caution', 'failure'].includes(key) }));
/** The Slide variants of the authoring contract; a Template lists those it supports. */
exports.SLIDE_VARIANTS = [['standard', 'Standard'], ['inverse', 'Inverse']];
const layouts = ['flow', 'stack', 'columns', 'rows', 'split-x', 'split-y', 'centered-stack'];
/** One name per layout for every type; the Slide's `slide_layout` in schema.js uses the same names. */
exports.LAYOUT_LABELS = { flow: 'Flow', stack: 'Stack', columns: 'Columns', rows: 'Rows', 'split-x': 'Side by side', 'split-y': 'Top and bottom', 'centered-stack': 'Centered stack' };
const layoutPairs = values => values.map(key => ({ key, label: exports.LAYOUT_LABELS[key] }));
const pairs = values => values.map(v => Array.isArray(v) ? { key: v[0], label: v[1] } : { key: v, label: v[0].toUpperCase() + v.slice(1) });
const eq = (property, equals) => ({ property, equals });
const any = (property, values) => ({ any: values.map(v => eq(property, v)) });
const all = (...conditions) => ({ all: conditions });
const contexts = ['slide', 'chapter', 'publication'];
function extendDesignSchema(schema) {
    schema.version = 5;
    schema.authoring = { version: 1, stage: 'authoring-first', exportIntegration: 'qualified',
        resolution: ['local-target', 'local-shared', 'nearest-type-default', 'publication-default', 'design-profile', 'template', 'lecturer'],
        nonInheriting: ['kind', 'view', 'tone', 'layout', 'reveal_step'],
        contentKinds: ['image', 'code', 'video', 'diagram', 'math', 'table'],
        compatibility: 'Preserve existing identities, content, inactive fields and unknown values. No automatic content migration.' };
    const byKey = key => schema.properties.find(p => p.key === key);
    const attach = (keys, field) => { for (const key of keys) {
        const t = schema.tags.find(t => t.key === key);
        if (t && !t.properties.includes(field))
            t.properties.push(field);
    } };
    const add = (key, label, type, group, tags, extra = {}) => {
        const { target = 'shared', path = key, legacy = [], ui = {}, ...rest } = extra;
        const p = { key, label, type, cardinality: 'one', ...rest, export: { target, path, legacy }, ui: { group, order: 70, inline: Boolean(ui.showWhen) && !ui.advanced, hideWhenEmpty: true, emptyLabel: 'Standard / no local override', ...ui } };
        schema.properties.push(p);
        attach(tags, key);
        return p;
    };
    const text = (key, label, group, tags, extra) => add(key, label, 'default', group, tags, extra);
    const flag = (key, label, group, tags, extra) => add(key, label, 'checkbox', group, tags, extra);
    const number = (key, label, group, tags, extra) => add(key, label, 'number', group, tags, extra);
    const choice = (key, label, values, group, tags, extra = {}) => text(key, label, group, tags, { choices: typeof values[0] === 'object' && !Array.isArray(values[0]) ? values : pairs(values), ...extra });
    const content = ['block', 'slide'];
    const defaults = ['design-profile', 'publication', 'chapter'];
    for (const [key, name, description] of [
        ['group', 'Group', 'A container whose direct children can have their own nested layouts.'],
        ['table', 'Table', 'An outline table. Orientation and cell transformations are independent of its View.'],
        ['contents', 'Contents', 'A generated table of contents for the current lecture.'],
        ['bibliography', 'Bibliography', 'An explicitly placed source list. Citation processing is configured on the lecture.']
    ])
        schema.tags.push({ key, name: `Block.${name}`, selectorLabel: name, parents: ['block'], contexts, properties: [], description });
    // Media roles inherit Block controls, never the structural Slide type.
    for (const [key, name, label, description] of [
        ['slide-background', 'Slide.Background', 'Slide background', 'Use this block’s single image or video as the nearest enclosing slide’s background. It is removed from the content layout and omitted from document output.'],
        ['block-background', 'Block.Background', 'Block background', 'Use this block’s single image or video as its parent content block’s background. It is removed from the content layout and omitted from document output.']
    ])
        schema.tags.push({ key, name, selectorLabel: label, parents: ['block'], contexts: ['slide'], properties: [], description });
    const backgrounds = ['slide-background', 'block-background'];
    choice('background_fit', 'Background media fit', ['cover', 'contain', 'auto'], 'Background', backgrounds, { target: 'presentation', path: 'background.fit', ui: { inline: true, order: 10, help: 'Cover fills the target and may crop; Contain shows the complete image or video; Auto keeps its natural size.' } });
    choice('background_position', 'Background position', ['center', 'top', 'bottom', 'left', 'right', 'top-left', 'top-right', 'bottom-left', 'bottom-right'], 'Background', backgrounds, { target: 'presentation', path: 'background.position', ui: { inline: true, order: 11, help: 'Anchor the background image or video inside its slide or parent block.' } });
    number('background_media_opacity', 'Background media opacity', 'Background', backgrounds, { target: 'presentation', path: 'background.opacity', min: 0, max: 1, ui: { inline: true, order: 12, help: 'Background opacity from 0 (transparent) to 1 (opaque). Content stays fully opaque.' } });
    for (const [key, label, path] of [['background_video_loop', 'Loop background video', 'background.loop'], ['background_video_autoplay', 'Autoplay background video', 'background.autoplay']])
        flag(key, label, 'Background', backgrounds, { target: 'presentation', path, ui: { content: ['video'], inline: true, help: 'Background videos are always muted. Unset means enabled; an explicit No disables this option. Playback pauses when the slide or reveal step is hidden.' } });
    // place-logos-in-template-slots: one image on the Design profile page; never content of a Lecture.
    schema.tags.push({ key: 'logo', name: 'DesignProfile.Logo', selectorLabel: 'Logo', parents: ['block'], contexts: ['design-profile'], properties: [], description: 'Use this block’s single image as the logo of every Lecture that refers to the Design profile. Place the block directly under the Design profile.' });
    choice('logo_use', 'Use for', [['all', 'All'], ['title', 'Title Slide'], ['corner', 'Corner']], 'Logo', ['logo'], { path: 'logo.use', ui: { inline: true, order: 10 } });
    choice('logo_slides', 'Slides', [['all', 'All'], ['light', 'Light'], ['dark', 'Dark']], 'Logo', ['logo'], { path: 'logo.slides', ui: { inline: true, order: 11 } });
    for (const key of ['callout', 'question', 'exercise'])
        schema.tags.find(t => t.key === key).legacy = true;
    choice('view', 'View', exports.VIEW_CHOICES, 'Appearance', content, { path: 'appearance.view', legacy: ['view'], ui: { inline: true, inlineTypes: ['block'], order: 20 } });
    choice('tone', 'Tone', exports.TONE_CHOICES, 'Appearance', content, { path: 'appearance.tone', legacy: ['block.tone.*'], ui: { inline: true, inlineTypes: ['block'], order: 22, help: 'Optional emphasis, independent of a local View. Standard leaves the choice to design defaults.' } });
    for (const [prefix, label, target] of [['presentation', 'Presentation', 'presentation'], ['document', 'Document', 'document']]) {
        choice(`${prefix}_view`, `${label} view`, exports.VIEW_CHOICES, 'Output overrides', content, { target, path: 'appearance.view', legacy: [`${target === 'presentation' ? 'p' : 'd'}.view`], ui: { advanced: true } });
        choice(`${prefix}_tone`, `${label} tone`, exports.TONE_CHOICES, 'Output overrides', content, { target, path: 'appearance.tone', ui: { advanced: true } });
    }
    // Retain slide_layout and its presentation meaning. Shared/document layouts
    // are separate fields, not a reinterpretation of a released native identity.
    byKey('slide_layout').choices.push(...layoutPairs(['centered-stack']));
    attach(['block'], 'slide_layout');
    for (const key of ['placement', 'column_tracks', 'row_tracks'])
        attach(['block'], key);
    byKey('slide_layout').ui = { help: 'Presentation layout. Use Shared layout for both outputs; a local presentation choice overrides it.', contentContainer: true, inlineTypes: ['slide', 'group'] };
    choice('layout_common', 'Shared layout', layoutPairs(layouts), 'Layout', content, { path: 'layout.mode', ui: { contentContainer: true } });
    choice('document_layout', 'Document layout', layoutPairs(layouts.filter(x => x !== 'centered-stack')), 'Output overrides', content, { target: 'document', path: 'layout.mode', ui: { advanced: true, contentContainer: true } });
    for (const [prefix, target, mode] of [['', 'presentation', 'slide_layout'], ['shared_', 'shared', 'layout_common'], ['document_', 'document', 'document_layout']]) {
        const title = prefix === 'shared_' ? 'Shared ' : prefix === 'document_' ? 'Document ' : '';
        const active = any(mode, layouts.filter(x => x !== 'flow'));
        choice(`${prefix}layout_gap`, `${title}layout gap`, ['none', 'small', 'medium', 'large', 'custom'], 'Layout', content, { target, path: 'layout.gap', ui: { showWhen: active } });
        text(`${prefix}layout_gap_custom`, `${title}custom gap`, 'Layout', content, { target, path: 'layout.gapCustom', legacy: prefix ? [] : ['p.gap'], ui: { showWhen: all(active, eq(`${prefix}layout_gap`, 'custom')) } });
        choice(`${prefix}layout_ratio`, `${title}track ratio`, [['equal', 'Equal'], ['one-two', '1 : 2'], ['two-one', '2 : 1'], ['custom', 'Custom tracks']], 'Layout', content, { target, path: 'layout.ratio', ui: { showWhen: any(mode, ['columns', 'rows', 'split-x', 'split-y']) } });
        if (prefix) {
            text(`${prefix}column_tracks`, `${title}column tracks`, 'Layout', content, { target, path: 'layout.columns', ui: { showWhen: any(mode, ['columns', 'split-x']) } });
            text(`${prefix}row_tracks`, `${title}row tracks`, 'Layout', content, { target, path: 'layout.rows', ui: { showWhen: any(mode, ['rows', 'split-y']) } });
            choice(`${prefix}placement`, `${title}placement`, ['start', 'center', 'end', 'stretch'], 'Layout', content, { target, path: 'layout.place', ui: { showWhen: active } });
        }
    }
    number('layout_position', 'Stack position (%)', 'Layout', content, { target: 'presentation', path: 'layout.position', min: 0, max: 100, legacy: ['p.layout-position'], ui: { showWhen: eq('slide_layout', 'centered-stack') } });
    for (const [key, values] of [['halign', ['left', 'center', 'right', 'stretch']], ['valign', ['top', 'center', 'bottom', 'stretch']]])
        choice(key, key === 'halign' ? 'Horizontal placement' : 'Vertical placement', values, 'Layout', content, { target: 'presentation', path: `layout.${key}`, legacy: [`p.${key}`], ui: { advanced: true } });
    choice('table_orientation', 'Table structure', [['columns', 'Children are columns'], ['rows', 'Children are rows']], 'Table', ['table'], { path: 'table.orientation', legacy: ['b.as-table.row-first', 'p.as-table.row-first', 'd.as-table.row-first'], ui: { inline: true, order: 21 } });
    choice('table_outputs', 'Table outputs', [['both', 'Both outputs'], ['presentation', 'Presentation only'], ['document', 'Document only']], 'Table', ['table'], { path: 'table.outputs', legacy: ['b.as-table', 'p.as-table', 'd.as-table'], ui: { help: 'Where to transform the outline into a table. Other outputs keep the outline.' } });
    choice('table_density', 'Table density', ['normal', 'compact'], 'Table', ['table'], { path: 'table.density' });
    choice('table_width', 'Table width', ['auto', 'full', 'readable', 'medium', 'narrow', 'fit'], 'Table', ['table'], { path: 'table.width' });
    choice('table_columns', 'Table column widths', ['auto', 'equal'], 'Table', ['table'], { path: 'table.columns' });
    choice('table_gap', 'Table spacing', ['normal', 'large', 'compact'], 'Table', ['table'], { path: 'table.gap' });
    choice('table_label_width', 'Row label width', ['normal', 'wide', 'narrow'], 'Table', ['table'], { path: 'table.labelWidth', ui: { showWhen: eq('table_orientation', 'rows') } });
    flag('table_merge_rows', 'Combine body rows', 'Table', ['table'], { path: 'table.mergeRows', legacy: ['b.as-table.dual-row', 'p.as-table.dual-row', 'd.as-table.dual-row'], ui: { advanced: true, help: 'Keeps the first visible row and combines the remaining rows. Changes the table structure.' } });
    flag('table_merge_columns', 'Combine body columns', 'Table', ['table'], { path: 'table.mergeColumns', legacy: ['b.as-table.dual-column', 'p.as-table.dual-column', 'd.as-table.dual-column'], ui: { advanced: true, help: 'Uses row orientation and combines body columns after row combination. Dedicated image columns stay separate.' } });
    choice('table_image_position', 'Table image position', [
        { key: 'none', label: 'Keep images in cells' }, { key: 'before-title', label: 'Before title' }, { key: 'after-title', label: 'After title' },
        { key: 'bottom', label: 'Bottom', when: all(eq('table_orientation', 'columns'), { any: [eq('table_merge_columns', false), { property: 'table_merge_columns', exists: false }] }) },
        { key: 'right', label: 'Right', when: { any: [eq('table_orientation', 'rows'), eq('table_merge_columns', true)] } }
    ], 'Table', ['table'], { path: 'table.imagePosition', legacy: ['b.as-table.image-position', 'p.as-table.image-position', 'd.as-table.image-position'] });
    text('table_image_column_width', 'Table image column width', 'Table', ['table'], { path: 'table.imageColumnWidth', legacy: ['b.as-table.image-column-width', 'p.as-table.image-column-width', 'd.as-table.image-column-width'], ui: { advanced: true, showWhen: { any: [eq('table_orientation', 'rows'), eq('table_merge_columns', true)] } }, validation: 'length' });
    flag('table_soft_labels', 'Soft table labels', 'Table', ['table'], { path: 'table.softLabels', ui: { showWhen: all(eq('view', 'table-showcase'), eq('table_orientation', 'rows')) } });
    flag('table_default_bullets', 'Use default table bullets', 'Table', ['table'], { path: 'table.defaultBullets' });
    text('table_custom_classes', 'Additional table classes', 'Compatibility', ['table'], { target: 'presentation', path: 'table.classes', ui: { advanced: true, help: 'Keeps custom CSS classes. Built-in table designs are selected through View.' } });
    const effects = ['fade-out', 'fade-down', 'fade-left', 'fade-right', 'fade-in-then-semi-out', 'grow', 'shrink', 'strike', 'highlight-red', 'highlight-green', 'highlight-blue', 'highlight-current-red', 'highlight-current-green', 'highlight-current-blue', 'semi-fade-out', 'custom'];
    byKey('reveal_effect').choices.push(...pairs(effects));
    const animated = any('reveal_effect', byKey('reveal_effect').choices.filter(c => c.key !== 'immediate').map(c => c.key));
    byKey('reveal_step').ui = { showWhen: animated };
    byKey('child_reveal').ui = { showWhen: animated };
    text('reveal_custom', 'Custom reveal effect', 'Animation', ['block'], { target: 'presentation', path: 'reveal.custom', legacy: ['p.fragment'], ui: { showWhen: eq('reveal_effect', 'custom') } });
    flag('auto_animate', 'Auto-Animate', 'Animation', ['slide', 'publication', 'design-profile'], { target: 'presentation', path: 'transition.autoAnimate', legacy: ['p.autoanimate'], ui: { advanced: true } });
    for (const key of ['sequence_mode', 'advance_mode', 'advance_interval', 'animation_duration'])
        attach(['group', 'block'], key);
    const image = { content: ['image', 'video', 'diagram'] }, code = { content: ['code'] }, diagram = { content: ['diagram'] };
    // Media size: one choice per output answers "how large"; Media cropping answers
    // what happens when a fixed frame and the picture differ in proportions.
    const unsetOr = (property, values) => ({ any: [{ property, exists: false }, ...values.map(v => eq(property, v))] });
    const fixed = target => all(eq(`${target}_media_size`, 'fixed'), { property: `${target}_media_width`, exists: true }, { property: `${target}_media_height`, exists: true });
    choice('presentation_media_size', 'Presentation media size', [['fit', 'Fit to slide'], ['fill', 'Fill free space'], ['fixed', 'Fixed size'], ['original', 'Original size']], 'Media', content, { target: 'presentation', path: 'media.size', ui: { ...image, help: 'Fit to slide starts at the preferred height and gives up height before the text on a full slide is made smaller. Fill free space also grows into free height. Fixed size uses the width and height you set. Original size uses the size of the file. All sizes stay within the column.' } });
    choice('document_media_size', 'Document media size', [['text', 'Text width'], ['original', 'Original size'], ['fixed', 'Fixed size']], 'Media', content, { target: 'document', path: 'media.size', ui: { ...image, help: 'Text width fills the text column up to the maximum height. Original size uses the size of the file. Fixed size uses the width and height you set.' } });
    text('presentation_media_preferred_height', 'Presentation media preferred height', 'Media', content, { target: 'presentation', path: 'media.preferredHeight', validation: 'length', ui: { ...image, showWhen: unsetOr('presentation_media_size', ['fit', 'fill']), help: 'The height at which the medium starts before it adapts to the slide, for example 300px or 12em. Default: set by the template (500px in Suite Default).' } });
    text('presentation_media_min_height', 'Presentation media minimum height', 'Media', content, { target: 'presentation', path: 'media.minHeight', validation: 'length', ui: { ...image, showWhen: unsetOr('presentation_media_size', ['fit', 'fill']), help: 'The smallest height the medium may use on a full slide, for example 6em or 30%. Percentages refer to the available content height. Default: 25%.' } });
    text('document_media_max_height', 'Document media maximum height', 'Media', content, { target: 'document', path: 'media.maxHeight', validation: 'length', ui: { ...image, showWhen: unsetOr('document_media_size', ['text']), help: 'The largest height at Text width, for example 80mm or 40%. Percentages refer to the page body height. Default: set by the template (50% in Suite Default).' } });
    for (const target of ['presentation', 'document'])
        for (const dimension of ['width', 'height'])
            text(`${target}_media_${dimension}`, `${target === 'presentation' ? 'Presentation' : 'Document'} media ${dimension}`, 'Media', content, { target, path: `media.${dimension}`, legacy: [`${target === 'presentation' ? 'p' : 'd'}.${dimension}`], validation: 'length', ui: { ...image, showWhen: eq(`${target}_media_size`, 'fixed'), help: `The ${dimension} of a Fixed size. With only one of width and height set, the other follows the picture's proportions.` } });
    choice('media_fit', 'Media cropping', [{ key: 'contain', label: 'Show whole image' }, { key: 'cover', label: 'Fill frame and crop edges' }, { key: 'natural', label: 'Natural (retired)', legacy: true }], 'Media', content, { path: 'media.fit', ui: { ...image, showWhen: { any: [fixed('presentation'), fixed('document')] }, help: 'Applies when Fixed size has both width and height and the frame has other proportions than the picture. Show whole image keeps the picture complete; Fill frame and crop edges fills the frame and cuts off the edges.' } });
    for (const [key, label, values] of [
        ['media_align', 'Media alignment', ['left', 'center', 'right']],
        ['media_shadow', 'Media shadow', ['none', 'standard', 'custom']], ['media_border', 'Media border', ['none', 'standard', 'custom']]
    ])
        choice(key, label, values, 'Media', content, { path: `media.${key.replace('media_', '')}`, legacy: key === 'media_align' ? ['p.align', 'd.image-align'] : key === 'media_shadow' ? ['p.shadow'] : key === 'media_border' ? ['p.border', 'd.border'] : [], ui: image });
    // Retired by Media size (unify-media-sizing): definitions and stored values survive, never evaluated.
    for (const [key, label] of [['media_width', 'Media width'], ['media_height', 'Media height']])
        text(key, label, 'Media', content, { path: `media.${key.replace('media_', '')}`, ui: image, validation: 'length' });
    choice('presentation_media_autoscale', 'Presentation media autoscale', [['off', 'Off'], ['shrink', 'Shrink first'], ['fill', 'Fill space']], 'Media', content, { target: 'presentation', path: 'media.autoscale', ui: image });
    for (const part of ['shadow', 'border'])
        text(`media_${part}_custom`, `Custom media ${part}`, 'Media', content, { target: 'presentation', path: `media.${part}Custom`, ui: { ...image, showWhen: eq(`media_${part}`, 'custom') } });
    text('media_blend', 'Media blend mode', 'Media', content, { target: 'presentation', path: 'media.blend', legacy: ['p.blendmode'], ui: { ...image, advanced: true } });
    flag('lightbox', 'Image lightbox', 'Media', content, { target: 'presentation', path: 'media.lightbox', legacy: ['p.lightbox'], ui: { content: ['image', 'diagram'] } });
    flag('video_loop', 'Loop video', 'Media', content, { target: 'presentation', path: 'media.loop', legacy: ['p.video-loop'], ui: { content: ['video'] } });
    flag('code_line_numbers', 'Code line numbers', 'Code', content, { path: 'code.lineNumbers', legacy: ['p.line-numbers'], ui: code });
    text('code_highlights', 'Code highlighted lines', 'Code', content, { path: 'code.highlights', legacy: ['p.line-numbers'], validation: 'line-ranges', ui: { ...code, help: 'For example 1,3-5. Separate presentation steps with |, e.g. 1-3|5-8.' } });
    for (const [key, label, legacy] of [['code_width', 'Code width', 'p.code-width'], ['code_max_height', 'Code maximum height', 'p.code-max-height']])
        text(key, label, 'Code', content, { target: 'presentation', path: `code.${key.replace('code_', '')}`, legacy: [legacy], validation: 'length', ui: code });
    text('code_break_lines', 'Document code breaks', 'Code', content, { target: 'document', path: 'code.breakLines', legacy: ['d.break-lines'], ui: { ...code, help: 'Preserve the Lecturer line-break specification for paginated code.' } });
    text('figure_caption', 'Figure caption', 'Figure', content, { path: 'figure.caption', legacy: ['b.fig', 'p.fig', 'd.fig'] });
    for (const [target, label] of [['presentation', 'Presentation'], ['document', 'Document']])
        text(target + '_figure_caption', label + ' figure caption', 'Figure', content, { target, path: 'figure.caption' });
    const captionPresent = (...keys) => ({ any: keys.map(property => ({ property, exists: true })) });
    for (const [key, label, suffix] of [['figure_label', 'Figure reference label', 'fig-label'], ['figure_reference', 'Figure reference text', 'fig-ref-text']])
        text(key, label, 'Figure', content, { path: `figure.${key.replace('figure_', '')}`, legacy: [`b.${suffix}`, `p.${suffix}`, `d.${suffix}`], ui: { showWhen: captionPresent('figure_caption', 'presentation_figure_caption', 'document_figure_caption') } });
    flag('figure_all_columns', 'Figure across document columns', 'Figure', content, { target: 'document', path: 'figure.allColumns', legacy: ['d.fig-both-cols'], ui: { showWhen: captionPresent('figure_caption', 'document_figure_caption') } });
    flag('drawio_steps', 'Reveal diagram layers', 'Diagram', content, { target: 'presentation', path: 'diagram.steps', legacy: ['p.drawio-step-reveal'], ui: diagram });
    choice('drawio_viewport', 'Diagram viewport', ['none', 'fit-visible'], 'Diagram', content, { target: 'presentation', path: 'diagram.viewport', legacy: ['p.drawio-viewport'], ui: { ...diagram, showWhen: eq('drawio_steps', true) } });
    for (const [key, label, min, max] of [['padding', 'Diagram viewport padding', 0, 1], ['max_scale', 'Diagram maximum zoom', 0.01, undefined], ['min_scale', 'Diagram minimum zoom', 0.01, undefined], ['duration', 'Diagram animation duration (ms)', 0, undefined]])
        number(`drawio_${key}`, label, 'Diagram', content, { target: 'presentation', path: `diagram.${key}`, min, max, legacy: [`p.drawio-viewport-${key.replaceAll('_', '-')}`], ui: { ...diagram, showWhen: all(eq('drawio_steps', true), eq('drawio_viewport', 'fit-visible')) } });
    choice('drawio_easing', 'Diagram animation easing', ['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out'], 'Diagram', content, { target: 'presentation', path: 'diagram.easing', legacy: ['p.drawio-viewport-easing'], ui: { ...diagram, showWhen: all(eq('drawio_steps', true), eq('drawio_viewport', 'fit-visible')) } });
    flag('bibliography_enabled', 'Bibliography enabled', 'Sources', ['publication', 'design-profile'], { path: 'sources.enabled', legacy: ['b.bibliography'] });
    choice('bibliography_style', 'Bibliography style', ['ieee', 'apa', 'mla', 'harvard', 'chicago-author-date', 'custom'], 'Sources', ['publication', 'design-profile'], { target: 'document', path: 'sources.style', legacy: ['b.bibliography-style'] });
    text('bibliography_style_custom', 'Custom bibliography style', 'Sources', ['publication', 'design-profile'], { target: 'document', path: 'sources.styleCustom', ui: { showWhen: eq('bibliography_style', 'custom') } });
    choice('citation_style', 'Citation markers', [['author-year', 'Author and year'], ['numeric', 'Numbers']], 'Sources', ['publication', 'design-profile'], { target: 'presentation', path: 'sources.citationStyle', legacy: ['b.citation-key-style'] });
    flag('slide_bibliography', 'Sources on each slide', 'Sources', ['publication', 'slide', 'design-profile'], { target: 'presentation', path: 'sources.slideList', legacy: ['p.slide-bibliography'] });
    choice('slide_bibliography_style', 'Slide source list style', ['default', 'minimal', 'title-first', 'title-first-minimal'], 'Sources', ['publication', 'slide', 'design-profile'], { target: 'presentation', path: 'sources.slideStyle', legacy: ['p.slide-bibliography-style'] });
    choice('bibliography_scope', 'Source list scope', [['publication', 'Lecture'], 'chapter', 'slide'], 'Sources', ['bibliography'], { path: 'sources.scope', ui: { inline: true } });
    number('toc_depth', 'Contents depth', 'Contents', ['contents'], { target: 'document', path: 'contents.depth', min: 1, integer: true, ui: { inline: true } });
    flag('toc_highlight', 'Highlight current chapter', 'Contents', ['contents'], { target: 'presentation', path: 'contents.highlight', ui: { inline: true } });
    flag('include_in_toc', 'Include in contents', 'Slide', ['slide'], { target: 'presentation', path: 'slide.toc', legacy: ['p.toc'] });
    for (const key of ['page_break', 'document_columns'])
        attach(['block', 'slide', 'publication'], key);
    flag('column_break', 'Column break before', 'Document', content, { target: 'document', path: 'document.columnBreak', legacy: ['d.colbreak'] });
    flag('all_columns', 'Span document columns', 'Document', content, { target: 'document', path: 'document.allColumns', legacy: ['d.all-columns'] });
    text('document_language', 'Document language', 'Document', ['publication', 'design-profile'], { target: 'document', path: 'document.language', legacy: ['d.lang', 'd.language', 'b.lang', 'b.language'] });
    flag('presentation_bullets', 'Presentation bullets', 'Text', content, { target: 'presentation', path: 'text.bullets', legacy: ['p.bullets'] });
    flag('document_bullets', 'Document outline bullets', 'Text', content, { target: 'document', path: 'text.bullets', legacy: ['d.bullets', 'd.outline'] });
    number('font_scale', 'Presentation font scale', 'Text', [...content, 'publication', 'design-profile'], { target: 'presentation', path: 'text.fontScale', min: 0.01, legacy: ['p.font-scale', 'b.font-scale'] });
    text('font_size', 'Presentation font size', 'Text', content, { target: 'presentation', path: 'text.fontSize', legacy: ['p.font-size'], validation: 'length' });
    for (const part of ['margin', 'padding']) {
        text(part, part === 'margin' ? 'Outer spacing' : 'Inner spacing', 'Spacing', content, { target: 'presentation', path: `box.${part}`, legacy: [`p.${part}`], ui: { advanced: true } });
        for (const side of ['top', 'right', 'bottom', 'left'])
            text(`${part}_${side}`, `${part[0].toUpperCase() + part.slice(1)} ${side}`, 'Spacing', content, { target: 'presentation', path: `box.${part}.${side}`, legacy: [`p.${part}-${side}`], ui: { advanced: true } });
    }
    text('block_background', 'Block background', 'Appearance', content, { target: 'presentation', path: 'box.background', legacy: ['p.background'], ui: { advanced: true } });
    text('slide_background', 'Slide background', 'Slide', ['slide'], { target: 'presentation', path: 'slide.background', ui: { help: 'Solid color of the Slide, for example #e9c46a. An image or video is a separate ll.Slide.Background block inside the Slide. A block surface uses Block background.' } });
    choice('background_size', 'Background fit', ['contain', 'cover', 'auto'], 'Slide', ['slide'], { target: 'presentation', path: 'slide.backgroundSize', legacy: ['p.background-size'] });
    number('background_opacity', 'Background opacity', 'Slide', ['slide'], { target: 'presentation', path: 'slide.backgroundOpacity', min: 0, max: 1, legacy: ['p.background-opacity'] });
    for (const [key, label] of [['hide_title', 'Hide slide title'], ['hide_header', 'Hide chapter header'], ['hide_footer', 'Hide footer'], ['hide_chrome', 'Hide decoration'], ['bare', 'Bare slide'], ['expand_height', 'Expand content height']])
        flag(key, label, 'Slide', ['slide'], { target: 'presentation', path: `slide.${key}`, legacy: [`p.${key.replaceAll('_', '-')}`], ui: { advanced: true } });
    text('position', 'Custom block position', 'Compatibility', content, { target: 'presentation', path: 'position.css', legacy: ['p.position'], ui: { advanced: true } });
    choice('float_position', 'Floating position', ['none', 'top-left', 'top-right', 'bottom-left', 'bottom-right'], 'Compatibility', content, { target: 'presentation', path: 'position.float', legacy: ['p.float'], ui: { advanced: true } });
    number('legacy_column_width', 'Legacy column weight', 'Compatibility', ['block'], { target: 'presentation', path: 'legacy.columnWidth', min: 0.01, legacy: ['p.col'], ui: { advanced: true } });
    text('legacy_properties', 'Additional Lecturer properties', 'Compatibility', ['block', 'slide', 'publication', 'design-profile'], { path: 'legacy.properties', ui: { advanced: true, multiline: true, help: 'One property:: value per line for existing custom extensions. Kept verbatim for a future adapter; not executed by this extension.' } });
    // Explicit type defaults are different from local settings and Start values.
    for (const [key, label, values, path] of [
        ['default_block_view', 'Default block view', exports.VIEW_CHOICES.filter(c => c.kinds?.includes('content')), 'defaults.block.view'],
        ['default_table_view', 'Default table view', exports.VIEW_CHOICES.filter(c => c.kinds?.includes('table')), 'defaults.table.view'],
        ['default_block_tone', 'Default block tone', exports.TONE_CHOICES.filter(c => !c.legacy), 'defaults.block.tone'],
        ['default_slide_layout', 'Default slide layout', layoutPairs(layouts), 'defaults.slide.layout'],
        ['default_block_layout', 'Default block layout', layoutPairs(layouts), 'defaults.block.layout']
    ])
        choice(key, label, values, 'Design defaults', defaults, { path, ui: { advanced: true } });
    for (const [key, label] of [['theme_font', 'Theme font family'], ['theme_accent', 'Theme accent color'], ['theme_background', 'Theme background color'], ['theme_text', 'Theme text color'], ['theme_spacing', 'Theme spacing unit'], ['theme_radius', 'Theme corner radius']])
        text(key, label, 'Theme', ['design-profile'], { path: `theme.${key.replace('theme_', '')}` });
    for (const { key: tone } of exports.TONE_CHOICES.filter(c => !c.legacy && c.key !== 'neutral'))
        text(`theme_${tone}`, `Theme ${tone} color`, 'Theme', ['design-profile'], { path: `theme.tones.${tone}`, ui: { advanced: true } });
    text('theme_extensions', 'Additional theme tokens', 'Theme', ['design-profile'], { path: 'theme.extensions', validation: 'json-object', ui: { advanced: true, multiline: true, help: 'JSON object for template-specific tokens. Treated as data, never executed.' } });
    for (const [key, label] of [['template_id', 'Template ID'], ['apps', 'Apps'], ['plugins', 'Plugins'], ['plugins_add', 'Additional plugins'], ['plugins_remove', 'Excluded plugins'], ['runtimes', 'Runtimes'], ['runtimes_add', 'Additional runtimes'], ['runtimes_remove', 'Excluded runtimes']])
        text(key, label, 'Composition', ['design-profile', 'publication'], { path: `composition.${key}`, legacy: [`publisher.${key === 'template_id' ? 'template' : key.replaceAll('_', '-')}`], ui: { advanced: true, help: 'Lecturer artifact IDs. Configure the output composition; this extension does not start applications or servers.' } });
    choice('title_slide_style', 'Title slide style', [['plain', 'Plain'], ['banner', 'Banner']], 'Appearance', ['slide', 'design-profile'], { target: 'presentation', path: 'appearance.titleSlideStyle',
        ui: { help: 'Choose how the title is arranged. Clear the value to inherit the applicable style.' } });
    // add-inverse-slide-variant: a named colour treatment of a whole Slide; the Template declares which it supports.
    choice('slide_variant', 'Slide variant', exports.SLIDE_VARIANTS, 'Slide', ['slide', 'publication', 'design-profile'], { target: 'presentation', path: 'appearance.slideVariant' });
    // add-date-format-setting: the form of a generated or fixed date in both outputs.
    choice('date_format', 'Date format', [['numeric', 'Numeric'], ['iso', 'ISO'], ['long-de', 'Long (German)'], ['long-en', 'Long (English)'], ['month-year-de', 'Month and year (German)'], ['month-year-en', 'Month and year (English)']], 'Metadata', ['publication', 'design-profile'], { path: 'metadata.dateFormat',
        ui: { help: 'Choose how the date is written on Slides and in the PDF. Clear the value to use the Design profile’s format or the template default. A custom text is shown as typed.' } });
    // fill-slide-footer-from-publication: the three footer texts of the Slides, with placeholders.
    for (const side of ['left', 'center', 'right'])
        text('footer_' + side, 'Footer ' + side, 'Footer', ['publication', 'design-profile'], { target: 'presentation', path: 'footer.' + side });
    text('theme_id', 'Theme ID', 'Composition', ['design-profile', 'publication'], { path: 'composition.theme_id', ui: { advanced: true, help: 'Exact Theme ID in the Lecturer app catalog. Leave unset to inherit the default.' } });
    choice('asset_mode', 'Asset mode', ['copy', 'symlink', 'hybrid', 'auto'], 'Composition', ['design-profile', 'publication'], { path: 'composition.assetMode', legacy: ['publisher.asset-mode'], ui: { advanced: true } });
    schema.tags.push({ key: 'browser', name: 'Block.Browser', parents: ['block'], contexts: ['slide'], properties: [],
        description: 'Present up to three live pages side by side or in rows. Add Browser Panes or Groups as tabs.' });
    const browserField = (name, ui = {}) => ({ target: 'presentation', path: 'browser.' + name, ui: { inline: true, ...ui } });
    const containers = ['browser', 'browser-pane'], entries = ['group', 'browser-pane'];
    choice('browser_display', 'Browser display', ['browser', 'focus', 'embed'], 'Browser', containers, browserField('display'));
    choice('browser_size', 'Browser size', [['fill', 'Fill free space'], ['fit', 'Fit to slide'], ['custom', 'Custom']], 'Browser', containers, browserField('size'));
    text('browser_height', 'Browser height', 'Browser', containers, { ...browserField('height', { showWhen: eq('browser_size', 'custom') }), validation: 'length' });
    choice('browser_initial', 'Initial placement', [['shown', 'Shown'], ['tab', 'Tab only']], 'Browser', entries, browserField('initial'));
    flag('browser_locked', 'Lock pane', 'Browser', entries, browserField('locked'));
    text('browser_session', 'Browser session', 'Browser', containers, browserField('session', { advanced: true, inline: false }));
    text('browser_page_key', 'Page key', 'Browser', ['browser-pane'], browserField('pageKey', { advanced: true, inline: false }));
    choice('browser_source', 'Page source', [['website', 'Website'], ['preview', 'Local preview'], ['code-server', 'Code server'], ['service', 'Service']], 'Browser', ['browser-pane'], browserField('source'));
    text('browser_service', 'Service ID', 'Browser', ['browser-pane'], browserField('service'));
    choice('project_source', 'Project source', [['directory', 'Runtime directory'], ['project', 'Workspace project']], 'Browser', ['browser-pane'], browserField('projectSource'));
    text('project_key', 'Project ID', 'Browser', ['browser-pane'], browserField('projectKey'));
    choice('project_action', 'Project action', ['replace', 'add', 'continue'], 'Browser', ['browser-pane'], browserField('projectAction'));
    text('project_step', 'Step', 'Browser', ['browser-pane'], browserField('projectStep'));
    const existing = { outputs: ['publication.outputs', 'shared', ['publish']], design_profile: ['publication.profile', 'shared', []], structure: ['publication.structure', 'shared', ['p.chapter-mode']], author: ['metadata.author', 'shared', ['author', 'b.author']], subtitle: ['metadata.subtitle', 'shared', ['b.subtitle']], date_label: ['metadata.dateLabel', 'shared', ['p.date']], date_mode: ['metadata.dateMode', 'shared', []], publication_date: ['metadata.date', 'shared', []], preset_id: ['composition.preset', 'shared', ['publisher.preset']], description: ['metadata.description', 'shared', []], numbering: ['chapter.numbering', 'presentation', ['p.chapter-enum', 'b.chapter-enum']], chapter_heading: ['chapter.heading', 'presentation', ['p.chapter-heading']], repeat_chapter_heading: ['chapter.repeatHeading', 'presentation', ['p.chapter-heading-repeat']], slide_type: ['slide.type', 'presentation', ['p.title-page']], slide_layout: ['layout.mode', 'presentation', ['p.layout']], placement: ['layout.place', 'presentation', ['p.place']], column_tracks: ['layout.columns', 'presentation', ['p.columns']], row_tracks: ['layout.rows', 'presentation', ['p.rows']], transition: ['transition.effect', 'presentation', ['p.transition']], visibility: ['visibility', 'shared', ['p.hidden', 'd.hidden', 'b.hidden']], presentation_visibility: ['visibility', 'presentation', []], document_visibility: ['visibility', 'document', []], reveal_effect: ['reveal.effect', 'presentation', ['p.fragment']], reveal_step: ['reveal.step', 'presentation', ['p.fragment-index']], child_reveal: ['reveal.children', 'presentation', ['p.fragment-no-children']], sequence_mode: ['sequence.mode', 'presentation', ['p.sequence']], advance_mode: ['sequence.advance', 'presentation', []], advance_interval: ['sequence.interval', 'presentation', ['p.sequence-delay']], animation_duration: ['sequence.duration', 'presentation', ['p.sequence-speed']], callout_kind: ['legacy.calloutKind', 'shared', []], quote_author: ['quote.attribution', 'shared', ['quote-author']], note_outputs: ['note.outputs', 'shared', []], browser_url: ['browser.url', 'presentation', []], domain_preset: ['browser.domainPreset', 'presentation', []], project_directory: ['browser.project', 'presentation', []], port: ['browser.port', 'presentation', []], icon: ['browser.icon', 'presentation', []], document_columns: ['document.columns', 'document', ['d.columns']], page_break: ['document.pageBreak', 'document', ['d.pagebreak']] };
    for (const [key, [path, target, legacy]] of Object.entries(existing))
        byKey(key).export = { path, target, legacy };
    // Record spelling aliases as inputs to the future adapter, never as new fields.
    const aliases = {
        reveal_step: ['p.fragment-order', 'p.fragmentOrder'], child_reveal: ['p.fragment-no-childen'],
        chapter_heading: ['p.chapter-headings'], repeat_chapter_heading: ['p.chapter-headings-repeat'],
        presentation_bullets: ['p.bullet', 'p.top-bullets', 'p.nested-bullets', 'p.nested-bullet'],
        document_bullets: ['d.bullet', 'd.keep-outline', 'd.keep_outline', 'd.top-bullets', 'd.nested-bullets', 'd.nested-bullet'],
        all_columns: ['d.all_columns'], document_columns: ['b.columns'],
        bibliography_enabled: ['p.bibliography', 'd.bibliography'], bibliography_style: ['p.bibliography-style', 'd.bibliography-style'],
        citation_style: ['p.citation-key-style', 'd.citation-key-style'],
        slide_bibliography: ['b.slide-bibliography', 'd.slide-bibliography'], slide_bibliography_style: ['b.slide-bibliography-style', 'd.slide-bibliography-style'],
        figure_all_columns: ['p.fig-both-cols', 'p.fig_both_cols', 'p.fig-all-columns', 'p.fig_all_columns', 'd.fig_both_cols', 'd.fig-all-columns', 'd.fig_all_columns'],
        figure_label: ['p.fig_label', 'd.fig_label'], figure_reference: ['p.fig_ref_text', 'd.fig_ref_text']
    };
    for (const [key, legacy] of Object.entries(aliases))
        byKey(key).export.legacy = [...new Set([...byKey(key).export.legacy, ...legacy])];
    byKey('callout_kind').ui = { showWhen: { property: 'tone', exists: false }, help: 'Compatibility field for existing Callout tags. An explicit Tone takes precedence.' };
    schema.presets = [
        { key: 'warning', label: 'Warning', types: ['block', 'group'], values: { view: 'callout', tone: 'warning' } },
        { key: 'information', label: 'Information', types: ['block', 'group'], values: { view: 'callout', tone: 'info' } },
        { key: 'success', label: 'Success', types: ['block', 'group'], values: { view: 'callout', tone: 'success' } },
        { key: 'takeaway', label: 'Key takeaway', types: ['block', 'group'], values: { view: 'statement', tone: 'important' } },
        { key: 'comparison', label: 'Side-by-side comparison', types: ['block', 'group', 'slide'], values: { slide_layout: 'columns', layout_ratio: 'equal' } },
        { key: 'table-showcase', label: 'Showcase table', types: ['table'], values: { view: 'table-showcase', table_columns: 'equal' } }
    ];
}

}, {}],
"config/editor-schema.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extendEditorSchema = extendEditorSchema;
/** Additive editor refinements. Keys remain stable; no content is migrated. */
const design_schema_js_1 = require("./design-schema.js");
function extendEditorSchema(schema) {
    schema.version = 6;
    const attach = (tags, key) => tags.forEach(t => { const fields = schema.tags.find(x => x.key === t).properties; if (!fields.includes(key))
        fields.push(key); });
    const add = (key, label, type, tags, path, extra = {}) => { const { ui = {}, ...rest } = extra; schema.properties.push({ key, label, type, cardinality: 'one', export: { target: 'shared', path, legacy: [] }, ui: { group: 'Contents', order: 35, inline: true, hideWhenEmpty: true, ...ui }, ...rest }); attach(tags, key); };
    const flag = (key, label, tags, path, ui) => add(key, label, 'checkbox', tags, path, { ui });
    const num = (key, label, tags, path, ui) => add(key, label, 'number', tags, path, { integer: true, min: 1, max: 9, ui });
    const choices = (key, label, tags, path, values, ui) => add(key, label, 'default', tags, path, { choices: values.map(([key, label]) => ({ key, label })), ui });
    const defaults = ['publication', 'design-profile'], chapters = [...defaults, 'chapter'];
    const chapterWhen = { property: 'chapter_contents', equals: true }, docWhen = { property: 'document_contents', equals: true };
    flag('document_contents', 'Document contents', defaults, 'contents.document.enabled', { emptyLabel: 'Yes (default)', help: 'Generate the document’s main table of contents after its title. This is independent of chapter overview slides. Generation requires the later Lecturer integration.' });
    num('document_contents_depth', 'Document contents depth', defaults, 'contents.document.depth', { showWhen: docWhen, help: 'Maximum heading depth in the document’s main table of contents. 1 lists chapters; larger values include subsections.' });
    flag('chapter_contents', 'Show contents', chapters, 'contents.chapter.enabled', { help: 'Generate a chapter overview at the beginning of this chapter on export. On a lecture this is the default for its chapters; a chapter can override it.' });
    choices('chapter_contents_outputs', 'Chapter contents outputs', chapters, 'contents.chapter.outputs', [['presentation', 'Presentation'], ['document', 'Document'], ['both', 'Both outputs']], { showWhen: chapterWhen, emptyLabel: 'Presentation (default)', help: 'Where the generated chapter overview appears. Presentation is the default. Document chapter overviews are optional and separate from the document’s main contents.' });
    num('chapter_contents_depth', 'Chapter contents depth', chapters, 'contents.chapter.depth', { showWhen: chapterWhen, help: 'How many heading levels to include in a generated chapter overview. Default: 1.' });
    flag('chapter_contents_highlight', 'Highlight chapter in overview', chapters, 'contents.chapter.highlight', { showWhen: chapterWhen, emptyLabel: 'Yes (default)', help: 'Emphasize the current chapter in a presentation overview. Enabled by default; has no navigation highlight in a static document.' });
    add('chapter_contents_image', 'Contents image', 'default', chapters, 'contents.chapter.image', { ui: { showWhen: chapterWhen, help: 'Optional image asset path or URL for the generated overview. Leave empty for a text-only TOC. The editor does not fetch the asset.' } });
    const positions = [['left', 'Image left'], ['right', 'Image right'], ['above', 'Image above'], ['below', 'Image below'], ['background', 'Background image']];
    choices('chapter_contents_image_position', 'Contents image position', chapters, 'contents.chapter.imagePosition', positions, { showWhen: { all: [chapterWhen, { property: 'chapter_contents_image', exists: true }] }, emptyLabel: 'Image right (default)', help: 'Place the optional image beside or around the TOC. A background image must keep the TOC readable.' });
    choices('contents_scope', 'Contents scope', ['contents'], 'contents.scope', [['publication', 'Whole lecture'], ['chapter', 'Current chapter']], { help: 'A Contents block can list the whole lecture or just its containing chapter. A chapter must exist for Current chapter.' });
    choices('contents_outputs', 'Contents outputs', ['contents'], 'contents.outputs', [['presentation', 'Presentation'], ['document', 'Document'], ['both', 'Both outputs']], { help: 'Restrict this explicitly placed Contents block to one output, or include it in both.' });
    add('presentation_contents_depth', 'Contents block presentation depth', 'number', ['contents'], 'contents.depth', { integer: true, min: 1, max: 9, export: { target: 'presentation', path: 'contents.depth', legacy: [] }, ui: { help: 'Heading depth in an explicitly placed presentation TOC. Default: 1. The existing Contents depth field continues to control document output.' } });
    add('contents_image', 'Contents block image', 'default', ['contents'], 'contents.image', { ui: { help: 'Optional image asset path or URL for this Contents block. Use a normal image sibling in a Columns layout for a fully custom TOC slide.' } });
    choices('contents_image_position', 'Contents block image position', ['contents'], 'contents.imagePosition', positions, { showWhen: { property: 'contents_image', exists: true }, help: 'Where the image appears relative to this explicitly placed TOC.' });
    const modes = [['off', 'Off'], ['roadmap', 'Presentation roadmap'], ['chapter-contents', 'Chapter contents'], ['both', 'Both']];
    const layouts = [['side-by-side', 'Side by side'], ['stacked', 'Stacked']];
    for (const [prefix, path, tags, label, help] of [
        ['chapter_start', 'contents.chapterStart', chapters, 'Chapter-start slide', 'Choose which lists open a Chapter in the presentation. Use defaults to follow the Lecture or Design profile and fall back to the existing chapter overview settings.'],
        ['presentation_contents', 'contents.presentation', ['contents'], 'Presentation contents', 'Choose which lists this block shows in the presentation. Use saved scope to keep the existing list. Chapter contents and Both require a containing Chapter.'],
    ]) {
        const mode = prefix + '_mode';
        const addPresentation = (setting, fieldLabel, values, ui) => add(prefix + '_' + setting, fieldLabel, values ? 'default' : 'checkbox', tags, path + '.' + setting, {
            ...(values && { choices: values.map(([key, label]) => ({ key, label })) }),
            export: { target: 'presentation', path: path + '.' + setting, legacy: [] }, ui
        });
        addPresentation('mode', label, modes, { order: 30, help });
        if (prefix === 'chapter_start')
            addPresentation('variant', 'Chapter-start variant', design_schema_js_1.SLIDE_VARIANTS, {
                order: 30, showWhen: { any: [...modes.filter(([key]) => key !== 'off').map(([key]) => ({ property: mode, equals: key })), { property: mode, exists: false }] },
                help: 'Colours of the generated Chapter-start Slides. Inverse swaps the text colour and the background of the Theme. Clear the value to follow the Lecture, its Design profile and then the Slide variant of the Lecture.'
            });
        addPresentation('layout', label + ' layout', layouts, {
            order: 31, showWhen: { property: mode, equals: 'both' }, help: 'Arrange the roadmap before Chapter contents. Side by side stacks the lists when space is limited.'
        });
        addPresentation('highlight', label + ' highlight', null, {
            order: 32, showWhen: { any: [{ property: mode, equals: 'roadmap' }, { property: mode, equals: 'both' }] },
            help: 'Mark the containing Chapter as current in the roadmap. The default is Yes.'
        });
        for (const [list, key, fieldLabel, order] of [
            ['roadmap', 'roadmap', 'Roadmap heading', 33],
            ['chapter-contents', 'chapterContents', 'Chapter contents heading', 34],
        ]) {
            const property = prefix + '_' + list.replace('-', '_') + '_heading';
            const relevant = [{ property: mode, equals: list }, { property: mode, equals: 'both' }];
            if (prefix === 'chapter_start')
                relevant.push({ property: mode, exists: false });
            const exportPath = path + '.' + key + 'Heading';
            add(property, fieldLabel, 'default', tags, exportPath, {
                export: { target: 'presentation', path: exportPath, legacy: [] },
                ui: { order, trim: true, showWhen: { any: relevant },
                    help: 'Set the heading above this list. Clear the field to use the applicable default heading.' }
            });
        }
    }
    const chapterImage = schema.properties.find(p => p.key === 'chapter_contents_image');
    const chapterImagePosition = schema.properties.find(p => p.key === 'chapter_contents_image_position');
    // The shared image can be set even when the automatic presentation mode is inherited.
    delete chapterImage.ui.showWhen;
    chapterImage.ui.help = 'Optional image for the chapter-start lists and any enabled document chapter contents.';
    chapterImagePosition.ui.showWhen = { property: 'chapter_contents_image', exists: true };
    attach(['publication', 'design-profile'], 'numbering');
    add('document_heading_numbering', 'Document heading numbering', 'default', defaults, 'document.headingNumbering', {
        export: { target: 'document', path: 'document.headingNumbering', legacy: [] },
        choices: [{ key: 'none', label: 'None' }, { key: 'chapters', label: 'Chapters only' }, { key: 'sections', label: 'Chapters + sections' }],
        ui: { group: 'Document', glyph: 'hash', help: 'Number PDF headings and their contents entries. Clear this setting to follow the Design profile.' }
    });
    const numbering = schema.properties.find(p => p.key === 'numbering');
    numbering.previousLabels = ['Numbering'];
    numbering.label = 'Chapter numbering';
    numbering.ui = { ...numbering.ui, group: 'Lecture', advanced: true, help: 'Lecture-wide chapter numbering style. A value on an individual chapter is a compatibility override; leave it unset to follow the lecture.' };
    schema.authoring.contents = { document: { placement: 'after-title', enabledField: 'document_contents', depthField: 'document_contents_depth', defaultEnabled: true, defaultDepth: 2 }, chapter: { placement: 'chapter-start', enabledField: 'chapter_contents', defaultOutputs: 'presentation', defaultDepth: 1, defaultHighlight: true, defaultImagePosition: 'right', chapterOverridesPublication: true }, explicitBlock: { type: 'contents', avoidDuplicateAutomaticOverview: true, suppressPerOutput: true, publicationBlockReplacesMainDocumentContents: true }, exportIntegration: 'qualified' };
    schema.authoring.firstSlide = { scope: 'publication', order: 'outline', startValue: 'title', apply: 'missing-on-tag-or-explicit-initialization', unknown: 'no-write', reorder: 'preserve-authored-type' };
}

}, {"./design-schema.js":"config/design-schema.js"}],
"config/property-help.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addPropertyHelp = addPropertyHelp;
/** Help is schema data, shared by all authoring surfaces and the export contract. */
const properties = {
    outputs: 'Choose which outputs to generate: an interactive presentation, a paginated document, or both.',
    structure: 'Choose whether slides are direct children of the lecture or organized inside chapters.',
    ...Object.fromEntries(['footer_left', 'footer_center', 'footer_right'].map(key => [key, 'Text shown on this side of the Slide footer. Placeholders: {title} the title, {subtitle} the subtitle, {author} the author, {date} the date in the Date format, {chapter} the number and title of the current Chapter, {slide} the number of the Slide, {slides} the number of Slides; {none} alone shows nothing. Leave empty to use the Design profile’s text or the Template default.'])),
    author: 'Author name printed in lecture metadata and supported title templates.', subtitle: 'Secondary title text used by the lecture template.',
    design_profile: 'Reference a reusable DesignProfile. Explicit local values override the applicable profile defaults when the Lecturer app reads them.',
    description: 'A short description for people editing or selecting this configuration.', preset_id: 'Lecturer preset identifier selecting a prepared template composition.',
    slide_variant: 'Colours of a whole Slide in the Presentation. Inverse swaps the text colour and the background of the Theme, for a Slide that stands out or light text on a dark photo. On a Lecture or a Design profile it is the default of all Slides; a Slide can still be Standard. Images, diagrams and code keep their colours, and the PDF does not change.',
    logo_use: 'Where this logo is shown. Title Slide also covers the title block of the document; Corner is the top right corner of every other Slide. A logo for one place comes before a logo for all places.',
    logo_slides: 'The Slides that show this logo. Dark means a Slide whose text is lighter than its background, for example an inverse Slide. A logo for light or dark Slides comes before a logo for all Slides.',
    slide_type: 'Title uses the template’s title-slide treatment. Only the confirmed first slide is shown by default; other slides can reveal this field through +. Existing types are preserved.',
    slide_layout: 'Arrange this node’s direct children in the presentation. Child groups can have their own layouts. This selection does not change document layout.',
    layout_common: 'Arrange direct children with a shared layout intention for both outputs. An output-specific layout takes precedence.',
    document_layout: 'Arrange direct children in the document. Independent of the presentation layout; support depends on the eventual document renderer.',
    column_tracks: 'Widths of the direct child columns, in outline order. Example: 1fr 2fr gives the second column twice the first’s width. Custom tracks take precedence over a preset ratio.',
    row_tracks: 'Heights of the direct child rows, in outline order. Example: 1fr 2fr. Custom tracks take precedence over a preset ratio.',
    reveal_effect: 'How this block becomes visible during a presentation. Independent of appearance and layout. Document output keeps the content visible.',
    reveal_step: 'Zero-based presentation fragment index. Blocks with the same index reveal together; an unset index follows the normal sequence.',
    child_reveal: 'Whether children join this block’s reveal step or are visible before it. Does not create or reorder child blocks.',
    transition: 'Transition used when entering this slide. Inherit follows the presentation’s configured transition.',
    sequence_mode: 'Present children as a sequence of slides or overlays instead of ordinary static child content.',
    advance_mode: 'Choose whether a sequence advances through audience input or automatically after the configured interval.',
    advance_interval: 'Milliseconds between automatically advanced sequence steps. 1000 ms equals one second.', animation_duration: 'Duration of the overlay animation in milliseconds; independent of the automatic advance interval.',
    table_orientation: 'Describe how the existing outline supplies table data: direct children represent columns or rows. Changing View only changes styling.',
    table_columns: 'Choose content-driven or equal-width table columns. A dedicated image column retains its own width.',
    table_density: 'Choose standard or compact cell spacing without changing table data.', table_width: 'Choose how much horizontal space the table occupies.',
    table_image_position: 'Place images within or beside table cells. Available positions depend on the row/column orientation.',
    quote_author: 'Attribution printed with this quotation. Citation references can remain in the authored text.',
    note_outputs: 'Choose whether the note is sent to presentation speaker notes, the document, or both.',
    browser_display: 'Browser shows named tabs and addresses. Focus starts with compact tabs. Embed shows one page alone.',
    browser_size: 'Fill shares the space left on the Slide. Fit caps the page at 380 px.',
    browser_height: 'Enter a positive length such as 320px or 18rem.',
    browser_initial: 'Shown entries occupy space immediately. Tab only entries open on demand.',
    browser_locked: 'Keep this visible entry in place when switching tabs.',
    browser_session: 'Name a session to share keyed pages across Slides in this deck.',
    browser_page_key: 'Give matching destinations in the same Browser session the same key to keep their state.',
    browser_service: 'Use a runtime ID selected in Composition, such as vite. Enable it in the desktop app.',
    project_source: 'Use a runtime directory or a named Project configured locally under Workspaces.',
    project_key: 'Enter a portable Project ID such as sampling. Choose the folder in Workspaces.',
    project_action: 'Leave unset for ordinary Projects. Replace can discard live work. Add keeps existing files. Continue uses the current copy.',
    project_step: 'Enter a prepared step ID such as 01-starter. Confirm the change in the desktop app.',
    browser_source: 'Choose a destination. Preview and Code server need an authorized session.',
    browser_url: 'Absolute URL of the exported browser pane. The authoring extension does not open it or start a server.',
    domain_preset: 'Named Lecturer preset for browser-pane domains.', project_directory: 'Relative project directory under the selected code-server runtime resources.', port: 'Port used by the browser-pane export workflow; from 1 to 65535.', icon: 'A short text symbol for this page.',
    chapter_heading: 'Control whether chapter headings appear in the presentation. Leave unset to use the lecture default.', repeat_chapter_heading: 'Choose whether a chapter heading appears on its first slide or on every slide.',
    toc_depth: 'Number of heading levels in this Contents block in document output. 1 lists chapters; larger values include subsections. Presentation uses its separate depth setting.', toc_highlight: 'Emphasize the chapter containing this Contents block in presentation output.',
    bibliography_enabled: 'Enable bibliography generation from citation references in the lecture.', bibliography_style: 'Select the bibliography formatting convention used by document output.', citation_style: 'Choose author/year citation markers or numeric citation markers for the presentation.',
    slide_bibliography: 'Add a list of sources cited on each slide. The list remains outside ordinary layout cells.',
    code_line_numbers: 'Show line numbers next to code in presentation output.', code_highlights: 'Highlight code lines or ranges. Use 1,3-5 for one step or 1-3|5-8 for successive presentation steps.',
    code_break_lines: 'Lecturer line-break specification used when splitting long code in the document.',
    presentation_figure_caption: 'Caption for the presentation. Clear it to leave the slides unnumbered for this figure.',
    document_figure_caption: 'Caption for the document. Clear it to omit this figure from the document numbering.',
    figure_caption: 'Caption for this figure. Citation markers can stay inside the caption.', figure_label: 'Stable reference label used to link to this figure from the content.', figure_reference: 'Optional text used when referring to this figure.',
    auto_animate: 'Animate matching elements between compatible adjacent slides. Element matching and rendering are handled by the presentation template.',
    document_columns: 'Number of text columns in the paginated document. This does not set the number of child columns in a slide layout.',
    legacy_properties: 'Additional Lecturer property:: value lines for custom extensions. Preserved as data for the future adapter.',
    view: 'Visual treatment of this block. It does not change content, child arrangement or reveal behavior.', tone: 'Optional emphasis such as information, success or warning. Independent of View.',
};
const layouts = { flow: 'Keep children in normal reading order.', stack: 'Place children in one shared area; use Placement for alignment.', columns: 'Place direct children next to each other. Each direct child is one column.', rows: 'Place direct children below each other. Each direct child is one row.', 'split-x': 'A two-part side-by-side layout, compatible with the existing split layout.', 'split-y': 'A two-part top/bottom layout, compatible with the existing split layout.', 'centered-stack': 'Keep a bounded stack centered at the selected vertical position.' };
const views = { plain: 'Use plain content styling.', card: 'Draw a card around the block.', callout: 'Use a highlighted callout surface; Tone supplies its emphasis.', statement: 'Emphasize a short key statement.', hero: 'Use a prominent lead or focal treatment.' };
const tones = { neutral: 'Use neutral styling without a semantic emphasis.', info: 'Mark explanatory or supporting information.', success: 'Mark a positive result or successful outcome.', warning: 'Draw attention to a caution or potential problem.', danger: 'Mark a serious problem or failure.', important: 'Emphasize a key point or takeaway.',
    tip: 'Offer practical advice.', question: 'Invite a response.', exercise: 'Give the audience a task.',
    solution: 'Present an answer or worked solution.', definition: 'Explain the meaning of a term.',
    example: 'Illustrate a concept.', summary: 'Recap the main points.' };
const groupHelp = {
    Appearance: 'Control the visual treatment while preserving the content and child layout.', Table: 'Control table presentation without rewriting its source cells.', Media: 'Control the media frame; the asset source and alternative text remain in the content.', Code: 'Control code presentation; program text and language remain in the code fence.', Figure: 'Control captions and figure references.', Diagram: 'Control diagram layer reveals and the viewport used during presentation steps.', Sources: 'Control generated references and source lists; citations remain in content.', Text: 'Control typography and list treatment for this output.', Spacing: 'Set spacing around or inside this block; CSS shorthand accepts one to four values.', Slide: 'Control the slide frame and decoration.', Document: 'Control paginated document formatting.', Theme: 'Define a reusable design token; interpretation belongs to the selected template.', Composition: 'Select Lecturer artifact identifiers used to assemble an output.', Compatibility: 'Preserve an existing Lecturer setting for the future adapter.', Contents: 'Control a generated table of contents. Generation is connected in the later Lecturer integration.'
};
function addPropertyHelp(schema) {
    for (const p of schema.properties) {
        const path = p.export?.path ?? '', name = p.label.replace(/^(Presentation |Document |Shared )/, '');
        let help = properties[p.key] ?? p.ui?.help;
        if (!help && path.startsWith('layout.'))
            help = path.endsWith('ratio') ? 'Preset sizes for the first and second child tracks. Custom track lists take precedence.' : path.endsWith('gap') ? 'Space between direct child layout cells. Choose Custom for an explicit length.' : path.endsWith('gapCustom') ? 'Explicit space between child layout cells, for example 1rem or 12pt.' : path.endsWith('columns') ? properties.column_tracks : path.endsWith('rows') ? properties.row_tracks : 'Align children inside their layout cells; independent of the reading order.';
        if (!help && path.startsWith('defaults.'))
            help = `Set the reusable ${name.toLowerCase()} for descendants of the matching content type. Local fields override this design default; Start values instead write local values.`;
        if (!help && p.validation === 'length')
            help = `Set ${name.toLowerCase()} as a length, for example 80%, 12cm or 2rem. Leave unset to follow the applicable default.`;
        if (!help)
            help = `${name}. ${groupHelp[p.ui?.group] ?? 'Set a local value; leave it unset to use the applicable default.'}`;
        p.ui = { ...p.ui, help };
        for (const c of p.choices ?? []) {
            let detail;
            if (path.endsWith('layout') || path === 'layout.mode' || path.startsWith('defaults.') && path.endsWith('.layout'))
                detail = layouts[c.key];
            if (path.endsWith('.view'))
                detail = views[c.key] ?? (c.key.startsWith('table-') ? `Use the ${c.label.replace('Table: ', '').toLowerCase()} table design while keeping the same table data and orientation.` : undefined);
            if (path.endsWith('.tone'))
                detail = tones[c.key];
            if (p.key === 'block_type')
                detail = schema.tags.find(t => t.key === c.key)?.description;
            if (path === 'layout.ratio')
                detail = { equal: 'Give the first two tracks equal space.', 'one-two': 'Give the second track twice as much space as the first.', 'two-one': 'Give the first track twice as much space as the second.', custom: 'Use an explicit track list to size each child separately.' }[c.key];
            if (p.key === 'table_orientation')
                detail = c.key === 'columns' ? 'Each direct child supplies a table column.' : 'Each direct child supplies a table row.';
            if (p.key === 'numbering')
                detail = { inherit: 'Follow the lecture or template numbering style.', none: 'Do not print chapter numbers.', decimal: 'Number chapters 1, 2, 3, …', roman: 'Number chapters i, ii, iii, …', alpha: 'Number chapters a, b, c, …' }[c.key];
            if (p.key === 'slide_type')
                detail = c.key === 'title' ? 'Use the template’s lecture title treatment.' : 'Use the normal content-slide treatment.';
            if (p.key === 'reveal_effect')
                detail = c.key === 'immediate' ? 'Show the block from the start, without a reveal step.' : c.key === 'custom' ? 'Use a named custom fragment effect supplied by the template.' : `Use the ${c.label.toLowerCase()} animation when this block’s reveal step is reached.`;
            if (p.key === 'transition')
                detail = c.key === 'none' ? 'Switch slides without an animated transition.' : c.key === 'inherit' ? 'Follow the lecture or template transition.' : `Use the ${c.label.toLowerCase()} slide transition.`;
            if (p.key.includes('outputs') || p.key === 'outputs')
                detail = { presentation: 'Include in presentation output.', document: 'Include in paginated document output.', both: 'Include in both presentation and document output.' }[c.key];
            if (p.key === 'citation_style')
                detail = { 'author-year': 'Mark citations with the author and year, for example (Miller 2024).', numeric: 'Mark citations with numbers, for example [3], that point to the numbered bibliography.' }[c.key];
            if (p.key === 'structure')
                detail = { flat: 'Slides are direct children of the lecture, without chapters.', chapters: 'Slides are organized inside chapters.' }[c.key];
            if (p.key === 'date_mode')
                detail = { generation: 'Use the date on which the output is generated.', fixed: 'Use the fixed date entered beside it.', custom: 'Use the text entered beside it, for example Summer term 2026.', none: 'Print no date on the title page.' }[c.key];
            if (p.key === 'outputs' && c.key === 'none')
                detail = 'Existing value that disables every output. It is no longer offered; Reset restores both outputs.';
            if (c.key === 'inherit' && !detail)
                detail = 'Use the applicable parent, lecture or template default.';
            if (c.legacy)
                detail = `Compatibility value retained for existing content. ${detail ?? 'Its earlier interpretation is preserved until an explicit migration.'}`;
            c.help = c.help ?? detail ?? `${c.label} — ${help}`;
        }
    }
}

}, {}],
"config/authoring-semantics.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extendAuthoringSemantics = extendAuthoringSemantics;
/** M1-01 draft semantics. Independent of inspector disclosure and native labels. */
function extendAuthoringSemantics(schema) {
    schema.version = 33;
    for (const key of ['outputs', 'note_outputs']) {
        const p = schema.properties.find(p => p.key === key);
        p.choices.push({ key: 'none', label: 'No outputs', help: 'Explicitly disables all outputs. Choose this value alone. An unset field uses export defaults.' });
        p.exclusiveChoices = ['none'];
        p.ui = { ...p.ui, help: 'Select targets, or No outputs alone. Clearing every choice removes the local override and uses export defaults.' };
    }
    Object.assign(schema.authoring, { version: 3, status: 'frozen', freeze: 'M1-07', exportIntegration: 'qualified',
        presence: { source: 'raw native property membership, before host defaults', missing: 'continue precedence', null: 'invalid-if-present', emptyText: 'invalid-if-present', false: 'explicit', zero: 'explicit', inherit: 'continue precedence only on declared enum fields', none: 'explicit; output sets use the exclusive none choice', emptyOutputSet: 'encode as [none]; native [] is indistinguishable from absence' },
        activationEvaluation: 'After field-wise precedence for this target; inactive values remain stored and do not contribute to output.',
        spacing: { representation: 'typed shorthand plus optional side overrides; never JSON-path assignment', expansion: 'CSS 1/2/3/4 portable length values, then explicit top/right/bottom/left override', precedence: 'Resolve each side at each candidate level, then use the ordinary field precedence. A higher-priority shorthand beats lower-priority sides.', unsupported: 'nonportable CSS expression requires presentation capability; never pass CSS through to Typst' },
        constraints: [{ id: 'overlay-layout-conflict', when: { property: 'sequence_mode', equals: 'overlay' }, assert: { property: 'effective-layout', oneOf: ['flow'] }, diagnostic: 'OVERLAY_LAYOUT_CONFLICT' },
            { id: 'track-count', assert: 'explicit track count equals visible direct children after visibility and note routing', fallback: 'equal-positive-tracks', diagnostic: 'LAYOUT_TRACK_COUNT' },
            { id: 'view-kind', assert: 'content choices on content nodes, table choices on table nodes', diagnostic: 'VIEW_KIND_MISMATCH' }] });
    // Effective defaults are export behavior. They do not write graph properties.
    const fallback = { footer_left: '{author}', footer_center: '{date}', footer_right: '{slide}', outputs: ['presentation', 'document'], note_outputs: ['presentation'], structure: 'chapters', date_mode: 'generation',
        numbering: 'none', document_heading_numbering: 'none', chapter_heading: 'show', repeat_chapter_heading: 'first', slide_type: 'standard', visibility: 'show',
        slide_layout: 'flow', layout_common: 'flow', document_layout: 'flow', transition: 'none', reveal_effect: 'immediate', child_reveal: 'with-parent',
        sequence_mode: 'none', advance_mode: 'manual', view: 'plain', tone: 'neutral', table_orientation: 'columns', table_outputs: 'both',
        table_density: 'normal', table_width: 'auto', table_columns: 'auto', table_gap: 'normal', table_label_width: 'normal',
        table_image_position: 'none', media_align: 'center', media_fit: 'contain', presentation_media_size: 'fit', document_media_size: 'text', media_shadow: 'none', media_border: 'none',
        bibliography_enabled: false, bibliography_style: 'ieee', citation_style: 'author-year', slide_bibliography: false, slide_bibliography_style: 'default',
        bibliography_scope: 'publication', document_columns: 1, document_contents: true, document_contents_depth: 2, chapter_contents: false,
        chapter_contents_outputs: 'presentation', chapter_contents_depth: 1, chapter_contents_highlight: true, chapter_contents_image_position: 'right',
        contents_scope: 'publication', contents_outputs: 'both', presentation_contents_depth: 1, toc_depth: 2, contents_image_position: 'right',
        chapter_start_layout: 'side-by-side', chapter_start_highlight: true,
        presentation_contents_layout: 'side-by-side', presentation_contents_highlight: true,
        toc_highlight: true, include_in_toc: true, layout_position: 50, background_size: 'cover', background_opacity: 1, asset_mode: 'auto',
        logo_use: 'all', logo_slides: 'all', background_fit: 'cover', background_position: 'center', background_media_opacity: 1, background_video_loop: true, background_video_autoplay: true,
        font_scale: 1, drawio_viewport: 'none', drawio_padding: 0, drawio_max_scale: 1, drawio_min_scale: 0.01, drawio_duration: 0, drawio_easing: 'ease', float_position: 'none' };
    const active = {};
    const eq = (property, equals) => ({ property, equals }), one = (property, oneOf) => ({ property, oneOf }), all = (...all) => ({ all }), exists = property => ({ property, exists: true });
    const assign = (keys, condition) => keys.forEach(key => active[key] = condition);
    active.browser_height = eq('browser_size', 'custom');
    const sourceOrLegacy = value => ({ any: [{ property: 'browser_source', exists: false }, eq('browser_source', value)] });
    active.browser_service = eq('browser_source', 'service');
    active.browser_url = sourceOrLegacy('website');
    active.project_source = eq('browser_source', 'code-server');
    const namedProject = { all: [active.project_source, eq('project_source', 'project')] };
    active.project_directory = { all: [sourceOrLegacy('code-server'), { any: [{ property: 'project_source', exists: false }, eq('project_source', 'directory'), { property: 'browser_source', exists: false }] }] };
    assign(['project_key', 'project_action'], namedProject);
    active.project_step = { all: [namedProject, one('project_action', ['add', 'replace'])] };
    assign(['port', 'domain_preset'], sourceOrLegacy('preview'));
    active.publication_date = eq('date_mode', 'fixed');
    active.date_label = eq('date_mode', 'custom');
    for (const [prefix, mode] of [['', 'slide_layout'], ['shared_', 'layout_common'], ['document_', 'document_layout']]) {
        const layout = one(mode, ['stack', 'columns', 'rows', 'split-x', 'split-y', 'centered-stack']);
        active[`${prefix}layout_gap`] = layout;
        active[`${prefix}layout_gap_custom`] = all(layout, eq(`${prefix}layout_gap`, 'custom'));
        active[`${prefix}layout_ratio`] = one(mode, ['columns', 'rows', 'split-x', 'split-y']);
        active[`${prefix}column_tracks`] = one(mode, ['columns', 'split-x']);
        active[`${prefix}row_tracks`] = one(mode, ['rows', 'split-y']);
        active[`${prefix}placement`] = layout;
    }
    active.layout_position = eq('slide_layout', 'centered-stack');
    const animated = { property: 'reveal_effect', notOneOf: ['immediate'] };
    assign(['reveal_step', 'child_reveal'], animated);
    active.reveal_custom = eq('reveal_effect', 'custom');
    const sequence = one('sequence_mode', ['slides', 'overlay']);
    active.advance_mode = sequence;
    active.advance_interval = all(sequence, eq('advance_mode', 'automatic'));
    active.animation_duration = eq('sequence_mode', 'overlay');
    active.callout_kind = { property: 'tone', exists: false };
    const rows = { any: [eq('table_orientation', 'rows'), eq('table_merge_columns', true)] };
    assign(['table_label_width', 'table_image_column_width'], rows);
    active.table_soft_labels = all(rows, eq('view', 'table-showcase'));
    for (const part of ['shadow', 'border'])
        active[`media_${part}_custom`] = eq(`media_${part}`, 'custom');
    // Publishing aliases the resolved figure.caption path to the shared key for activation.
    assign(['figure_label', 'figure_reference', 'figure_all_columns'], exists('figure_caption'));
    // Media size: dependent fields are active for their size choices; an unset size means the default.
    const sizeIs = (property, values) => ({ any: [{ property, exists: false }, ...values.map(v => eq(property, v))] });
    assign(['presentation_media_preferred_height', 'presentation_media_min_height'], sizeIs('presentation_media_size', ['fit', 'fill']));
    active.document_media_max_height = sizeIs('document_media_size', ['text']);
    for (const target of ['presentation', 'document'])
        assign([`${target}_media_width`, `${target}_media_height`], eq(`${target}_media_size`, 'fixed'));
    const fixedFrame = target => all(eq(`${target}_media_size`, 'fixed'), exists(`${target}_media_width`), exists(`${target}_media_height`));
    active.media_fit = { any: [fixedFrame('presentation'), fixedFrame('document')] };
    active.drawio_viewport = eq('drawio_steps', true);
    assign(['drawio_padding', 'drawio_max_scale', 'drawio_min_scale', 'drawio_duration', 'drawio_easing'], all(eq('drawio_steps', true), eq('drawio_viewport', 'fit-visible')));
    assign(['bibliography_style', 'citation_style', 'slide_bibliography'], eq('bibliography_enabled', true));
    active.bibliography_style_custom = all(eq('bibliography_enabled', true), eq('bibliography_style', 'custom'));
    active.slide_bibliography_style = all(eq('bibliography_enabled', true), eq('slide_bibliography', true));
    active.document_contents_depth = eq('document_contents', true);
    assign(['chapter_contents_outputs', 'chapter_contents_depth', 'chapter_contents_highlight', 'chapter_contents_image'], eq('chapter_contents', true));
    active.chapter_contents_image_position = all(eq('chapter_contents', true), exists('chapter_contents_image'));
    active.contents_image_position = exists('contents_image');
    active.chapter_start_variant = one('chapter_start_mode', ['roadmap', 'chapter-contents', 'both']);
    for (const prefix of ['chapter_start', 'presentation_contents']) {
        active[prefix + '_layout'] = eq(prefix + '_mode', 'both');
        active[prefix + '_highlight'] = one(prefix + '_mode', ['roadmap', 'both']);
        for (const [key, mode] of [['roadmap', 'roadmap'], ['chapter_contents', 'chapter-contents']]) {
            const heading = prefix + '_' + key + '_heading';
            // Lecture headings also provide defaults for individually placed lists.
            active[heading] = prefix === 'chapter_start' ? exists(heading) : one(prefix + '_mode', [mode, 'both']);
        }
    }
    const media = ['image', 'video', 'diagram'];
    const content = {};
    for (const p of schema.properties) {
        if (/^(?:presentation_|document_)?media_|^lightbox$/.test(p.key))
            content[p.key] = p.key === 'lightbox' ? ['image', 'diagram'] : media;
        if (/^code_/.test(p.key))
            content[p.key] = ['code'];
        if (/^drawio_/.test(p.key))
            content[p.key] = ['diagram'];
        if (p.key.startsWith('background_video_'))
            content[p.key] = ['video'];
        if (p.key === 'video_loop')
            content[p.key] = ['video'];
    }
    // These scopes are deliberate defaults, never ordinary parent inheritance.
    const scopes = { title_slide_style: ['design-profile'], slide_variant: ['publication', 'design-profile'], date_format: ['publication', 'design-profile'], footer_left: ['publication', 'design-profile'], footer_center: ['publication', 'design-profile'], footer_right: ['publication', 'design-profile'], transition: ['publication', 'design-profile'], auto_animate: ['publication', 'design-profile'], font_scale: ['publication', 'design-profile'],
        document_columns: ['publication', 'design-profile'], document_heading_numbering: ['publication', 'design-profile'], bibliography_enabled: ['publication', 'design-profile'], bibliography_style: ['publication', 'design-profile'],
        bibliography_style_custom: ['publication', 'design-profile'], citation_style: ['publication', 'design-profile'], slide_bibliography: ['publication', 'design-profile'],
        slide_bibliography_style: ['publication', 'design-profile'], numbering: ['publication', 'design-profile'], chapter_heading: ['chapter'], repeat_chapter_heading: ['chapter'],
        chapter_contents: ['publication', 'design-profile'], chapter_contents_outputs: ['publication', 'design-profile'], chapter_contents_depth: ['publication', 'design-profile'],
        chapter_contents_highlight: ['publication', 'design-profile'], chapter_contents_image: ['publication', 'design-profile'], chapter_contents_image_position: ['publication', 'design-profile'],
        chapter_start_mode: ['publication', 'design-profile'], chapter_start_variant: ['publication', 'design-profile'], chapter_start_layout: ['publication', 'design-profile'], chapter_start_highlight: ['publication', 'design-profile'],
        chapter_start_roadmap_heading: ['publication', 'design-profile'], chapter_start_chapter_contents_heading: ['publication', 'design-profile'] };
    for (const p of schema.properties) {
        const targets = p.export.target === 'shared' ? ['presentation', 'document'] : [p.export.target];
        const defaultValue = p.key === 'view' ? { kind: 'by-node-kind', values: { table: 'table-plain' }, otherwise: 'plain' } : Object.hasOwn(fallback, p.key) ? { kind: 'value', value: fallback[p.key] } : p.type === 'checkbox' ? { kind: 'value', value: false } : { kind: 'unset' };
        p.authoring = { status: p.key === 'block_type' ? 'derived' : p.deprecated ? 'retired' : 'implemented', targets,
            activation: active[p.key] ?? { always: true }, contentKinds: content[p.key] ?? [], defaultScopes: scopes[p.key] ?? [],
            defaults: { initial: 'tag.defaults plus explicit graph-scoped start preferences; write missing values only', native: p.nativeDefaultChoice ?? null, effective: defaultValue },
            presence: { empty: 'missing-on-native-host', inherit: p.choices?.some(c => c.key === 'inherit') ?? false, exclusiveChoices: p.exclusiveChoices ?? [] },
            assignment: /^(margin|padding)(_|$)/.test(p.key) ? { kind: 'spacing', box: p.key.split('_')[0], component: p.key.split('_')[1] ?? 'shorthand' } : { kind: 'typed-field', path: p.export.path },
            units: p.type === 'number' ? p.key.endsWith('_interval') || p.key === 'animation_duration' || p.key === 'drawio_duration' ? 'milliseconds' : p.key === 'layout_position' ? 'percent' : 'number' : p.validation === 'length' ? 'target-qualified-length' : 'not-applicable' };
    }
    const asset = schema.properties.find(p => p.key === 'asset_mode');
    asset.ui.help = 'Choose how committed resources are materialized. Copy uses verified files; Symlink and Hybrid link only to Lecturer-owned immutable digest objects. Auto uses verified cache links or falls back to Copy. Mutable checkout links are forbidden.';
    const modes = { copy: 'Copy verified immutable bytes into this generation as regular files.', symlink: 'Link only to Lecturer-owned immutable digest objects; fail if verified cache links are unavailable.', hybrid: 'Copy generated or transformed files and link reusable immutable digest objects; fail if required links are unavailable.', auto: 'Use verified immutable-cache links when supported, otherwise copy. Record the effective mode and reason.' };
    for (const c of asset.choices)
        c.help = modes[c.key];
    asset.authoring.materialization = { contract: 'capability-materialization-v1', requestedValues: ['copy', 'symlink', 'hybrid', 'auto'], mutableSourceLinks: false, immutableCacheRequiredForLinks: true, explicitLinkFailure: 'IMMUTABLE_LINK_UNAVAILABLE' };
}

}, {}],
"config/source-schema.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extendSourceSchema = extendSourceSchema;
/** M1-02: minimal native bibliography records; not a reference-management app. */
function extendSourceSchema(schema) {
    const record = [], contributor = [];
    const add = (key, label, type, owner, path, extra = {}) => {
        const property = { key, label, type, cardinality: 'one', export: { target: 'shared', path: `source.${path}`, legacy: [] },
            ui: { group: 'Source records', order: 40, inline: false, hideWhenEmpty: true, help: `${label} for a bibliographic record. This is separate from lecture authors and quotation attribution.` }, ...extra };
        schema.properties.push(property);
        owner.push(key);
        return property;
    };
    const text = (name, label) => add(`source_${name}`, label, 'default', record, name);
    add('source_type', 'Source type', 'default', record, 'type', { choices: ['article', 'book', 'chapter', 'proceedings', 'webpage', 'misc'].map(key => ({ key, label: ({ proceedings: 'Proceedings paper', webpage: 'Web resource', misc: 'Miscellaneous item' })[key] ?? key[0].toUpperCase() + key.slice(1) })) });
    text('citation_key', 'Citation key');
    text('original_title', 'Original title');
    text('translated_title', 'Translated title');
    for (const [part, min, max] of [['year', 1, 9999], ['month', 1, 12], ['day', 1, 31]])
        add(`source_issued_${part}`, `Issued ${part}`, 'number', record, `issued.${part}`, { integer: true, min, max });
    add('source_accessed', 'Accessed date', 'date', record, 'accessed');
    for (const [key, label] of [['container', 'Container title'], ['publisher', 'Publisher'], ['volume', 'Volume'], ['issue', 'Issue'], ['pages', 'Pages'], ['edition', 'Edition'], ['doi', 'DOI'], ['isbn', 'ISBN']])
        text(key, label);
    add('source_url', 'Source URL', 'url', record, 'url');
    add('contributor_role', 'Contributor role', 'default', contributor, 'contributor.role', { choices: ['author', 'editor'].map(key => ({ key, label: key[0].toUpperCase() + key.slice(1) })) });
    for (const [key, label] of [['given', 'Given name'], ['family', 'Family name'], ['organization', 'Organization name']])
        add(`contributor_${key}`, label, 'default', contributor, `contributor.${key}`);
    schema.tags.push({ key: 'source', name: 'Source', parents: ['node'], contexts: [], properties: record, description: 'Bibliographic source with its native title and ordered Contributor children. No automatic web metadata acquisition.' }, { key: 'source-contributor', name: 'Source.Contributor', parents: ['node'], contexts: ['source'], properties: contributor, description: 'One ordered author or editor child of a Source. Use either family/given or a literal organization name.' });
}

}, {}],
"config/authoring-scope.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.restrictAuthoringScope = restrictAuthoringScope;
/** M1-06 active input boundary. Definitions and existing graph values survive. */
function restrictAuthoringScope(schema) {
    const retired = ['callout_kind', 'presentation_visibility', 'document_visibility', 'legacy_column_width', 'legacy_properties',
        // Replaced by Media size (unify-media-sizing); stored values are kept, not converted.
        'media_width', 'media_height', 'presentation_media_autoscale',
        // Presentation compatibility inputs and chapter overview (refine-content-ribbons); stored values are kept, not converted.
        'position', 'float_position', 'table_custom_classes', 'background_size',
        'chapter_contents', 'chapter_contents_outputs', 'chapter_contents_depth', 'chapter_contents_highlight',
        'chapter_contents_image', 'chapter_contents_image_position',
        // An image comes from the block that holds it (retire-image-text-fields); stored values are kept, not converted.
        'contents_image', 'contents_image_position'];
    for (const p of schema.properties)
        if (retired.includes(p.key)) {
            p.deprecated = true;
            p.retiredReason = 'Retired native Lecturer input; preserved for inspection, never evaluated by the new export.';
        }
    // Retire only the native tag links; keep the definition and authored values.
    for (const tag of schema.tags) {
        if (!tag.properties.includes('legacy_properties'))
            continue;
        tag.properties = tag.properties.filter(key => key !== 'legacy_properties');
        let retiredLink = schema.retiredAssociations.find(item => item.tag === tag.key);
        if (!retiredLink)
            schema.retiredAssociations.push(retiredLink = { tag: tag.key, properties: [] });
        if (!retiredLink.properties.includes('legacy_properties'))
            retiredLink.properties.push('legacy_properties');
    }
    schema.version = Math.max(schema.version, 11);
    const lists = ['apps', 'plugins', 'plugins_add', 'plugins_remove', 'runtimes', 'runtimes_add', 'runtimes_remove'];
    for (const p of schema.properties)
        if (lists.includes(p.key)) {
            p.validation = 'json-artifact-list';
            p.ui.help = 'JSON array of exact Lecturer artifact IDs, for example ["revealjs"]. [] explicitly selects an empty list; clearing the property follows defaults. Add/remove lists modify that selection; removal wins conflicts with a diagnostic.';
        }
    schema.properties.find(p => p.key === 'default_slide_layout').export.target = 'presentation';
    schema.authoring.retiredInputPolicy = { fields: retired, types: schema.tags.filter(t => t.legacy).map(t => t.key), unknown: 'diagnose; never guess a legacy mapping', aliases: 'historical metadata only; the migrated exporter does not evaluate text-property aliases', preservation: 'no automatic value conversion, property deletion, tag deletion or graph cleanup' };
}

}, {}],
"config/styles.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * EDITOR STYLES - keyed by stable tag key, never by visible prefix or title.
 * Parents are applied before children; priority resolves multi-tag conflicts.
 * frame: CSS declarations on this block's outline container (includes children).
 * label: a non-interactive CSS badge; false disables it for this rule.
 * variants: conditional overrides using canonical property / choice keys.
 * Conditions: equals, includes, exists, gt, gte, lt, lte; combine with all / any.
 * No arbitrary graph content is interpolated into CSS.
 */
const tone_icons_js_1 = require("./tone-icons.js");
exports.default = {
    version: 3,
    appearance: {
        views: {
            plain: { label: 'Text', frame: { background: 'transparent', 'border-inline-start-width': '0' } },
            card: { label: 'Card', frame: { border: '1px solid var(--ls-border-color, #8795a4)', 'border-radius': '8px' } },
            callout: { label: 'Callout', frame: { 'border-inline-start-width': '4px' } },
            statement: { label: 'Statement', frame: { 'border-inline-start-width': '4px' } },
            hero: { label: 'Hero', frame: { 'border-top': '2px solid var(--ls-link-text-color, #397ca2)' } }
        },
        tones: {
            ...Object.fromEntries(['tip', 'question', 'exercise', 'solution', 'definition', 'example', 'summary'].map(key => [key, {
                    suffix: key[0].toUpperCase() + key.slice(1), frame: { 'border-inline-start-color': tone_icons_js_1.TONE_ICONS[key].color }
                }])),
            neutral: { frame: { 'border-inline-start-color': 'var(--ls-border-color, #8795a4)' } },
            info: { suffix: 'Information', frame: { 'border-inline-start-color': 'var(--ll-info, #2879aa)' } },
            success: { suffix: 'Success', frame: { 'border-inline-start-color': 'var(--ll-success, #36865a)' } },
            warning: { suffix: 'Warning', frame: { 'border-inline-start-color': 'var(--ll-warning, #ae7315)' } },
            danger: { suffix: 'Danger', frame: { 'border-inline-start-color': 'var(--ll-danger, #b54d4d)' } },
            important: { suffix: 'Important', frame: { 'border-inline-start-color': 'var(--ll-important, #9264a4)' } }
        }
    },
    visibility: {
        presentation: { suffix: 'Presentation only' },
        document: { suffix: 'Document only' },
        hidden: { suffix: 'Hidden from output', frame: { 'border-style': 'dashed' } }
    },
    defaults: {
        frame: { 'box-sizing': 'border-box' },
        labelStyle: { 'font-size': '0.65rem', 'font-weight': '650', 'letter-spacing': '0.07em', 'text-transform': 'uppercase', 'line-height': '1.8', 'pointer-events': 'none', 'user-select': 'none', 'display': 'block', 'opacity': '0.75', 'margin-bottom': '0.35rem' }
    },
    tags: {
        publication: { priority: 10, label: 'Lecture', frame: { 'border-top': '2px solid var(--ls-link-text-color, #397ca2)', 'padding-top': '0.55rem', 'margin-top': '0.7rem' } },
        'publication-group': { priority: 10, label: 'Lecture group', frame: { 'border-inline-start': '3px double var(--ls-link-text-color, #397ca2)', 'padding-inline-start': '0.7rem' } },
        chapter: { priority: 20, label: 'Chapter', frame: { 'border-top': '1px solid var(--ls-border-color, #8795a4)', 'padding-top': '0.65rem', 'margin-top': '1rem' } },
        slide: {
            priority: 30, label: 'Slide',
            frame: { 'border': '1px solid var(--ls-border-color, #8795a4)', 'border-inline-start': '4px solid var(--ls-link-text-color, #397ca2)', 'border-radius': '8px', 'padding': '0.75rem', 'margin-top': '0.6rem', 'margin-bottom': '0.6rem', 'background': 'var(--ls-primary-background-color, transparent)' },
            variants: [
                { when: { property: 'slide_type', equals: 'title' }, label: 'Title slide', frame: { 'border-top': '3px solid var(--ls-link-text-color, #397ca2)' } },
                { when: { property: 'slide_layout', equals: 'columns' }, label: 'Slide / columns' },
                { when: { property: 'presentation_visibility', equals: 'hide' }, frame: { 'border-style': 'dashed' } }
            ]
        },
        block: { priority: 40, label: 'Text', frame: { 'border-inline-start': '3px solid var(--ls-border-color, #8795a4)', 'border-radius': '5px', 'padding': '0.6rem 0.75rem', 'margin-block': '0.45rem', 'background': 'var(--ls-secondary-background-color, rgba(127,127,127,0.06))' } },
        group: { priority: 50, label: 'Group', frame: { 'border-style': 'dashed' } },
        table: { priority: 50, label: 'Table', frame: { 'border-inline-start-style': 'double' } },
        contents: { priority: 50, label: 'Contents' },
        bibliography: { priority: 50, label: 'Bibliography' },
        quote: { priority: 50, label: 'Quotation', frame: { 'border-inline-start-color': 'var(--ls-secondary-text-color, #8795a4)' } },
        'output-note': { priority: 50, label: 'Output note', frame: { 'border': '1px dashed var(--ls-border-color, #8795a4)' } },
        'browser-pane': { priority: 50, label: 'Browser pane / export metadata', frame: { 'border-inline-start-color': 'var(--ls-link-text-color, #397ca2)' } },
        'app-component': { priority: 50, label: 'App Component', frame: { 'border-inline-start-color': 'var(--ls-link-text-color, #397ca2)', 'border-inline-start-style': 'double' } },
        'design-profile': { priority: 50, label: 'Design profile', frame: { 'border-inline-start': '3px solid var(--ls-border-color, #8795a4)', 'padding-inline-start': '0.7rem' } }
    }
};

}, {"./tone-icons.js":"config/tone-icons.js"}],
"src/installer.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchemaInstaller = void 0;
exports.installableSchema = installableSchema;
const default_settings_js_1 = require("./default-settings.js");
const authoring_defaults_js_1 = require("./authoring-defaults.js");
const property_display_js_1 = require("./property-display.js");
const choices_js_1 = require("./choices.js");
const errors_js_1 = require("./errors.js");
const model_js_1 = require("./model.js");
const api_js_1 = require("./api.js");
const INSTALL_PHASES = [
    'Check the graph and existing schema',
    'Define tags and properties',
    'Apply labels and display settings',
    'Link tags and fields',
    'Configure choices and allowed tags',
    'Apply defaults and retire old field links',
    'Verify the stored schema'
];
/** Stored blocks by UUID in batches; a gateway without a batch read is asked per UUID. */
async function storedBlocks(gateway, uuids) {
    if (!uuids.length)
        return new Map();
    const rows = gateway.blocks ? await gateway.blocks(uuids) : await Promise.all(uuids.map(uuid => gateway.byUuid(uuid)));
    return new Map(rows.filter(Boolean).map(node => [(0, model_js_1.entityUuid)(node), node]));
}
// Keep retired identities available to readers and diagnostics only.
function installableSchema(schema) {
    if (schema.version < 27)
        return schema;
    const removed = new Set(['callout', 'exercise', 'question']);
    const tags = schema.tags.filter(t => !removed.has(t.key));
    const properties = schema.properties.filter(p => p.key !== 'callout_kind').map(p => {
        if (p.key === 'block_type')
            return { ...p, choices: p.choices.filter(c => !removed.has(c.key)) };
        if (/^(presentation_|document_)?(view|tone)$/.test(p.key))
            return { ...p, choices: p.choices.filter(c => !c.legacy) };
        return p;
    });
    const retiredAssociations = schema.retiredAssociations?.filter(item => !removed.has(item.tag));
    return { ...schema, tags, properties, retiredAssociations };
}
/** Engine is UI-independent and tested with an in-memory gateway. */
class SchemaInstaller {
    constructor(gateway, schema, store, progress = () => { }, { setupGateway = gateway, fingerprint = null } = {}) {
        Object.assign(this, { gateway, schemaForReading: schema, setupGateway, schema: installableSchema(schema), store, progress, fingerprint });
        this.busy = false;
        this.epoch = 0;
    }
    graphChanged() { this.epoch++; }
    async session() { return new api_js_1.GraphSession(this.gateway, await this.gateway.requireDb(), this.epoch, () => this.epoch); }
    async exclusive(fn) {
        if (this.busy)
            throw new Error('Another Lecturer operation is running.');
        this.busy = true;
        try {
            return await fn();
        }
        finally {
            this.busy = false;
        }
    }
    async inventory(schema = this.schemaForReading, gateway = this.gateway) {
        const epoch = this.epoch, graph = await gateway.graphToken();
        const tags = new Map(), properties = new Map(), choices = new Map();
        const definitions = await gateway.schemaDefinitions(schema.tags.map(t => t.uuid), schema.properties.map(p => p.apiKey));
        const requestedTags = new Set(schema.tags.map(t => t.uuid));
        const requestedProperties = new Set(schema.properties.map(p => `plugin.property.${model_js_1.PLUGIN_ID}/${p.apiKey}`));
        const tagsByUuid = new Map(), propertiesByIdent = new Map();
        for (const tag of definitions.tags) {
            const uuid = (0, model_js_1.entityUuid)(tag);
            if (!requestedTags.has(uuid))
                throw new Error('Unexpected tag identity in schema inventory.');
            if (tagsByUuid.has(uuid))
                throw new Error(`Duplicate tag identity: ${uuid}`);
            tagsByUuid.set(uuid, tag);
        }
        for (const property of definitions.properties) {
            const ident = (0, model_js_1.entityIdent)(property);
            if (!requestedProperties.has(ident))
                throw new Error('Unexpected property identity in schema inventory.');
            if (propertiesByIdent.has(ident))
                throw new Error(`Duplicate property identity: ${ident}`);
            propertiesByIdent.set(ident, property);
        }
        for (const spec of schema.tags) {
            const tag = tagsByUuid.get(spec.uuid);
            if (!tag)
                continue;
            (0, model_js_1.assertOwned)(tag, 'class');
            if (!Number.isSafeInteger((0, model_js_1.entityId)(tag)) || (0, model_js_1.entityId)(tag) <= 0)
                throw new Error(`Invalid tag entity ID: ${spec.name}`);
            tags.set(spec.key, tag);
        }
        for (const spec of schema.properties) {
            const property = propertiesByIdent.get(`plugin.property.${model_js_1.PLUGIN_ID}/${spec.apiKey}`);
            if (!property)
                continue;
            (0, model_js_1.assertOwned)(property, 'property');
            if (!(0, model_js_1.entityUuid)(property) || !Number.isSafeInteger((0, model_js_1.entityId)(property)) || (0, model_js_1.entityId)(property) <= 0)
                throw new Error(`Invalid property identity: ${spec.key}`);
            properties.set(spec.key, { ...property, apiKey: spec.apiKey });
        }
        // Include all registered choices, including user additions and custom names.
        const propertyIds = new Set([...properties.values()].map(model_js_1.entityId));
        for (const choice of await gateway.choicesForProperties([...propertyIds])) {
            if (!(0, model_js_1.referenceIds)((0, model_js_1.attr)(choice, 'block/closed-value-property')).some(id => propertyIds.has(id)) || !(0, model_js_1.entityUuid)(choice))
                throw new Error('Unresolved closed-value identity in schema inventory.');
            choices.set((0, model_js_1.entityUuid)(choice), choice);
        }
        if (epoch !== this.epoch || graph !== await gateway.graphToken())
            throw new Error('Graph changed while reading schema inventory.');
        return { tags, properties, choices };
    }
    async plan(prefix, options = {}, session) {
        const gateway = this.setupGateway;
        const { resetNames = false } = options;
        prefix = (0, model_js_1.normalizePrefix)(prefix);
        session ?? (session = await this.session());
        this.progress('Preflight: checking database query inputs (read-only).');
        await gateway.checkQueryContract();
        await session.check();
        const old = this.store.get(session.token) ?? {};
        const inv = await this.inventory(this.schema, gateway), allTags = await gateway.allTags(), allProperties = await gateway.allProperties();
        const changes = [], conflicts = [], notes = [], conflictDetails = [], noteDetails = [];
        // Strings remain the full report; details let Setup phrase a concise summary.
        const conflict = (kind, title, message) => { conflicts.push(message); conflictDetails.push({ kind, title }); };
        const note = (kind, title, message) => { notes.push(message); noteDetails.push({ kind, title }); };
        // One batch read for every reserved UUID that the inventory did not find.
        const unknown = [...this.schema.tags.filter(t => !inv.tags.has(t.key)).map(t => t.uuid),
            ...this.schema.properties.flatMap(p => (p.choices ?? []).filter(c => !inv.choices.has(c.uuid)).map(c => c.uuid))];
        const stored = await storedBlocks(gateway, unknown);
        for (const t of this.schema.tags) {
            const existing = inv.tags.get(t.key), desired = prefix + t.name;
            if (!existing && stored.get(t.uuid))
                conflict('uuid-occupied', desired, `Reserved tag UUID is occupied by a non-tag node: ${t.key}`);
            const currentTitle = (0, model_js_1.entityTitle)(existing);
            const lastTitle = old.tagNames?.[t.key];
            // Temporary upgrade for graphs opened without their original Setup checkpoint.
            const previousName = { publication: 'Publication', 'publication-group': 'PublicationGroup' }[t.key];
            const shippedTitle = previousName && currentTitle === (old.prefix ?? prefix) + previousName;
            const managedTitle = !existing || currentTitle === lastTitle || currentTitle === desired || shippedTitle;
            const rename = existing && currentTitle !== desired && (resetNames || managedTitle);
            if (!existing || rename) {
                if (allTags.some(other => (0, model_js_1.entityTitle)(other).toLowerCase() === desired.toLowerCase() && (0, model_js_1.entityUuid)(other) !== t.uuid))
                    conflict('tag-title-taken', desired, `Tag title already exists: ${desired}`);
                else
                    changes.push({ action: existing ? 'rename-tag' : 'create-tag', key: t.key, title: desired, from: currentTitle });
            }
            else if (existing && !managedTitle)
                note('tag-title-kept', currentTitle, `Preserve custom title: ${currentTitle}. Select Reset custom tag names to rename it.`);
        }
        for (const p of this.schema.properties) {
            const existing = inv.properties.get(p.key);
            if (!existing)
                changes.push({ action: 'create-property', key: p.key, title: p.label });
            else if ((0, model_js_1.propertyType)(existing) !== p.type || (0, model_js_1.propertyCardinality)(existing) !== p.cardinality)
                conflict('property-shape', p.label, `Property ${p.label}: expected ${p.type}/${p.cardinality}; found ${(0, model_js_1.propertyType)(existing)}/${(0, model_js_1.propertyCardinality)(existing) ?? 'unknown'}. Explicit migration required.`);
            if (existing) {
                const decision = (0, property_display_js_1.labelDecision)(p, existing, old.propertyNames?.[p.key], allProperties);
                if (decision.action === 'rename')
                    changes.push({ action: 'rename-property', key: p.key, title: `${decision.from} -> ${decision.title}` });
                if (decision.action === 'conflict')
                    note('field-label-kept', p.label, `Property label collision: ${p.label}. Current label retained; no entities are merged.`);
                if (decision.action === 'preserve')
                    note('field-label-kept', decision.title, `Preserve custom property label: ${decision.title}.`);
                if ((0, property_display_js_1.emptyVisibilityDecision)(p, existing, old.propertyUi?.[p.key], options).action === 'set')
                    changes.push({ action: 'configure-empty-display', key: p.key, title: p.label });
            }
            if (existing && p.nodeTags?.length) {
                const actual = (0, model_js_1.referenceIds)((0, model_js_1.attr)(existing, 'logseq.property/classes')).sort((a, b) => a - b);
                const desired = p.nodeTags.map(k => (0, model_js_1.entityId)(inv.tags.get(k))).sort((a, b) => a - b);
                if (actual.length && (desired.some(x => !Number.isInteger(x)) || actual.join(',') !== desired.join(',')))
                    conflict('node-restriction', p.label, `Node restriction differs for ${p.label}; explicit migration required.`);
            }
            for (const c of p.choices ?? []) {
                const found = inv.choices.get(c.uuid);
                if (found) {
                    try {
                        (0, choices_js_1.checkChoiceNode)(found, existing, c);
                    }
                    catch (error) {
                        conflict('choice', p.label, (0, errors_js_1.errorText)(error));
                    }
                    if ((0, model_js_1.attr)(found, choices_js_1.CHOICE_ORIGIN) == null)
                        changes.push({ action: 'prepare-choice', key: p.key, title: `${p.label} / ${c.label} (required provenance)`, uuid: c.uuid });
                }
                if (!found) {
                    const orphan = stored.get(c.uuid) ?? null;
                    if (orphan) {
                        try {
                            if (!existing)
                                throw new Error(`Choice UUID belongs to another location: ${p.label} / ${c.label}`);
                            (0, choices_js_1.checkChoiceNode)(orphan, existing, c);
                        }
                        catch (error) {
                            conflict('choice', p.label, (0, errors_js_1.errorText)(error));
                        }
                        if (existing && (0, model_js_1.attr)(orphan, choices_js_1.CHOICE_ORIGIN) == null)
                            changes.push({ action: 'prepare-choice', key: p.key, title: `${p.label} / ${c.label} (required provenance)`, uuid: c.uuid });
                    }
                    const duplicate = [...inv.choices.values()].find(x => (0, model_js_1.referenceIds)((0, model_js_1.attr)(x, 'block/closed-value-property'))[0] === (0, model_js_1.entityId)(existing) && (0, model_js_1.entityTitle)(x).toLowerCase() === c.label.toLowerCase());
                    if (duplicate)
                        conflict('choice', p.label, `Choice '${c.label}' already exists with a different identity in ${p.label}; no automatic adoption.`);
                    changes.push({ action: 'create-choice', key: p.key, title: c.label, uuid: c.uuid });
                }
            }
        }
        for (const t of this.schema.tags) {
            const current = inv.tags.get(t.key);
            const parents = (0, model_js_1.referenceIds)((0, model_js_1.attr)(current, 'logseq.property.class/extends'));
            const fields = (0, model_js_1.referenceIds)((0, model_js_1.attr)(current, 'logseq.property.class/properties'));
            for (const parent of t.parents)
                if (!parents.includes((0, model_js_1.entityId)(inv.tags.get(parent))))
                    changes.push({ action: 'add-parent', key: t.key, title: `${prefix}${t.name} -> ${prefix}${this.schema.tags.find(x => x.key === parent).name}` });
            for (const key of t.properties)
                if (!fields.includes((0, model_js_1.entityId)(inv.properties.get(key))))
                    changes.push({ action: 'add-tag-property', key: t.key, title: `${prefix}${t.name} -> ${this.schema.properties.find(p => p.key === key).label}` });
        }
        for (const item of this.schema.retiredAssociations ?? []) {
            const fields = (0, model_js_1.referenceIds)((0, model_js_1.attr)(inv.tags.get(item.tag), 'logseq.property.class/properties'));
            for (const key of item.properties)
                if (fields.includes((0, model_js_1.entityId)(inv.properties.get(key))))
                    changes.push({ action: 'retire-tag-field', key: item.tag, title: `${item.tag} -> ${key} (values and definition retained)` });
        }
        await session.check();
        return { prefix, token: session.token, changes, conflicts, notes, conflictDetails, noteDetails, inventory: inv, old };
    }
    async preview(prefix, options = {}) {
        return this.exclusive(async () => this.plan(prefix, options));
    }
    async verifyStored(session) {
        session ?? (session = await this.session());
        const inventory = await this.inventory(this.schema, this.setupGateway);
        const { tags, properties, choices } = inventory;
        const problems = [], warnings = [];
        let fieldCount = 0, parentCount = 0, choiceCount = 0;
        for (const t of this.schema.tags) {
            const actual = tags.get(t.key);
            if (!actual) {
                problems.push(`Missing tag: ${t.name}`);
                continue;
            }
            const fields = (0, model_js_1.referenceIds)((0, model_js_1.attr)(actual, 'logseq.property.class/properties'));
            const parents = (0, model_js_1.referenceIds)((0, model_js_1.attr)(actual, 'logseq.property.class/extends'));
            let matches = 0;
            for (const key of t.properties) {
                if (fields.includes((0, model_js_1.entityId)(properties.get(key)))) {
                    matches++;
                    fieldCount++;
                }
                else
                    problems.push(`Missing tag-property assignment: ${(0, model_js_1.entityTitle)(actual)} -> ${this.schema.properties.find(p => p.key === key).label}`);
            }
            for (const key of t.parents) {
                if (parents.includes((0, model_js_1.entityId)(tags.get(key))))
                    parentCount++;
                else
                    problems.push(`Missing Extends assignment: ${(0, model_js_1.entityTitle)(actual)} -> ${key}`);
            }
            this.progress(`Verified #${(0, model_js_1.entityTitle)(actual)}: ${matches}/${t.properties.length} direct tag properties.`);
        }
        for (const p of this.schema.properties) {
            const actual = properties.get(p.key);
            if (!actual) {
                problems.push(`Missing property: ${p.label}`);
                continue;
            }
            if ((0, model_js_1.propertyType)(actual) !== p.type || (0, model_js_1.propertyCardinality)(actual) !== p.cardinality)
                problems.push(`Schema mismatch for property: ${p.label}`);
            if ((0, model_js_1.attr)(actual, 'logseq.property/hide?') === true)
                warnings.push(`Property may be hidden by its native visibility settings: ${p.label}`);
            for (const c of p.choices ?? []) {
                const node = choices.get(c.uuid);
                if (!node) {
                    problems.push(`Missing registered choice: ${p.label} / ${c.label}`);
                    continue;
                }
                try {
                    (0, choices_js_1.checkChoiceNode)(node, actual, c, { requireOrigin: true, requireLink: true });
                    choiceCount++;
                }
                catch (error) {
                    problems.push(`${p.label}: ${(0, errors_js_1.errorText)(error)}`);
                }
            }
            if (p.nativeDefaultChoice) {
                const pref = (0, default_settings_js_1.nativeDefaultOverride)(this.schema, this.store.get(session.token)?.authoringDefaults ?? {}, p);
                const actualDefault = (0, model_js_1.referenceIds)((0, model_js_1.attr)(actual, authoring_defaults_js_1.DEFAULT_CHOICE));
                if (pref.explicit) {
                    const wanted = pref.value === null ? [] : [(0, model_js_1.entityId)(choices.get(p.choices.find(c => c.key === pref.value).uuid))];
                    if (JSON.stringify(actualDefault) !== JSON.stringify(wanted))
                        problems.push(`Native default differs from configured start value: ${p.label}`);
                }
                else if (!actualDefault.length)
                    problems.push(`Missing native default: ${p.label}`);
            }
            if (p.nodeTags?.length) {
                const allowed = (0, model_js_1.referenceIds)((0, model_js_1.attr)(actual, 'logseq.property/classes'));
                if (p.nodeTags.some(key => !allowed.includes((0, model_js_1.entityId)(tags.get(key)))))
                    problems.push(`Missing Node restriction: ${p.label}`);
            }
        }
        await session.check();
        const counts = { tags: tags.size, properties: properties.size, choices: choiceCount, tagProperties: fieldCount, parents: parentCount };
        const expected = { tags: this.schema.tags.length, properties: this.schema.properties.length,
            choices: this.schema.properties.reduce((n, p) => n + (p.choices?.length ?? 0), 0),
            tagProperties: this.schema.tags.reduce((n, t) => n + t.properties.length, 0),
            parents: this.schema.tags.reduce((n, t) => n + t.parents.length, 0) };
        return { ok: problems.length === 0, problems, warnings, counts, expected, inventory };
    }
    async verify() {
        return this.exclusive(async () => {
            const session = await this.session();
            await this.setupGateway.checkQueryContract();
            const result = await this.verifyStored(session);
            const state = this.store.get(session.token) ?? {};
            // An interrupted operation stays visible until Install / update completes it.
            if (result.ok && this.fingerprint && !['installing', 'failed', 'uninstalling'].includes(state.phase)) {
                // Record the plugin-local Setup status basis; graph data is not written.
                await session.check();
                await this.store.set(session.token, { ...state, phase: 'installed', schemaFingerprint: this.fingerprint, verifiedAt: new Date().toISOString() });
            }
            return result;
        });
    }
    async install(prefix, { onProgress = () => { }, ...options } = {}) {
        return this.exclusive(async () => {
            const gateway = this.setupGateway;
            let session, state, lastStep = 'Open target DB graph';
            let completed = -1;
            const publishProgress = (detail = '') => onProgress({
                completed, total: INSTALL_PHASES.length, phase: INSTALL_PHASES[completed], detail
            });
            const beginPhase = detail => {
                completed++;
                publishProgress(detail);
            };
            const step = async (label, fn, write = false) => {
                lastStep = label;
                this.progress(label);
                publishProgress(label);
                try {
                    return await (write ? session.write(fn) : fn());
                }
                catch (error) {
                    throw (0, errors_js_1.contextualError)(`Installer step failed: ${label}`, error);
                }
            };
            try {
                beginPhase(lastStep);
                session = await this.session();
                const plan = await step('Preflight: read existing schema and check compatibility', () => this.plan(prefix, options, session));
                if (plan.conflicts.length)
                    throw new Error(`Preflight blocked:
${plan.conflicts.join('\n')}`);
                const snapshot = (0, model_js_1.mergeSnapshots)(plan.old.snapshot, this.schema);
                state = { ...plan.old, prefix: plan.prefix, snapshot, phase: 'installing', tagNames: { ...plan.old.tagNames }, propertyNames: { ...plan.old.propertyNames }, propertyUi: { ...plan.old.propertyUi }, nativeDefaults: { ...plan.old.nativeDefaults }, lastError: null };
                await this.store.set(session.token, state);
                const { tags, properties, choices } = plan.inventory;
                const createdProperties = new Set();
                beginPhase();
                for (const t of this.schema.tags) {
                    const change = plan.changes.find(c => c.key === t.key && ['create-tag', 'rename-tag'].includes(c.action));
                    if (!tags.has(t.key)) {
                        const created = await step(`Create #${plan.prefix}${t.name}`, () => gateway.createTag(plan.prefix + t.name, t.uuid), true);
                        if (!created || (0, model_js_1.entityUuid)(created) !== t.uuid)
                            throw new Error(`Logseq did not create the expected tag identity for ${t.name}.`);
                        (0, model_js_1.assertOwned)(created, 'class');
                        tags.set(t.key, created);
                    }
                    else if (change?.action === 'rename-tag') {
                        await step(`Rename ${change.from} to ${change.title}`, () => gateway.renameTag(tags.get(t.key), change.title), true);
                        const renamed = await gateway.tag(t.uuid);
                        if ((0, model_js_1.entityUuid)(renamed) !== t.uuid || (0, model_js_1.entityTitle)(renamed) !== change.title)
                            throw new Error('Tag rename read-back failed for ' + change.title);
                        tags.set(t.key, renamed);
                    }
                    else
                        this.progress(`Reuse #${(0, model_js_1.entityTitle)(tags.get(t.key))} (${t.uuid})`);
                    if (change || (0, model_js_1.entityTitle)(tags.get(t.key)) === plan.prefix + t.name)
                        state.tagNames[t.key] = plan.prefix + t.name;
                }
                // Define and attach fields before configuring choices. A later optional
                // schema failure must not leave every already-created tag fieldless.
                for (const p of this.schema.properties) {
                    if (!properties.has(p.key)) {
                        createdProperties.add(p.key);
                        const created = await step(`Create property: ${p.label} [${p.apiKey}]`, () => gateway.createProperty(p), true);
                        if (!created)
                            throw new Error(`Property creation failed: ${p.label}`);
                        (0, model_js_1.assertOwned)(created, 'property');
                        properties.set(p.key, { ...created, apiKey: p.apiKey });
                    }
                    else
                        this.progress(`Reuse property: ${p.label}`);
                }
                beginPhase();
                const propertyCatalogue = await gateway.allProperties();
                for (const p of this.schema.properties) {
                    let property = properties.get(p.key);
                    const decision = (0, property_display_js_1.labelDecision)(p, property, state.propertyNames[p.key], propertyCatalogue);
                    if (decision.action === 'rename') {
                        property = { ...await step(`Set property label: ${decision.from} -> ${decision.title}`, () => gateway.renameProperty(property, decision.title, { catalogue: propertyCatalogue }), true), apiKey: p.apiKey };
                        properties.set(p.key, property);
                        state.propertyNames[p.key] = p.label;
                        const index = propertyCatalogue.findIndex(item => (0, model_js_1.entityUuid)(item) === (0, model_js_1.entityUuid)(property));
                        if (index >= 0)
                            propertyCatalogue[index] = property;
                    }
                    else if (decision.action === 'none')
                        state.propertyNames[p.key] = p.label;
                    else if (decision.action === 'conflict')
                        this.progress(`WARNING: Label '${p.label}' is already in use; retaining '${(0, model_js_1.entityTitle)(property)}'. No entities merged.`);
                    const fresh = decision.action === 'rename';
                    const empty = (0, property_display_js_1.emptyVisibilityDecision)(p, property, state.propertyUi[p.key], { ...options, newProperty: createdProperties.has(p.key) });
                    if (empty.action === 'set') {
                        property = { ...await step(`Configure empty-field display: ${p.label}`, () => gateway.setHideEmpty(property, empty.value, { fresh }), true), apiKey: p.apiKey };
                        properties.set(p.key, property);
                        state.propertyUi[p.key] = empty.value;
                    }
                    else if (empty.action === 'none' && typeof empty.value === 'boolean')
                        state.propertyUi[p.key] = empty.value;
                }
                beginPhase();
                for (const t of this.schema.tags) {
                    const tag = tags.get(t.key);
                    const parentIds = (0, model_js_1.referenceIds)((0, model_js_1.attr)(tag, 'logseq.property.class/extends'));
                    const fieldIds = (0, model_js_1.referenceIds)((0, model_js_1.attr)(tag, 'logseq.property.class/properties'));
                    for (const parent of t.parents)
                        if (!parentIds.includes((0, model_js_1.entityId)(tags.get(parent)))) {
                            await step(`Attach parent: #${(0, model_js_1.entityTitle)(tag)} -> #${(0, model_js_1.entityTitle)(tags.get(parent))}`, () => gateway.addParent(tag, tags.get(parent)), true);
                        }
                    const missing = t.properties.filter(key => !fieldIds.includes((0, model_js_1.entityId)(properties.get(key))));
                    if (missing.length) {
                        await step(`Attach ${missing.length} field${missing.length === 1 ? '' : 's'}: #${(0, model_js_1.entityTitle)(tag)}`, () => gateway.addTagProperties(tag, missing.map(key => properties.get(key))), true);
                    }
                }
                beginPhase();
                const storedChoices = await storedBlocks(gateway, this.schema.properties.flatMap(p => (p.choices ?? []).map(c => c.uuid)).filter(uuid => !choices.has(uuid)));
                for (const p of this.schema.properties) {
                    const property = properties.get(p.key), configuredChoices = [];
                    for (const c of p.choices ?? []) {
                        let node = choices.get(c.uuid) ?? storedChoices.get(c.uuid) ?? null;
                        if (!node)
                            node = await step(`Create choice: ${p.label} / ${c.label}`, () => gateway.createChoice(property, c), true);
                        else
                            this.progress(`Reuse choice: ${p.label} / ${(0, model_js_1.entityTitle)(node)} (${c.uuid})`);
                        // Rename only shipped labels explicitly listed in the schema; no re-keying.
                        if (c.previousLabels?.includes((0, model_js_1.entityTitle)(node)) && (0, model_js_1.entityTitle)(node) !== c.label) {
                            const siblings = await gateway.choices(property);
                            if (siblings.some(x => (0, model_js_1.entityUuid)(x) !== c.uuid && (0, model_js_1.entityTitle)(x).toLowerCase() === c.label.toLowerCase())) {
                                this.progress(`WARNING: Choice label '${c.label}' is in use. Preserved '${(0, model_js_1.entityTitle)(node)}'.`);
                            }
                            else {
                                await step(`Rename choice label: ${p.label} / ${(0, model_js_1.entityTitle)(node)} -> ${c.label}`, () => gateway.renameTag(node, c.label), true);
                                node = await gateway.byUuid(c.uuid);
                                if (!node || (0, model_js_1.entityTitle)(node) !== c.label)
                                    throw new Error(`Choice label read-back failed: ${p.label} / ${c.label}`);
                                (0, choices_js_1.checkChoiceNode)(node, property, c);
                            }
                        }
                        configuredChoices.push(node);
                    }
                    if (configuredChoices.length)
                        await step(`Prepare and verify ${configuredChoices.length} choices: ${p.label}`, () => gateway.registerChoices(property, configuredChoices, p), true);
                    if (p.nodeTags?.length && !(0, model_js_1.referenceIds)((0, model_js_1.attr)(property, 'logseq.property/classes')).length) {
                        await step(`Set allowed Node tags: ${p.label}`, () => gateway.restrictNodeTags(property, p.nodeTags.map(k => tags.get(k))), true);
                    }
                }
                beginPhase();
                // Native defaults are single choices. Multi-select outputs are initialized
                // by the narrow authoring hook when a Lecture tag is newly applied.
                for (const p of this.schema.properties.filter(p => p.nativeDefaultChoice)) {
                    const read = await storedBlocks(gateway, (p.choices ?? []).map(c => c.uuid));
                    for (const c of p.choices ?? [])
                        choices.set(c.uuid, read.get(c.uuid) ?? null);
                    const pref = (0, default_settings_js_1.nativeDefaultOverride)(this.schema, state.authoringDefaults ?? {}, p);
                    if (pref.explicit) {
                        await step(`Configure explicit native start value: ${p.label}`, () => (0, default_settings_js_1.setExplicitNativeDefault)(gateway, session, properties.get(p.key), p, pref.value, { tags, properties, choices }));
                        continue;
                    }
                    const result = await step(`Configure native default: ${p.label}`, () => (0, authoring_defaults_js_1.configureNativeDefault)(gateway, p, properties.get(p.key), { tags, properties, choices }, state.nativeDefaults[p.key]), true);
                    if (result.status === 'preserved')
                        this.progress(result.message);
                    else
                        state.nativeDefaults[p.key] = result.key;
                }
                // Deliberate schema-v2 retirement of two managed UI associations only.
                // Node values are not changed; migration is a separate previewed action.
                for (const item of this.schema.retiredAssociations ?? []) {
                    const tag = await gateway.tag(this.schema.tags.find(t => t.key === item.tag).uuid);
                    const raw = await gateway.pull((0, model_js_1.entityId)(tag));
                    for (const key of item.properties)
                        if ((0, model_js_1.referenceIds)((0, model_js_1.attr)(raw, 'logseq.property.class/properties')).includes((0, model_js_1.entityId)(properties.get(key)))) {
                            await step(`Retire legacy tag field: ${item.tag} -> ${key} (data retained)`, () => gateway.removeTagProperty(tag, properties.get(key)), true);
                        }
                }
                beginPhase();
                const verification = await step('Verify stored schema: reread tag-property, parent and choice relationships', () => this.verifyStored(session));
                if (!verification.ok)
                    throw new Error(`Stored schema verification failed; installation is NOT complete.
${verification.problems.join('\n')}`);
                for (const warning of verification.warnings)
                    this.progress(`WARNING: ${warning}`);
                state.phase = 'installed';
                state.installedAt = new Date().toISOString();
                state.lastStep = 'Stored schema verified';
                state.verifiedCounts = verification.counts;
                if (this.fingerprint) {
                    state.schemaFingerprint = this.fingerprint;
                    state.verifiedAt = state.installedAt;
                }
                await session.check();
                await this.store.set(session.token, state);
                return { ...plan, state, verification, inventory: verification.inventory };
            }
            catch (error) {
                if (state && session) {
                    state.phase = 'failed';
                    state.lastStep = lastStep;
                    state.lastError = (0, errors_js_1.errorText)(error);
                    state.failedAt = new Date().toISOString();
                    try {
                        await this.store.set(session.token, state);
                    }
                    catch (storeError) {
                        this.progress(`Could not save failure checkpoint: ${(0, errors_js_1.errorText)(storeError)}`);
                    }
                }
                this.progress(`INSTALLATION FAILED. Last step: ${lastStep}. Existing graph data was not rolled back. Run Preview changes in the same graph before retrying.`);
                throw error;
            }
        });
    }
    /** Display-only recovery: no tag, choice, content or default initialization. */
    async configureEmptyDisplay() {
        return this.exclusive(async () => {
            const session = await this.session();
            let verified = 0, sent = 0, lastProperty = '', total = 0;
            const state = this.store.get(session.token) ?? {};
            const validate = (actual, expected) => {
                if (!actual || (0, model_js_1.entityUuid)(actual) !== (0, model_js_1.entityUuid)(expected) || (0, model_js_1.entityId)(actual) !== (0, model_js_1.entityId)(expected) || (0, model_js_1.entityIdent)(actual) !== (0, model_js_1.entityIdent)(expected))
                    throw new Error('Property identity changed; refresh before continuing.');
                (0, model_js_1.assertOwned)(actual, 'property');
                const spec = this.schema.properties.find(p => p.apiKey === expected.apiKey);
                if (!spec || (0, model_js_1.propertyType)(actual) !== spec.type || (0, model_js_1.propertyCardinality)(actual) !== spec.cardinality)
                    throw new Error('Property schema changed; run schema verification before continuing.');
            };
            try {
                this.progress('Native empty-field display: read current property definitions (no schema installation).');
                const definitions = await this.gateway.schemaDefinitions([], this.schema.properties.map(p => p.apiKey));
                await session.check();
                const byIdent = new Map();
                for (const p of definitions.properties) {
                    const ident = (0, model_js_1.entityIdent)(p);
                    if (byIdent.has(ident))
                        throw new Error('Duplicate property identity.');
                    byIdent.set(ident, p);
                }
                const properties = this.schema.properties.map(spec => { const entity = byIdent.get(`plugin.property.${model_js_1.PLUGIN_ID}/${spec.apiKey}`); if (!entity)
                    throw new Error(`Missing Lecturer property: ${spec.label}. Run Install / update first.`); const p = { ...entity, apiKey: spec.apiKey }; validate(p, p); return p; });
                total = properties.length;
                const pending = properties.filter(p => (0, model_js_1.attr)(p, property_display_js_1.HIDE_EMPTY) !== true);
                verified = total - pending.length;
                this.progress(`Native empty-field display: ${verified}/${total} already configured; ${pending.length} remaining.`);
                for (let start = 0; start < pending.length; start += 12) {
                    const batch = pending.slice(start, start + 12), ids = batch.map(model_js_1.entityId);
                    const current = new Map((await this.gateway.pullMany(ids)).map(p => [(0, model_js_1.entityId)(p), p]));
                    await session.check();
                    for (const property of batch) {
                        const actual = current.get((0, model_js_1.entityId)(property));
                        validate(actual, property);
                        lastProperty = (0, model_js_1.entityTitle)(actual);
                        if ((0, model_js_1.attr)(actual, property_display_js_1.HIDE_EMPTY) === true)
                            continue;
                        this.progress(`Native empty-field display: ${verified}/${total} verified; setting ${lastProperty}.`);
                        // The identity was checked in the bounded batch above. Writes remain
                        // sequential and guarded; an acknowledgement is never auto-retried.
                        await session.write(() => this.gateway.writeHideEmpty(actual, true));
                        sent++;
                    }
                    const after = new Map((await this.gateway.pullMany(ids)).map(p => [(0, model_js_1.entityId)(p), p]));
                    await session.check();
                    for (const property of batch) {
                        const actual = after.get((0, model_js_1.entityId)(property));
                        validate(actual, property);
                        if ((0, model_js_1.attr)(actual, property_display_js_1.HIDE_EMPTY) !== true)
                            throw new Error(`Native hide-empty verification failed: ${(0, model_js_1.entityTitle)(property)}.`);
                        verified++;
                    }
                    this.progress(`Native empty-field display: ${verified}/${total} verified.`);
                }
                const propertyUi = { ...state.propertyUi };
                for (const p of this.schema.properties)
                    propertyUi[p.key] = true;
                await session.check();
                await this.store.set(session.token, { ...this.store.get(session.token), propertyUi, emptyDisplay: { phase: 'complete', verified, total, sent, at: new Date().toISOString() } });
                return { verified, total, sent };
            }
            catch (error) {
                // A failed verification can follow a successful write. A later explicit
                // run reads actual graph state instead of replaying remembered writes.
                const message = `Native display stopped at ${lastProperty || 'preflight'}: ${verified}/${total} verified, ${sent} writes acknowledged. Earlier changes remain. Reload Logseq, then run Hide empty fields again; already configured fields will be skipped. ${(0, errors_js_1.errorText)(error)}`;
                if (session.epoch === this.epoch)
                    try {
                        await session.check();
                        await this.store.set(session.token, { ...this.store.get(session.token), emptyDisplay: { phase: 'failed', verified, total, sent, lastProperty, error: (0, errors_js_1.errorText)(error), at: new Date().toISOString() } });
                    }
                    catch { }
                this.progress(message);
                throw new Error(message);
            }
        });
    }
    async uninstallPlan(session) {
        session ?? (session = await this.session());
        const state = this.store.get(session.token) ?? {};
        const schema = (0, model_js_1.mergeSnapshots)(state.snapshot, this.schema);
        const inv = await this.inventory(schema);
        // Unexpected / user-added choices must not be silently deleted.
        const expectedChoices = new Set(schema.properties.flatMap(p => (p.choices ?? []).map(c => c.uuid)));
        const unknownChoices = [...inv.choices.values()].filter(c => !expectedChoices.has((0, model_js_1.entityUuid)(c)));
        const managedChoices = [...inv.choices.values()].filter(c => expectedChoices.has((0, model_js_1.entityUuid)(c)));
        // Include unfinished choices left by an interrupted install.
        for (const uuid of expectedChoices)
            if (!inv.choices.has(uuid)) {
                const c = await this.gateway.byUuid(uuid);
                if (c && [...inv.properties.values()].some(p => (0, model_js_1.referenceIds)((0, model_js_1.attr)(c, 'block/parent')).includes((0, model_js_1.entityId)(p))))
                    managedChoices.push(c);
            }
        const entities = [...inv.tags.values(), ...inv.properties.values(), ...managedChoices];
        const owned = new Set(entities.map(model_js_1.entityId));
        const usage = await this.gateway.usage(entities, [...inv.properties.values()]);
        const blockers = unknownChoices.map(c => `Unmanaged choice on a Lecturer property: ${(0, model_js_1.entityTitle)(c)} (entity ${(0, model_js_1.entityId)(c)}).`);
        const accounted = new Set(entities.map(model_js_1.entityUuid));
        for (const uuid of state.removalEntities ?? [])
            if (!accounted.has(uuid) && await this.gateway.byUuid(uuid))
                blockers.push(`Residual entity from an interrupted removal: ${uuid}. Inspect it in Logseq; automatic permanent purging is not supported.`);
        for (const [source, attrName, target] of usage.incoming)
            if (!owned.has(source))
                blockers.push(`External reference / tag use: entity ${source}, ${(0, model_js_1.keyword)(attrName)}, target ${target}.`);
        for (const [source, attrName] of usage.values)
            if (!owned.has(source))
                blockers.push(`Property data still exists: entity ${source}, ${(0, model_js_1.keyword)(attrName)}.`);
        for (const [child, parent] of usage.children)
            if (!owned.has(child))
                blockers.push(`User content on a schema page: entity ${child}, parent/page ${parent}.`);
        await session.check();
        return { state, schema, inventory: inv, managedChoices, entities, blockers: [...new Set(blockers)], token: session.token };
    }
    async previewUninstall() { return this.exclusive(() => this.uninstallPlan()); }
    async uninstall(confirmation) {
        if (confirmation !== 'UNINSTALL')
            throw new Error('Type UNINSTALL to confirm permanent removal of unused schema definitions.');
        return this.exclusive(async () => {
            const session = await this.session();
            const plan = await this.uninstallPlan(session);
            if (plan.blockers.length)
                throw new Error(`Uninstall refused; no definitions were deleted:\n${plan.blockers.join('\n')}`);
            const { tags, properties } = plan.inventory;
            await this.store.set(session.token, { ...plan.state, snapshot: plan.schema, phase: 'uninstalling', removalEntities: plan.entities.map(model_js_1.entityUuid) });
            // All content/usage checks pass before the first write. No forced purge.
            for (const t of [...plan.schema.tags].reverse())
                if (tags.has(t.key)) {
                    for (const p of t.properties)
                        if (properties.has(p))
                            await session.write(() => this.gateway.removeTagProperty(tags.get(t.key), properties.get(p)));
                    for (const parent of t.parents)
                        if (tags.has(parent))
                            await session.write(() => this.gateway.removeParent(tags.get(t.key), tags.get(parent)));
                }
            for (const c of plan.managedChoices) {
                this.progress(`Remove unused choice: ${(0, model_js_1.entityTitle)(c)}`);
                await session.write(() => this.gateway.removeChoice(c));
            }
            for (const p of properties.values()) {
                this.progress(`Remove unused property: ${(0, model_js_1.entityTitle)(p)}`);
                await session.write(() => this.gateway.removeProperty(p));
            }
            for (const t of [...plan.schema.tags].reverse())
                if (tags.has(t.key)) {
                    this.progress(`Remove unused tag: ${(0, model_js_1.entityTitle)(tags.get(t.key))}`);
                    await session.write(() => this.gateway.removeTag(tags.get(t.key)));
                }
            await session.check();
            const remaining = [];
            for (const entity of plan.entities)
                if (await this.gateway.byUuid((0, model_js_1.entityUuid)(entity)))
                    remaining.push((0, model_js_1.entityUuid)(entity));
            if (remaining.length)
                throw new Error(`Logseq retained ${remaining.length} schema entity(s), possibly in its recycle mechanism. Removal is not complete; no automatic permanent purge was attempted. Review these UUIDs: ${remaining.join(', ')}`);
            await this.store.set(session.token, { prefix: plan.state.prefix ?? 'll.', phase: 'uninstalled', visibilityBackups: plan.state.visibilityBackups ?? [] });
            return plan;
        });
    }
}
exports.SchemaInstaller = SchemaInstaller;

}, {"./default-settings.js":"src/default-settings.js","./authoring-defaults.js":"src/authoring-defaults.js","./property-display.js":"src/property-display.js","./choices.js":"src/choices.js","./errors.js":"src/errors.js","./model.js":"src/model.js","./api.js":"src/api.js"}],
"src/setup-status.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_SETUP_OPTIONS = void 0;
exports.schemaFingerprint = schemaFingerprint;
exports.deriveSetupStatus = deriveSetupStatus;
exports.summarizePlan = summarizePlan;
exports.optionsDiffer = optionsDiffer;
/**
 * Setup status and preview summaries for the Install schema entry point.
 * Pure presentation logic: no host, DOM or graph access. The status reflects the
 * plugin-local installation checkpoint only; it is never a reading of the graph.
 */
const sha1_js_1 = require("./sha1.js");
exports.DEFAULT_SETUP_OPTIONS = Object.freeze({ prefix: 'll.', resetNames: false, hideEmpty: true });
const sorted = values => [...(values ?? [])].map(String).sort();
/** Digest of definitions that decide whether Install / update has work to do. Prefix and labels are excluded. */
function schemaFingerprint(schema) {
    const projection = {
        version: schema.version,
        tags: [...schema.tags].sort((a, b) => a.key.localeCompare(b.key)).map(t => ({
            key: t.key, uuid: t.uuid, parents: sorted(t.parents), properties: sorted(t.properties)
        })),
        properties: [...schema.properties].sort((a, b) => a.key.localeCompare(b.key)).map(p => ({
            key: p.key, apiKey: p.apiKey ?? null, type: p.type, cardinality: p.cardinality ?? null,
            choices: sorted((p.choices ?? []).map(c => c.uuid)), nodeTags: sorted(p.nodeTags),
            nativeDefaultChoice: p.nativeDefaultChoice ?? null
        })),
        retired: [...(schema.retiredAssociations ?? [])].map(r => ({ tag: r.tag, properties: sorted(r.properties) }))
            .sort((a, b) => a.tag.localeCompare(b.tag))
    };
    const digest = (0, sha1_js_1.sha1)(new TextEncoder().encode(JSON.stringify(projection)));
    return [...digest].map(b => b.toString(16).padStart(2, '0')).join('');
}
const STOPPED = new Set(['installing', 'failed', 'uninstalling']);
const latest = (...dates) => dates.filter(Boolean).sort().at(-1) ?? null;
/**
 * Derive the Setup status for one graph.
 * kind: unchecked | update | current | check | stopped
 * primary/secondary: { action:'review'|'verify', label } or null
 */
function deriveSetupStatus({ checkpoint, fingerprint, checkFailed = false, formatDate = iso => new Date(iso).toLocaleString() } = {}) {
    const status = baseStatus(checkpoint, fingerprint, formatDate);
    // A check in this session found problems: keep the status, offer the repair route.
    if (checkFailed && (status.kind === 'current' || status.kind === 'check')) {
        return { ...status, text: `${status.text} The last check found problems.`, primary: { action: 'review', label: 'Review changes' }, secondary: { action: 'verify', label: 'Check installation' } };
    }
    return status;
}
function baseStatus(checkpoint, fingerprint, formatDate) {
    const phase = checkpoint?.phase;
    if (STOPPED.has(phase)) {
        const step = phase === 'uninstalling' ? 'Remove unused schema' : (checkpoint.lastStep || 'an unknown step');
        return { kind: 'stopped', title: 'Installation stopped', lastStep: step, recordedAt: checkpoint.failedAt ?? null,
            text: `Stopped at: ${step}. Earlier changes may already be stored.`,
            primary: { action: 'review', label: 'Review changes' }, secondary: null };
    }
    if (phase !== 'installed') {
        return { kind: 'unchecked', title: 'Not checked on this device', recordedAt: null,
            text: 'This device has no installation record for this graph. It may already contain Lecturer tags from another device.',
            primary: { action: 'review', label: 'Review and install' }, secondary: null };
    }
    const recordedAt = latest(checkpoint.installedAt, checkpoint.verifiedAt);
    const when = recordedAt ? formatDate(recordedAt) : 'at an unknown time';
    if (!checkpoint.schemaFingerprint) {
        return { kind: 'check', title: 'Check needed', recordedAt,
            text: `Installed ${when} with an earlier plugin version. Check the installation once.`,
            primary: { action: 'verify', label: 'Check installation' }, secondary: { action: 'review', label: 'Review and update' } };
    }
    if (checkpoint.schemaFingerprint !== fingerprint) {
        return { kind: 'update', title: 'Update available', recordedAt,
            text: `Installed ${when}. This plugin version adds or changes tags and fields.`,
            primary: { action: 'review', label: 'Review and update' }, secondary: null };
    }
    return { kind: 'current', title: 'Up to date', recordedAt, text: `Checked ${when} on this device.`, primary: null,
        secondary: { action: 'verify', label: 'Check installation' } };
}
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const CHANGE_LINES = [
    [['create-tag'], 'new tag', 'new tags'],
    [['rename-tag'], 'renamed tag', 'renamed tags'],
    [['create-property'], 'new field', 'new fields'],
    [['rename-property'], 'renamed field', 'renamed fields'],
    [['create-choice', 'prepare-choice'], 'choice update', 'choice updates'],
    [['add-parent', 'add-tag-property'], 'link between tags and fields', 'links between tags and fields'],
    [['configure-empty-display'], 'display setting', 'display settings'],
    [['retire-tag-field'], 'retired field link (values are kept)', 'retired field links (values are kept)']
];
const CONFLICT_TEXT = {
    'tag-title-taken': t => `"${t}" is already used by another tag. Rename that tag or choose another prefix under Options.`,
    'uuid-occupied': t => `The identity reserved for "${t}" is used by another page or block. Check the full report before continuing.`,
    'property-shape': t => `The field "${t}" already exists with a different value type. It needs an explicit migration; see the full report.`,
    'node-restriction': t => `The field "${t}" is limited to different tags than expected. It needs an explicit migration; see the full report.`,
    'choice': t => `A choice of "${t}" conflicts with an existing value. See the full report.`
};
/** Turn a Preview changes result into short author-facing lines. */
function summarizePlan(plan) {
    const actions = new Map();
    for (const change of plan.changes ?? [])
        actions.set(change.action, (actions.get(change.action) ?? 0) + 1);
    const lines = [];
    const rename = (plan.changes ?? []).find(change => change.action === 'rename-tag' && change.from);
    for (const [kinds, one, many] of CHANGE_LINES) {
        const n = kinds.reduce((sum, kind) => sum + (actions.get(kind) ?? 0), 0);
        if (!n)
            continue;
        const example = kinds.includes('rename-tag') && rename ? `, for example ${rename.from} → ${rename.title}` : '';
        lines.push(plural(n, one, many) + example);
    }
    const known = new Set(CHANGE_LINES.flatMap(([kinds]) => kinds));
    const other = [...actions].filter(([kind]) => !known.has(kind)).reduce((sum, [, n]) => sum + n, 0);
    if (other)
        lines.push(plural(other, 'other schema update', 'other schema updates'));
    const details = plan.conflictDetails ?? [];
    const conflicts = details.map(d => (CONFLICT_TEXT[d.kind] ?? (() => `A conflict blocks the installation. See the full report.`))(d.title));
    // Defensive: strings without details still block confirmation.
    for (let i = details.length; i < (plan.conflicts?.length ?? 0); i++)
        conflicts.push('A conflict blocks the installation. See the full report.');
    const kept = { tag: 0, field: 0 };
    for (const d of plan.noteDetails ?? []) {
        if (d.kind === 'tag-title-kept')
            kept.tag++;
        else
            kept.field++;
    }
    const parts = [kept.tag && plural(kept.tag, 'custom tag title', 'custom tag titles'), kept.field && plural(kept.field, 'custom field label', 'custom field labels')].filter(Boolean);
    const notesLine = parts.length ? `${parts.join(' and ')} ${kept.tag + kept.field === 1 ? 'is' : 'are'} kept` : '';
    const onlyRenames = actions.size === 1 && actions.has('rename-tag');
    return { lines, conflicts, notesLine, onlyRenames, empty: !lines.length && !conflicts.length };
}
/** True when an Options value differs from its default. The prefix lives under Maintenance. */
function optionsDiffer({ resetNames, hideEmpty }) {
    return Boolean(resetNames) !== exports.DEFAULT_SETUP_OPTIONS.resetNames || Boolean(hideEmpty) !== exports.DEFAULT_SETUP_OPTIONS.hideEmpty;
}

}, {"./sha1.js":"src/sha1.js"}],
"src/store.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettingsStore = void 0;
/** Settings are local to this plugin installation; schema entities live in the graph. */
class SettingsStore {
    constructor(sdk) { this.sdk = sdk; this.graphs = structuredClone(sdk.settings?.lecturerGraphs ?? {}); }
    get(token) { return this.graphs[token]; }
    async set(token, state) {
        const next = { ...this.graphs, [token]: structuredClone(state) };
        await this.sdk.updateSettings({ lecturerGraphs: next });
        this.graphs = next;
    }
}
exports.SettingsStore = SettingsStore;

}, {}],
"src/node-candidates.js": [function(module, exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nodeCandidates = nodeCandidates;
const model_js_1 = require("./model.js");
const DELETED = 'logseq.property/deleted-at';
/**
 * The nodes with one of the given tags that are not in Logseq's recycle bin. Logseq 2 marks a
 * deleted page or block with `logseq.property/deleted-at`; a node is recycled when it or one of
 * its ancestors carries the mark (openspec recycled-pages). Ancestors are read one level per batch.
 */
async function nodeCandidates(gateway, tagIds) {
    const nodes = await gateway.taggedNodes(tagIds);
    const known = new Map(nodes.map(node => [(0, model_js_1.entityId)(node), node]));
    const recycled = new Set();
    // Every candidate walks up its parent chain; `current` holds the ancestor it has reached.
    let current = new Map(nodes.map(node => [(0, model_js_1.entityId)(node), node]));
    for (let depth = 0; depth < 128 && current.size; depth++) {
        const next = new Map();
        for (const [id, node] of current) {
            if ((0, model_js_1.attr)(node, DELETED) != null) {
                recycled.add(id);
                continue;
            }
            const parent = (0, model_js_1.referenceIds)((0, model_js_1.attr)(node, 'block/parent'))[0];
            if (parent != null)
                next.set(id, parent);
        }
        const wanted = [...new Set(next.values())].filter(parent => !known.has(parent));
        if (wanted.length)
            for (const row of await gateway.pullMany(wanted))
                known.set((0, model_js_1.entityId)(row), row);
        current = new Map([...next].filter(([, parent]) => known.has(parent)).map(([id, parent]) => [id, known.get(parent)]));
    }
    return nodes.filter(node => !recycled.has((0, model_js_1.entityId)(node)));
}

}, {"./model.js":"src/model.js"}]
};
  const cache = Object.create(null);
  function load(id) {
    if (cache[id]) return cache[id].exports;
    if (!modules[id]) throw new Error('Unknown bundled module: ' + id);
    const [factory, deps] = modules[id], module = cache[id] = { exports:{} };
    factory(module, module.exports, name => load(deps[name])); return module.exports;
  }
  try { load('src/main.js'); }
  catch (error) {
    const message = '[Lecturer] Entry failed: ' + (error.message || error);
    const view = document.getElementById('report');
    if (view) view.textContent += '\n' + message;
    console.error(message, error);
    try { window.logseq?.showMainUI(); } catch (_) {}
  }
})();
