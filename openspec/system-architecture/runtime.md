# Runtime

The Lecturer app captures the selected Publication, plans the enabled targets and stages the requested HTML and PDF. Direct publication installs changed files at the stable Current build path and records completion after validation and cleanup. A journal restores affected files before Preview or another export uses an interrupted build. Live Preview opens verified resources from the completed revision. When history is enabled, Lecturer commits an immutable Generation and projects it into the same Current build path. Pinned Preview reads retained Generations in either mode.

Both modes capture the configured number of ancestor labels with the selected Publication and allocate readable paths. Ownership metadata keeps the graph and Publication identities available for directory checks. Generation location metadata maps immutable Generation identities to the stored directories. On the first readable commit for a legacy Publication, the store activates the prepared location atomically. Pinned lookups still resolve earlier retained Generations. The [implementation map](implementation-map.md) owns the publication and Preview bindings.

Follow preview resolves the selected publication's committed pointer directly and serves the exact revision HTML and reusable Presentation resources from its committed closure. Reusable resource addresses are scoped by Publication and the resource set, so an unchanged stylesheet or module keeps its browser cache entry across revisions while a changed resource gets a new address. Shells, availability, HTML revision selection and runtime session responses are resolved independently of the browser's resource cache. After a successful commit, composition wakes the in-process preview service, and the detached delivery observes the authoritative pointer with a cached shared check per active Publication. Bounded process-local caches reuse validated manifests and verified file versions; every storage read still verifies the served bytes against the declared digest.

Opening checks the completed result and the selected HTML entrypoint. The delivery adapter checks other declared resources when requested. Publishing reuses digest evidence for matching opened regular file versions when validating output or comparing a Current build. A missing or changed file triggers verification and the applicable repair or failure path. The browser can load bundled table styles without following their import chain.

During Edit publication, Authoring derives formatting eligibility from current outline containment and selects a field subset from own content, including native code display metadata. Ordinary text has no contextual surface. Explicit Lecturer-tagged content uses its existing editor, including Table captions; general Block settings are excluded from the new untagged menu. Outline controls and the inspector share typed saves that recheck graph, Slide context, applicable fields and concurrent values before a native write and read-back. Discovery does not add tags or values. Contextual eligibility does not suppress unrelated native editors.

The loaded editing model also supplies a pure ribbon description for header controls, task groups and default-state captions. Navigation and detail opening reuse the loaded data. Leaving an edited text field can submit its draft for guarded read-back. The shared application queue orders saves within the plugin, and each confirmed write acknowledges the draft revision it submitted. Displaying a normal fallback does not run a second effective-export resolver in Authoring.

## Generate from the command line

`logseq-lecturer generate` loads the desktop settings, or the file named by `--config` or `LOGSEQ_LECTURER_CONFIG`, and validates them before it connects. It connects through the same gateway and refreshes the same Publication selection as the desktop list. It resolves each Publication reference to exactly one Publication key, or stops with a reference error before any write. The request then follows the desktop Generate path through `NativeProcessor`, so incremental decisions, staging, direct installation and its interruption recovery are identical. With `--into`, an explicit build writer claims the destination before staging and installs the build flat into that folder, keeping its bookkeeping under `.lecturer`. Check publication captures and prepares the same request without creating a job or writing output. `watch` and `preview` reuse automatic generation and the preview service until SIGINT or SIGTERM.

## Interactive slide components

Publishing resolves visible App Component blocks against the selected apps
and captures their entry modules before committing the Reveal output. The
native deck supplies each app with the host and lifecycle of its placement.
Document planning uses the authored fallback content. The
[implementation map](implementation-map.md) owns concrete boundary bindings.
