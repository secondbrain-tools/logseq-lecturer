# Offer contextual Block types in the outline

## Why and outcome

During **Edit lecture**, an author who has already written a Slide can give a paragraph its own controls or choose the intended type directly. Someone preparing a demonstration can distinguish one web page from a Browser with several tabs before tagging anything. The outline stays quiet while the author reads or types.

## Scope and acceptance

The row offers a primary action and a small disclosure. The disclosure opens a short menu with a secondary list for less common types. The parent determines the choices. The [interaction examples](design.md#interaction) and [observable scenarios](specs/authoring-ribbons/spec.md) cover the three parts together.

An author can tag an ordinary paragraph in one click, place one Browser Pane on a Slide without creating a Browser, or build a Browser with a Group of panes. Nothing opens on hover. Chapter and Slide stay single actions. The existing editor remains the route for changing a type later.

This proposal excludes content recognition, personalized ranking, automatic tagging, generating children, restructuring outlines, launching services and changing the schema or output formats.

## Ownership and dependencies

Authoring owns the extension to `authoring-ribbons/spec.md`. It reuses the active Lecture tag actions and Browser Pane changes on main. The [impact assessment](impact.md) records the dependency order. The [design](design.md) maps the native editor boundary and checks for stale suggestions, keyboard use and large outlines. There is no new capability or cross-context contract.
