# command-line-automation Specification

## Purpose

Let operators and integrators query, check, generate and follow Logseq Lecturer Publications without the desktop window, through the same Publishing application boundary, settings and output locations as the desktop app.

## Requirements

### Requirement: Resolve settings like the desktop app

Every command SHALL read the settings file the desktop app uses on the same platform, unless `--config PATH` or the environment variable `LOGSEQ_LECTURER_CONFIG` names another file; `--config` SHALL take precedence. A missing default settings file SHALL mean default settings; a missing explicitly named file SHALL be a usage error. Each value SHALL resolve in this order: the command option, then the environment variable where one is defined, then the settings file, then the built-in default; for example, without `--output-dir` the output directory SHALL be `output-dir` from the settings file, and without that key the built-in default `output`. Command options SHALL override settings for that run only and SHALL NOT be saved. The token SHALL be taken from the environment variable named by `--token-env` (default `LOGSEQ_API_TOKEN`) when it is set, otherwise from the settings. Template roots, `only-custom-directories`, output directory, artifact root, output layout and Keep generation history SHALL resolve exactly as in the desktop app. An invalid settings value SHALL fail the command with a usage error naming the key, instead of being replaced by a default.

#### Scenario: Use the desktop connection without options

- **GIVEN** the desktop settings file contains `logseq.url` `http://127.0.0.1:12315/api`, a token and `output-dir: /srv/out`
- **WHEN** the operator runs `logseq-lecturer status` with no options and `LOGSEQ_API_TOKEN` unset
- **THEN** the command connects with that URL and token and reports `/srv/out` as the output directory

#### Scenario: Override for one run only

- **WHEN** the operator runs `generate Intro --output-dir /tmp/x` and then `paths`
- **THEN** the build is installed below `/tmp/x/builds/` and `paths` still reports the output directory from the settings file

#### Scenario: Fall back to the settings when an option is omitted

- **GIVEN** the settings file sets `output-dir: /srv/out` and no template roots
- **WHEN** the operator runs `generate Intro` without `--output-dir`
- **THEN** the build is installed below `/srv/out/builds/` with the built-in catalog
- **AND** with an empty settings file the same command installs below `./output/builds/`

#### Scenario: Reject an invalid setting

- **GIVEN** the settings file sets `output-layout.hierarchy-depth: 500`
- **WHEN** the operator runs `generate Intro`
- **THEN** the command exits with code 2, names `output-layout.hierarchy-depth`, and creates no output directory

### Requirement: Resolve Publication references

Commands that take a Publication SHALL accept a Publication reference: a Publication key `graphUuid/publicationUuid`, a Publication UUID, a title, or a title qualified by parent-page titles separated by `/`. A title SHALL match case-insensitively after collapsing whitespace and SHALL match only eligible Publications of the connected graph and requested Publication type. A reference matching exactly one Publication SHALL resolve to its key. A reference matching none SHALL fail with exit code 4 and code `PUBLICATION_NOT_FOUND`. A reference matching several SHALL fail with exit code 4, code `PUBLICATION_AMBIGUOUS` and every candidate's key, title and parent-page path. Prefix or similarity matching SHALL NOT be used. A key or UUID from another graph SHALL fail with `SELECTION_GRAPH_MISMATCH`.

#### Scenario: Resolve a unique title

- **WHEN** the graph contains one Publication titled "Intro to Graphs" and the operator passes `"intro  to graphs"`
- **THEN** the command acts on that Publication's key

#### Scenario: Report an ambiguous title

- **GIVEN** two Publications titled "Lab", one under Physics and one under Chemistry
- **WHEN** the operator runs `generate Lab`
- **THEN** the command exits with code 4, lists both keys with `Physics` and `Chemistry` paths, and exports nothing
- **AND** `generate Chemistry/Lab` exports only the Chemistry Publication

#### Scenario: Do not guess from a prefix

- **WHEN** the only Publication is titled "Intro to Graphs" and the operator passes `Intro`
- **THEN** the command exits with code 4 and `PUBLICATION_NOT_FOUND`

### Requirement: Report results as text or versioned JSON

Every command SHALL accept `--format text|json`, defaulting to `text`. Text output SHALL be readable without further tools. JSON output SHALL be exactly one JSON document on standard output with the members `schema` (`logseq-lecturer/cli-v1`), `command`, `status` (`ok`, `failed`, `incomplete` or `problems`) and `result`, plus `problems` (readable problems as produced for the desktop Problems list) and `diagnostics` when diagnostics exist. Progress and log lines SHALL go to standard error in both formats. Additive members MAY appear in later versions of `cli-v1`; renaming or removing a member or changing its meaning SHALL require a new schema value. Commands SHALL never prompt; secrets SHALL never be printed.

Exit codes SHALL be: 0 success; 1 operation failed, incomplete or problems found; 2 usage or settings error; 3 Logseq unavailable, unauthorized or incompatible; 4 Publication reference not found or ambiguous. Interrupting a long-running command with SIGINT or SIGTERM SHALL stop it after the current export reaches a safe point and SHALL exit with 130 or 143.

#### Scenario: Parse a generate result

- **WHEN** `generate Intro --format json` succeeds in direct mode
- **THEN** standard output parses as one JSON document with `schema` `logseq-lecturer/cli-v1`, `status` `ok`, and `result.publications[0].build.entrypoints.presentation` ending in `index.html`

#### Scenario: Distinguish an unreachable host

- **WHEN** Logseq is not running and the operator runs `publications list`
- **THEN** the command exits with code 3 and reports the connection code, and prints no token

#### Scenario: Report a direct build like the former export report

- **WHEN** `generate G/P --format json` succeeds in direct mode
- **THEN** `result.publications[0]` contains `outputMode` `direct`, `generationId` null, the build `revision`, `build.directory`, `build.entrypoints` and `targets` with entrypoints relative to the build directory, and omits private delivery identifiers

### Requirement: Query the connection and environment

The CLI SHALL report, without changing anything: the application version (`--version`); the connection state, host version, graph name and graph UUID (`status`); and every path the app uses (`paths`): settings file, desktop state file, output directory, `builds/` root, artifact root, effective template roots in resolution order, built-in catalog directory, Preview registry and runtime session directories. `status` SHALL succeed with a disconnected state and exit code 3 when Logseq is unavailable, still reporting the local paths.

#### Scenario: Report paths offline

- **WHEN** Logseq is not running and the operator runs `paths --format json`
- **THEN** the command exits 0 and lists the settings file, output directory, `builds/` root, artifact root and template roots

### Requirement: Report component versions

`--version` SHALL print one line with the application name and version. `version` SHALL report, as text or JSON:

- locally, without a connection: the Lecturer app version, the Lecturer plugin version released with it, the packaged Typst version, the Python version, the qualified Logseq host versions, and the authoring schema revision the app expects (the active packaged authoring extensions in application order);
- when Logseq is reachable: the Logseq host version and whether it is supported, the graph name and UUID, the installed Lecturer plugin version when the host reports it, otherwise `unknown` with the reason, and the graph schema state: `complete` when every native definition required by the expected authoring revision exists with the expected type and cardinality, `outdated` with the missing or mismatched definitions, or `not-installed`.

`version` SHALL exit 0 when it could report the local part, even if Logseq is unreachable. With `--check` it SHALL exit 1 when the installed plugin version is known and differs from the released one or the graph schema state is not `complete`, and 3 when Logseq is unreachable. It SHALL perform no graph write.

#### Scenario: Report versions offline

- **WHEN** Logseq is not running and the operator runs `version --format json`
- **THEN** the command exits 0, reports app and expected plugin version `0.10.0`, Typst `0.15.0` and the expected authoring revision, and reports the Logseq part as unavailable

#### Scenario: Detect an outdated graph schema

- **GIVEN** a graph in which Install schema ran with a plugin that predates the Media sizing revision
- **WHEN** the operator runs `version --check`
- **THEN** the graph schema state is `outdated`, the missing media size fields are named, the action says to run Install / update in the Lecturer plugin, and the command exits 1

#### Scenario: Plugin version not reported by the host

- **WHEN** the connected host does not expose installed plugin information
- **THEN** the installed plugin version is `unknown` with a reason, and `version --check` decides only by the graph schema state

### Requirement: Query Publications and Publication Groups

`publications list` SHALL list eligible Publications of the connected graph with key, title, enabled outputs and parent-page path, filtered by `--type presentation|document|all` (default `all`) and optionally by `--search TEXT` using the desktop search rule. `--by-parent` SHALL present the parent-page grouping defined by *Select presentations by parent page*. `publications show REF` SHALL report one Publication's key, title, outputs, parent-page path, Publication Group membership and its Current build in the effective output directory, if any. `groups list` SHALL list curated Publication Groups with their member Publications in native order. The listed set SHALL equal the set the desktop picker offers for the same graph and type.

#### Scenario: List Presentations only

- **GIVEN** a graph with a presentation-enabled Publication Intro and a document-only Publication Notes
- **WHEN** the operator runs `publications list --type presentation`
- **THEN** Intro is listed and Notes is not

#### Scenario: List a curated group

- **WHEN** Publication Group "Week 1" references Intro and then Lab in native order
- **THEN** `groups list` shows "Week 1" with Intro before Lab

### Requirement: Query the composition catalog

`templates list`, `themes list`, `presets list` and `app-presets list` SHALL list the artifact IDs of the effective catalog, each with its declared outputs and source root; `--output presentation|document` SHALL restrict the list to artifacts declaring that output. The Theme, Template and App Preset sets SHALL equal those offered by the desktop menus for the same settings. `catalog show ID` SHALL report one artifact's type, version, outputs, parent and source root. For a Template it SHALL also report each declared Theme token with its name, type, outputs and default; for a Theme it SHALL also report each token that the Theme itself sets, with its value. For a Template and for a Theme it SHALL also report each font family that the artifact itself declares, with its files. An invalid catalog SHALL be reported with its diagnostics and exit code 1.

#### Scenario: List document Themes

- **WHEN** the effective catalog has Theme `campus` for both outputs and Theme `standard` for document only
- **THEN** `themes list --output document` lists both and `themes list --output presentation` lists only `campus`

#### Scenario: Look up what a Theme can set

- **WHEN** the operator runs `catalog show suite-default`
- **THEN** the output lists `accent-secondary` as a colour without a default, `slide-inset` as a length with the default `56px` and `slide-text-size` as a length with the default `36px`, each for the Presentation

#### Scenario: Look up what a Theme sets

- **WHEN** the Theme `campus` sets `slide-text-size` to `34px` and inherits every other value, and the operator runs `catalog show campus --format json`
- **THEN** the result lists exactly one token, `slide-text-size` with the value `34px`

#### Scenario: Look up the fonts of a Template

- **WHEN** the operator runs `catalog show suite-default`
- **THEN** the output lists the font family `Source Sans Pro` with its four files, and the token `font-heading` as a font without a default for the Presentation

### Requirement: Generate Publications from the command line

`generate` SHALL export the Publications named by one or more Publication references, by `--group NAME` (members of a curated Publication Group), by `--parent PATH` (Publications under a parent page as grouped by *Select presentations by parent page*) or by `--all` with `--type`. It SHALL use the same Publishing application entry point as desktop Generate, so equal inputs produce equal Current builds. It SHALL support `--outputs presentation|document|both` (default: both enabled outputs), `--theme ID` for both outputs, `--presentation-theme ID` and `--document-theme ID` per output, `--presentation-template ID`, `--document-template ID`, `--preset ID`, `--app-preset ID`, `--output-dir DIR`, `--artifact-root DIR` and `--keep-generations`/`--no-keep-generations` for one run. `--outputs none` SHALL request no output, so that enabled outputs are retained or withdrawn according to *Publish direct output*. It SHALL be incremental by default, matching desktop Generate; `--force` SHALL request a full run. Publications SHALL be exported in the given order; with `--keep-going` a failed Publication SHALL not stop later ones, otherwise the first failure SHALL stop the run. The result SHALL report, per Publication, its key, title, status, problems and the build fields required of the CLI report by *Publish direct output* and *Publish generation*: `outputMode`, `generationId` (null in direct mode), `revision`, `directory`, `targets`, `build.directory`, `build.generationId` and `build.entrypoints`. An interrupted installation SHALL give that Publication status `incomplete` with code `BUILD_UPDATE_INCOMPLETE`. Option combinations that the desktop app rejects SHALL be usage errors.

#### Scenario: Match a desktop Generate

- **GIVEN** the same settings, graph state and choices (Theme `campus` for the Presentation, Slides only)
- **WHEN** the operator runs `generate Intro --presentation-theme campus --outputs presentation` after the desktop app generated Intro with those choices
- **THEN** the command reports the Publication unchanged and the same revision and build directory

#### Scenario: Generate a curated group and continue after a failure

- **GIVEN** Publication Group "Week 1" contains Intro, Broken and Lab, and Broken has content outside a Slide
- **WHEN** the operator runs `generate --group "Week 1" --keep-going --format json`
- **THEN** Intro and Lab are committed, Broken has status `failed` with its readable problem, and the command exits 1

#### Scenario: Reject an incompatible Theme

- **WHEN** the operator runs `generate Intro --presentation-theme standard` and `standard` declares only the document output
- **THEN** the command exits 1 with the Theme diagnostic and leaves the Current build unchanged

### Requirement: Generate into an Explicit build location

`generate REF --into DIR` SHALL place the Current build of exactly one Publication in DIR as defined by *Place a Current build in an Explicit build location*. It SHALL be a usage error with more than one Publication, with `--group`, `--parent` or `--all`, or with Keep generation history enabled for the run. The result SHALL report DIR and the absolute entrypoints.

#### Scenario: Produce a site folder

- **WHEN** the operator runs `generate Intro --into ./site --outputs presentation` on an empty `./site`
- **THEN** `./site/index.html` opens the Presentation and the result reports it as the presentation entrypoint

### Requirement: Check a Publication without publishing

`check` SHALL perform Check publication for each given Publication with the same selection options as `generate` except placement options. It SHALL report the Diagnostics and readable problems with Source locations. It SHALL NOT create or change a Generation, Current build, artifact store entry or Explicit build location. It SHALL exit 0 without errors, and 1 when an error-level problem exists; `--strict` SHALL also exit 1 for warnings.

#### Scenario: Find content outside a Slide

- **WHEN** Intro has a paragraph after Slide S6 outside any Slide and the operator runs `check Intro`
- **THEN** the output contains `Content is outside a slide.` with the location `Publication "Intro" › … › after Slide S6 …`, the command exits 1, and the `builds/` tree is byte-for-byte unchanged

### Requirement: List Current builds

`outputs list` SHALL list the Current builds known in the effective output directory with name, Publication type, update time, status and entrypoints, using the same entries and status texts as the desktop Artifacts tab. Entries hidden with **Remove from list** SHALL be omitted unless `--all` is given. `outputs show REF` SHALL report one entry including its directory and PDF path. These commands SHALL work without a Logseq connection when REF is a key.

#### Scenario: List builds offline

- **GIVEN** Intro was generated into the output directory
- **WHEN** Logseq is not running and the operator runs `outputs list`
- **THEN** Intro is listed with its build directory and the command exits 0

### Requirement: Follow changes and regenerate

`watch` SHALL perform the desktop Auto-generate behaviour for the Publications selected as in `generate`, using the same change detection for graph content and template roots and the `watcher` settings, and SHALL regenerate incrementally after each detected change. It SHALL report each run as one text line or, with `--format json`, one JSON document per line (`schema` `logseq-lecturer/cli-v1-event`). It SHALL keep running after a failed export and stop on SIGINT/SIGTERM after the current export reaches a safe point.

#### Scenario: Regenerate after an edit

- **GIVEN** `watch Intro` is running
- **WHEN** the author edits a Slide of Intro in Logseq
- **THEN** one regeneration is reported within the configured debounce and poll intervals, and the Current build contains the edit

### Requirement: Serve a live Preview

`preview REF` SHALL start the Preview service for the Publication's Current build in the effective output directory, generating it first when no completed build exists, print the stable live Preview URL and serve until interrupted. `--host` and `--port` SHALL override the `presentation-frontend.server` settings for the run. `--open` SHALL open the URL with the system browser. The served content SHALL follow later commits from any writer as the desktop Preview does.

#### Scenario: Serve and follow a commit

- **GIVEN** `preview Intro --port 8765` is running and a browser shows its URL
- **WHEN** another process runs `generate Intro` after an edit
- **THEN** the open Preview advances to the new revision

### Requirement: Read and change settings

`settings show` SHALL print the effective settings with the token masked. `settings get KEY` SHALL print one value by its dotted YAML key. `settings set KEY VALUE` and `settings unset KEY` SHALL validate the value with the same rules as the desktop Settings dialog, write the settings file atomically and preserve keys they do not change. Unknown keys and invalid values SHALL be usage errors that leave the file unchanged. `settings set logseq.token` SHALL read the value from standard input when VALUE is `-`.

#### Scenario: Reject an out-of-range depth

- **WHEN** the operator runs `settings set output-layout.hierarchy-depth 500`
- **THEN** the command exits 2 and the settings file is byte-for-byte unchanged

#### Scenario: Set the output folder

- **WHEN** the operator runs `settings set output-dir /srv/out` and then opens the desktop Settings
- **THEN** the **Default output folder** shows `/srv/out` and all other settings are unchanged

### Requirement: Copy a bundled template from the command line

`templates copy SOURCE_ID NEW_ID --to DIR` SHALL perform Copy template as defined by *Copy a bundled template*, using the occupied IDs of the effective catalog. With `--add-root` it SHALL also add DIR to `templates.root-directories` and turn off `templates.only-custom-directories`, as the desktop action does. It SHALL report the new manifest path.

#### Scenario: Copy Suite Default

- **WHEN** the operator runs `templates copy suite-default course-look --to ~/lecture-catalog --add-root`
- **THEN** `~/lecture-catalog/templates/course-look/` contains a valid copy, `templates list` shows `course-look`, and the settings contain the new root

### Requirement: Collect unreferenced artifacts

`outputs collect` SHALL perform the retention of unreferenced owned artifacts in the effective artifact root, keeping current and the `--keep` most recent Generations (default 3), retained targets' built Generations, active Preview and runtime leases, and anything younger than `--grace-seconds` (default 3600). It SHALL report status `collected`, `held` (with diagnostics for damaged ownership, lease or index data) or `busy` (a running job excludes collection), with the removed and retained counts. It SHALL NOT remove Current build files or files in an Explicit build location. `--dry-run` SHALL report what would be removed without removing anything.

#### Scenario: Keep the three most recent Generations

- **GIVEN** Keep generation history is enabled and Intro has six committed Generations older than the grace period and no leases
- **WHEN** the operator runs `outputs collect`
- **THEN** the current Generation and the two preceding ones remain, the three oldest are removed, and the report shows status `collected`

#### Scenario: Refuse while an export runs

- **WHEN** a desktop export holds the job lease and the operator runs `outputs collect`
- **THEN** nothing is removed and the report shows status `busy` with exit code 1

### Requirement: Retire the export and collect commands

The commands `export` and `collect` SHALL NOT perform any work. Invoking either SHALL exit with code 2, write nothing to standard output, and write to standard error a message naming the replacement: `generate --format json` with the equivalent options for `export`, and `outputs collect` for `collect`. The hidden internal helpers `presentation-server` and `presentation-webview` are not affected.

#### Scenario: Point an old script to the replacement

- **WHEN** a script runs `logseq-lecturer export --graph G --publication P --artifact-root R`
- **THEN** the command exits 2 without connecting to Logseq or writing files, and standard error names `generate G/P --artifact-root R --force --format json`
