## Product website tooling

Suite foundation owns the static website and its example. Publishing supplies the Generate report through the CLI v1 contract. Authoring remains responsible for Setup in Logseq.

| Entry point | Application and outbound functions | Bindings |
| --- | --- | --- |
| npm run website:update-demo | website/src/example.mjs refreshExample selects a committed Lecture from result.publications, checks the two targets and prepares the browser copy. | website/update-demo.mjs injects website/src/files.mjs exampleFiles with readReport, readVerifiedFile and replaceExample. It binds website/browser-files.json and output/demo/report.json from the local demo generation procedure. |
| npm run website:build | website/src/site.mjs buildWebsite verifies the stored example and assembles the routes. | website/build.mjs wires readInside, digest and replaceTree from website/src/files.mjs and renderPage from website/src/render.mjs. Only the renderer imports markdown-it. |

The browser copy omits the desktop Preview session and its polling script. The website consumes the example as data. The product and graph toolchain are absent from the Pages build. The independent package produces website/dist/ and the maintainer procedure lives in website/README.md. The root npm run website:check exercises the real bindings, HTTP delivery and Chromium through website/tests/ and runs scripts/architecture-js.mjs with positive and negative controls. Suite CI runs this after installing the separate lockfile and Chromium.
