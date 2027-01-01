# Impact on Distribution

The root build previously compared every Python archive in dist/ with the current public inventory. The 0.10.0 archives fail the 0.11.0 comparison for the code-server and Vite runtimes even when both new packages pass.

A successful local build no longer establishes catalog agreement. Suite CI needs an explicit archive check. Release qualification, dependency review, license notices, version consistency and the separate AppImage command retain their existing responsibilities.

## Slide reference impact

- `.github/workflows/ci.yml` no-impact — The added step checks packaged catalog files after the build. It preserves presentation eligibility and both Slide reference test suites.
- `scripts/slide-reference-impact-paths.json` no-impact — Removing the workflow path changes which edits require review. The presentation rules, reference calculations and shared test cases remain unchanged.
