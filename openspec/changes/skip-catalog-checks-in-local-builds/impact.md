# Impact on Distribution

The root build previously compared every Python archive in dist/ with the current public inventory. The 0.10.0 archives fail the 0.11.0 comparison for the code-server and Vite runtimes even when both new packages pass.

A successful local build no longer establishes catalog agreement. Suite CI needs an explicit archive check. Release qualification, dependency review, license notices, version consistency and the separate AppImage command retain their existing responsibilities.
