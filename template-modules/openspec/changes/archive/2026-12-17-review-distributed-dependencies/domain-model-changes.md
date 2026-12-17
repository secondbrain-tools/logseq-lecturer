# Domain model and language changes: Review distributed dependencies

## Assessment

Authoring and Publishing are not affected. The suite foundation domain model and implementation map retain the existing boundaries of Install schema, Publish direct output and Publish generation. Reviewing materials for release introduces no new user content, identity or lifecycle state.

## Changed meaning and terminology

Reuse existing release qualification and candidate terminology from user-doc/releases.md. A software bill of materials (SBOM) describes distributed software. It is technical metadata, distinct from a Publication. The release CI delta owns the new checks before qualification and promotion.

## Consequences and open questions

The proposed additional assets affect release consumers only. No product API, settings, aliases or historical data change. Maintainers must substantiate the applicable license grants before approving their use.

## Publication mapping

No model or glossary publication is required. The glossary already points release metadata to its technical owner.
