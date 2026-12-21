# OpenSpec: Logseq Lecturer

The project uses local schema ddd+arc42+user-doc with CLI 1.13.2. See the [implementation map](specs/suite-foundation/architecture/implementation-map.md). Authoring owns plugin schema installation/editing; Publishing owns acquisition, output planning and immutable generation publication.

## Maintained sources

- Changes: changes/ contains active work and archives. The [catalog](catalog.json) lists the integrated requirements in specs/, including the [Demo graph](specs/demo-graph/spec.md) and [product website](specs/product-website/spec.md). The user accepted the delivered plan on 2026-11-19. Per-release platform evidence is still enforced before publication.
- Architecture: system-architecture/; user procedures: ../user-doc/.
- Owned contract paths: ../contracts/README.md. Runtime projection files remain packaged in the Lecturer app.
- Language navigation: system-architecture/glossary.md. No duplicate model definitions are owned by this index.

## Lifecycle and checks

Use proposal, impact, domain-model, specs, design, architectural-decisions and tasks. Apply records actual verification and prepares protected companions inside the selected change. Integration separately reconciles requirement deltas, companion publication, supporting documentation and catalog. No archive is allowed while required product qualification is pending.

Run npm run check, npm test and npx --no-install openspec validate --all --strict. Build books with sh scripts/book.sh build and inspect links/rendered output using the selected schema docs-check.py. Run helpers/closure.py before a final archive move; native OpenSpec readiness alone is not a closure hook.

Release CI produces a verified bundle. For a matching version tag push, a separate job creates an unpublished GitHub draft from that bundle. A manual run stops at verification. Maintainers control the repository and publish the reviewed release. See the [release procedure](../user-doc/releases.md) and [Release CI requirements](specs/suite-release-ci/spec.md).
