# Workspace and Project model changes

## Assessment

The [suite model](../../specs/suite-foundation/domain-model.md) owns Lecture, Lecture group, Generation, Current build, Plan output and Follow preview. [Browser Panes](../add-interactive-browser-panes/domain-model-changes.md) and [Presentation services](../manage-presentation-services/domain-model-changes.md) supply the proposed live page and service terms. Their meanings remain intact. These additions are proposals.

## Authoring

### Project reference

A portable Project key on a Code server Browser Pane. It identifies the example the Lecture needs. An ordinary runtime directory remains a separate destination. Neither representation grants access to local files.

### Project instruction

An action attached to a Project reference at a particular placement. Replace and Add name a prepared Project step. Continue refers to existing work. A reference can exist without an instruction.

## Publishing

### Workspace

An optional local collection of Lecture sources, Project assignments and delivery preferences for a workshop, talk, semester or other use. Its stable identity survives a rename. The active Workspace supplies the context for new desktop work. Selecting a detail row for inspection is independent of activation. A Workspace has no calendar or institutional type.

### Lecture source

An association in a Workspace with a parent page, a Lecture group or an individual Lecture in a particular graph. Its identity distinguishes source kind, graph and native object. It provides the context in which a Lecture was selected. A parent page is still a page and a Lecture group retains its ordered references.

### Project

A locally configured example with a stable identity, a display name and a material source. Its mode determines whether an editor uses the original, a private copy or a series of prepared steps. The operator can reuse a Project through several assignments.

### Project assignment

A binding of a portable Project key to a Project within a scope. The scope is a Lecture within a source, the source itself or the Workspace as a whole. A key is unique within its scope. A detected requirement without a matching assignment describes missing material. It confers no file access.

### Project step

A named, prepared set of files belonging to one Project. A step key is scoped to the Project. Numbers in folder names are labels and imply no automatic sequence.

### Working copy

An editable, session-owned instance of a Project for a temporary copy or prepared steps. Several occurrences may use it even when their live pages differ. A persistent local original remains operator-owned throughout its use. A page key identifies a live page and conveys no right to change files.

### Processes

Publishing owns [Manage Workspaces](specs/workspaces/spec.md#requirement-manage-workspaces), [Activate a Workspace](specs/workspaces/spec.md#requirement-activate-a-workspace), [Configure Projects](specs/workspaces/spec.md#requirement-configure-projects) and [Apply a project step](specs/project-steps/spec.md#requirement-apply-a-project-step). Their linked contracts own triggers and outcomes. Edit lecture and Plan output gain optional inputs. Select presentations and Follow preview carry the operator's context.

## Consequences and publication mapping

| Basis | Change-local source | Maintained destination at integration |
| --- | --- | --- |
| Suite model and active overlays | Authoring and Publishing sections above | Add the scoped terms to `openspec/specs/suite-foundation/domain-model.md`. Link each process to its integrated requirement. Check the existing handbook include in `openspec/system-architecture/domain-model.md`. |
| Existing glossary | Names and process links above | In `openspec/system-architecture/glossary.md`, index Project instruction and Project reference under Authoring. Under Publishing index Lecture source, Project, Project assignment, Project step, Working copy and Workspace and the four processes above alphabetically by kind. |

The UI label Shared projects means Workspace-wide assignments. Project ID in Logseq is the portable key. The local Project identity stays private. Working copy in the source selector means a fresh copy of the complete reviewed example. The [field mapping](design.md#authoring-and-private-delivery) preserves the existing runtime directory. No CLI switch, stored alias or translation catalogue is proposed.
