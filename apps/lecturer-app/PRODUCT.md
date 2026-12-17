# Product

<!-- impeccable:product-schema 1 -->

## Platform

desktop

The Lecturer app is a Tk/ttk desktop application. Linux is the qualified platform; it ships as a wheel and as an AppImage. None of Impeccable's platform values (`web`, `ios`, `android`, `adaptive`) applies; desktop conventions of the host apply (menu bar, keyboard shortcuts, native dialogs).

## Users

People who author teaching material as structured pages in a native Logseq DB graph, typically lecturers and trainers preparing a course or a single lecture. At the desk, with Logseq open beside the app, they pick a Publication, check it in a Preview and generate the HTML presentation and the PDF document. In class they present the generated presentation.

## Product Purpose

The Logseq Lecturer suite turns Publications authored in Logseq into HTML presentations and Typst PDFs through one export pipeline. The desktop app is where the user selects what to publish, chooses themes, previews, generates, presents, and reviews outputs and problems. Success means the user finds the right Publication quickly, sees why an action is unavailable, and gets readable output folders that stay stable across renames.

## Positioning

The source stays the Logseq graph: the app reads native DB entities, typed properties and references through Logseq's HTTP API and never asks the user to maintain a second copy of the content. Export, preview and presentation work offline with packaged Typst, fonts and templates.

## Operating Context

- Logseq 2.x with a native DB graph open, its HTTP API enabled, and the Lecturer plugin loaded; the app connects with the configured endpoint and token.
- Outputs land in a chosen output folder (`builds/…`), with `presentation/index.html` and `document/<title>.pdf`.
- A Preview server serves the presentation in the browser; a Presentation server and runtime show it for teaching.
- Auto-generate on change can regenerate while the user edits in Logseq.

## Capabilities and Constraints

- Publication types: Document, Presentation and Publication group; slide and document themes and App presets, defaulting to the selection made in Logseq.
- Artifacts view lists generated outputs; Problems lists diagnostics with their location; the Log shows the pipeline output.
- Settings: connection, templates, output, auto-generate, presentation, runtime options, advanced.
- Framework decision (2026-12-10): stay on Tk/ttk; no Tcl/Tk built from source; the AppImage embeds the Xft-capable Tk of python-build-standalone (ADR-suite-013).
- Undecided: a published user-guide URL for the Help menu (issue 7 of `secondbrain-tools/publisher-suite`).

## Brand Commitments

- Name: Logseq Lecturer (suite), Lecturer (plugin), Lecturer app (desktop).
- Logo: `docs/brand/lecturer-logo.svg`.
- Interface language: English. Terms follow the suite's ubiquitous language: Publication, Presentation, Document, Slide, Chapter, Theme, App preset, Output folder.

## Evidence on Hand

- User guide sources in `user-doc/` and the app README.
- Impeccable critique of the main window: `openspec/changes/refresh-desktop-appearance/evidence/impeccable-critique-2026-12-10.md`.
- No user research, testimonials or usage data exist; future work must not invent them.

## Product Principles

1. The graph is the source; the app explains and acts, it does not edit content.
2. Every unavailable action says why and how to recover.
3. One primary action per window; status is always readable without colour.
4. Keyboard and mouse reach every action.

## Accessibility & Inclusion

WCAG 2 AA contrast for text, 3:1 for control boundaries and state marks, status never conveyed by colour alone, full keyboard operation (suite-distribution requirements of the change `refresh-desktop-appearance`).
