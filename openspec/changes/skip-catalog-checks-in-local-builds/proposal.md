# Keep local packaging independent of catalog verification

Developers need to rebuild after a version change without deleting earlier packages. Separate public catalog verification from the root build command. Preserve the existing checks for maintainers and release candidates.

## Modified Capabilities

- `suite-distribution` defines how local packaging handles existing archives.
