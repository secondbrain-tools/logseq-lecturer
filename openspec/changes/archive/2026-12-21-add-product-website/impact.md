# Impact of the product website

## Reviewed baseline

The working tree at 1bf0c86 includes pending changes. The suite foundation implementation map, ADR-suite-010 and ADR-suite-014 describe how the CLI installs and reports a Current build. The local report has a null generationId for direct output. Its paired target entries contain snapshotId, entrypoint and dependency digests. The generated directory includes templates and provider metadata alongside browser files. No website exists yet.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| product-website/spec.md | Suite foundation serves visitors and maintainers. | Add a contract. | Readers need a working example and maintainers need a repeatable static build. |
| command-line-automation/spec.md | The refresh tool consumes Generate results. | Reuse unchanged. | The current JSON fields suffice. |
| demo-graph/spec.md (pending in add-demo-graph and add-short-demo-tour) | The example consumes the separate introductory lesson. | Reuse unchanged. | Update explanatory copy in both tours and refresh the paired outputs. The lesson structure stays the same. |
| interactive-app-components/spec.md | Visitors exercise the shipped App via the browser. | Reuse unchanged. | Its module loading and state stay with the runtime. |
| authoring-setup/spec.md | The guide describes installation. | Reuse unchanged. | The website never writes a graph. |
| suite-distribution/spec.md and suite-release-ci/spec.md | Maintainers review exported resources and release links. | Keep product contracts unchanged. | Site checks supplement CI without changing packages or release qualification. |

## Boundary assessment

Suite foundation adds two tooling entry points. Refresh the example reads the CLI report from demo/tools/generate.mjs and stages reviewed files through Node filesystem operations. Build the product website converts maintained copy and a checked example into a static tree through a Markdown renderer and a directory writer. The new website owns these interfaces. See the design for bindings. Browser links and downloads use ordinary static HTTP. Neither application loads website modules. The existing browser assertions in demo/tools/tests/build.spec.mjs inform independent tests at the public path.

## Model, architecture, and documentation effects

The rename-publication-to-lecture overlay guides reader terminology while result.publications keeps its CLI spelling. No field, alias, model, template or product configuration changes. LICENSES.md and review-distributed-dependencies govern review of reused runtime code, fonts, screenshots and notices. Website dependencies and generated output need their own inventory review. The page must avoid inferring release availability from package.json or the version in README.md.

## arc42 impact

The system-context and deployment pages describe the installed products. Hosting an example adds no service dependency to them. Reuse those views, diagrams and ADR navigation. The owned implementation map needs the build and refresh bindings at integration. The handbook includes this map directly.

## User documentation impact

| Audience and task | Existing unit and gap | Action and reason |
| --- | --- | --- |
| Prospective authors evaluating the product | user-doc/demo.md explains the local graph and its graphical prerequisites. | Create a public introduction that works without local setup. |
| First-time users connecting both components | user-doc/README.md also covers upgrades and detailed configuration. | Create a concise first-install path and link the existing procedure for details and upgrades. Preserve user-doc/SUMMARY.md and releases.md. |
| Maintainers preparing a Pages upload | README.md and demo/README.md stop at generating the graph. | Add one discovery link in the root Demo graph section and a dedicated website guide. |
