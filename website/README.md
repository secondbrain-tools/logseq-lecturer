# Maintain the Logseq Lecturer website

The Pages build serves the website and the user guide together. A clean checkout contains the reviewed dice example. The build does not require the desktop app, Logseq or a running graph. The generated directory is disposable.

## Build and preview

From the repository root with Node.js 24.15.0, npm, a POSIX shell and Python 3.11 or later, run the following commands. The book builder needs network access to resolve and download its tools.

```sh
npm ci --prefix website --ignore-scripts
npm run website:build
```

The root build renders the configured user guide and stages its HTML and assets under `website/dist/docs/`. For a Node-only preview, run `npm --prefix website run build` instead of the second command. That build links to the guide sources on GitHub.

Serve the output over HTTP at the domain root. For example, with Python available for a local preview, run

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory website/dist
```

Open [the local site](http://127.0.0.1:8080/). Follow User guide to /docs/ in the combined build. Return to the landing page and open the presentation. Advance to Slide three, roll 100 times and check the histogram on Slide four. Download the PDF separately. Under How it works, open the standalone dice App at /examples/dice/. Press Roll 100, switch to Histogram and Summary and check the same sample count. Expand How the components mount to inspect the running script. Opening the HTML directly from disk can prevent module loading.

Edit the copy in `content/`. The first line of each Markdown section in `index.md` names its slot in `templates/home.html`. Use a line containing only three hyphens between sections. The standalone host in `templates/dice.html` reuses the reviewed Presentation modules. Keep it outside `examples/dice/`, which refresh replaces in full. The shared shell is in `templates/page.html`. Keep navigation and output paths in sync with `src/site.mjs`. The app and guide release lifecycle is independent of this website.

The website uses the same logo as the plugin and desktop app. Edit the source drawings under `docs/brand/` at the repository root and run `python3 scripts/brand_assets.py write --render` there. Rebuild the plugin and run `python3 scripts/brand_assets.py check` before rebuilding the website.

## Refresh the example

Follow [the native prerequisites](../demo/README.md#commands). In a graphical session, run the following from the repository root. Run only one refresh at a time.

```sh
npm run demo:generate && npm run website:update-demo
```

The updater reads `output/demo/report.json`. A successful old report cannot establish that the current generation succeeded. Keep the commands chained. Resolve a failed graph build before retrying. The updater verifies both targets and their hashes, takes the browser paths listed in `browser-files.json` plus content-addressed PNG and SVG assets and the matching PDF, and removes desktop Preview polling and session identity from the public HTML. It writes the pair with a private checksum inventory to `website/examples/dice/`. A failed validation leaves the old pair in place. Rerun after interruption to recover a pending directory swap.

If refresh reports that the targets need the same fresh snapshot, an incremental build may have reused one output. After generation stops, preserve the current `output/demo/` under a different name and run both commands again. Check the new pair together before discarding any previous builds.

Review the staged changes to all example files as a unit. Check for local or sensitive material in the actual slides, screenshots, links and PDF. If the runtime changes, review the new dependency paths, upstream licenses, hashes and notices before changing the allowlist. Follow [the dependency review](../LICENSES.md#review-a-dependency-change). Keep the license texts and `content/notices.md` consistent with the distributed files. The home illustration, slide and handout extracts in `assets/` come from `demo/graph/assets/`. For `assets/dice-outline.png`, capture the dice-outline scene in the isolated Lecturer Demo graph at 1210 × 875 with the left sidebar open and without the usual crop. Keep the toolbar, sidebar and slide visible. For the foreground image in `assets/dice-ribbon.png`, open the Slide ribbon on “Imagine teaching a lesson with two dice” in the same graph. Capture the full 1000 × 720 window with the sidebar closed, the Slide tab selected and the dice visible below the controls. Use only a demo profile. Check their relevance and refresh them deliberately when the lesson changes. To roll back, restore the complete example and corresponding site assets from one reviewed revision.

## Verify

The full checks also need the suite's root npm dependencies, Playwright Chromium and Poppler's pdftotext. After installing those dependencies, run

```sh
npx --no-install playwright install chromium
npm run website:check
```

This rebuilds the static site, tests the refresh and clean standalone build, exercises both outputs in Chromium over HTTP and checks module boundaries. A successful build alone does not run the browser checks. Inspect the installation steps against the current app before linking a release. A package under the local dist directory does not establish a public release.

## Prepare Cloudflare Pages

Use the repository's [Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) only when publication is authorized. Connecting the repository can immediately start a deployment. Select the following [build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/).

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Repository root |
| Build command | `npm ci --prefix website && npm run website:build` |
| Build output directory | `website/dist` |
| Environment variable | `NODE_VERSION=24.15.0` |

Use only the site output as the public root. No API token, Functions, redirects to the desktop app or automatic graph generation are needed. Check /, /docs/, /installation/, /notices/, /examples/dice/, /examples/dice/presentation/ and /examples/dice/handout.pdf on the authorized preview. Check that unknown URLs return 404, that the public guide links resolve and that the [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) are still met. The suite workflow runs checks only. It never uploads the site.
