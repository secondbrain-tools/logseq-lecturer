# Domain model and language changes for the product website

## Assessment

Reuse Authoring and Publishing meanings from the suite foundation model, the glossary and the pending rename-publication-to-lecture mapping. The introductory Lecture in demo/graph/short-tour.yaml already produces a Presentation and PDF. “Handout” describes that PDF to readers. A browser session does not create a new Lecture.

## Changed meaning and terminology

No domain change is proposed. Refresh the example and Build the product website are maintenance operations scoped by the product-website delta. They follow generation and preserve the meaning of Publish direct output and Publish generation.

## Consequences and open questions

The adapter and fixtures keep the CLI v1 key publications. Nothing changes in stored data, settings or APIs. No model or glossary publication is needed.

## Publication mapping

The existing model and glossary continue to own their entries. The website tooling belongs in the implementation map described in design.md.
