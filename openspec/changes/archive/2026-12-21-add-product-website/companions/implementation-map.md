## Product website tooling

Suite foundation owns the static website and its example. Publishing supplies the Generate report through the CLI v1 contract. Authoring remains responsible for Setup in Logseq.

| Entry point | Application and outbound functions | Bindings |
| --- | --- | --- |
| npm run website:update-demo | website/src/example.mjs refreshExample selects a committed Lecture from result.publications, checks the two targets and prepares the browser copy. | website/update-demo.mjs injects website/src/files.mjs exampleFiles with readReport, readVerifiedFile and replaceExample. It binds website/browser-files.json and output/demo/report.json from the local demo generation procedure. |
| npm run website:build | website/src/site.mjs buildWebsite verifies the stored example and assembles the routes. | The root script builds user-doc via scripts/book.sh. With --with-guide, website/build.mjs loads the rendered book using readGuide for /docs/. It wires readInside, digest and replaceTree from website/src/files.mjs and renderPage from website/src/render.mjs. Only the renderer imports markdown-it. |

The browser copy omits the desktop Preview session and its polling script. The website consumes the example as data. The product and graph toolchain are absent from the Pages build. The independent package produces website/dist/ and the maintainer procedure lives in website/README.md. The root npm run website:check exercises the real bindings, HTTP delivery and Chromium through website/tests/ and runs scripts/architecture-js.mjs with positive and negative controls. Suite CI runs this after installing the separate lockfile and Chromium.

For /examples/dice/, buildWebsite serves website/templates/dice.html alongside the verified pair. This browser example binds its view selector to the captured lecturer-demo entry’s initializeApp and mountComponent. The site browser test checks this binding without Reveal and separately exercises the generated deck.
