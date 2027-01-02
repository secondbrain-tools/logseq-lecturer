# Manage Workspaces and prepare live Projects

## Why and outcome

A presenter reuses a Lecture across a course, a workshop and a talk. Each delivery may need different local examples, services and output folders. Today a Code server pane opens a directory in a runtime copy. A path such as `~/Code` in Logseq cannot select a local project. The presenter needs to choose materials locally, see missing assignments before presenting and introduce exercises gradually.

## Scope and acceptance

1. **Manage Workspaces.** Create, open, duplicate and switch local Workspaces. Review an inactive Workspace without changing a running class. Associate parent pages, curated Lecture groups or individual Lectures from either Workspaces or Publish. Browse earlier Artifacts independently. Preserve the existing workflow with No workspace.
2. **Configure Projects.** Show Projects under their sources, associate an existing local folder, a temporary copy or prepared steps and inspect detected requirements. Use the operating system file manager for file content. Reuse an editor and preview service where supported. The same Lecture can use different material through different groups without changes to its Logseq content.
3. **Apply a project step.** Associate a Code server pane with a Project and, optionally, a prepared action. Load a starter, edit a function, add a CSV without losing the edit and continue on another Slide. Returning to the starter leaves live work intact. Review conflicts and replacement before a write.

A new semester can start from the previous Workspace with reviewed copies of its materials. Selecting it must never create missing source files or grant access to a folder. Export still works on a computer without those materials.

[Later ideas](future-concept.md) include checkpoints, speaker controls, additional importers and drag and drop. The change excludes a built-in file editor, academic calendar rules, new service providers and dynamic inclusions inside Logseq Lecture groups.

## Owning contexts and architecture

Authoring owns the native fields used during Edit lecture. Publishing owns local management, selection, planning, delivery and file operations. Extend the [suite map](../../specs/suite-foundation/architecture/implementation-map.md) using the [architecture policy](../../schemas/ddd+arc42+user-doc/templates/architecture-policy.md), [Browser Pane overlay](../add-interactive-browser-panes/design.md) and [Presentation services overlay](../manage-presentation-services/design.md).

## Capabilities

### New Capabilities

- `workspaces/spec.md` covers the desktop lifecycle, source assignments, Project discovery and configuration, context selection and local folder access.
- `project-steps/spec.md` covers native references, private delivery, session binding and approved operations on prepared material.

### Modified Capabilities

- `presentation-selection/spec.md` allows contextual Workspace commands on parent page rows while preserving selection and navigation semantics.

## Decisions and risks

The [decision assessment](architectural-decisions.md) separates local access to an original from step operations on a session copy. Before exposing either path, qualify isolation across deliveries, safe copies, service rebinding and stale approvals. A terminal runs with its host permissions. A file operation cannot preserve unsaved editor buffers.
