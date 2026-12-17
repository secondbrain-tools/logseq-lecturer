# OpenSpec: Logseq Lecturer

The project uses local schema ddd+arc42+user-doc with CLI 1.13.2. The implementation map is [docs/migration/implementation-map.md](../docs/migration/implementation-map.md). Authoring owns plugin schema installation/editing; Publishing owns acquisition, output planning and immutable generation publication.

## Maintained sources

- Changes: changes/ contains active work and archives. Foundation, release-CI, distribution/startup, Slide-context formatting and authoring-ribbon requirements are integrated in specs/. The user accepted the delivered plan on 2026-11-19. Per-release platform evidence is still enforced before publication.
- Architecture: system-architecture/; user procedures: ../user-doc/.
- Owned contract paths: ../contracts/README.md. Runtime projection files remain packaged in the Lecturer app.
- Language navigation: system-architecture/glossary.md. No duplicate model definitions are owned by this index.

## Lifecycle and checks

Use proposal, impact, domain-model, specs, design, architectural-decisions and tasks. Apply records actual verification and prepares protected companions inside the selected change. Integration separately reconciles requirement deltas, companion publication, supporting documentation and catalog. No archive is allowed while required product qualification is pending.

Run npm run check, npm run migration:check, npm test and npx --no-install openspec validate --all --strict. Build books with sh scripts/book.sh build and inspect links/rendered output using the selected schema docs-check.py. Run helpers/closure.py before a final archive move; native OpenSpec readiness alone is not a closure hook.

Release CI only produces verified downloadable artifacts. GitHub repository administration, draft creation and publication belong to the maintainer.
