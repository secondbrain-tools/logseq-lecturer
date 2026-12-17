# Group presentations by parent page

## Why and outcome

During Select presentations, Publisher operators need to find related presentations using the page hierarchy they already maintain in Logseq. The legacy app derived folders from slash-separated presentation names. Logseq DB keeps page hierarchy separately from titles, and Publisher's picker currently uses ancestry only to qualify duplicate labels.

## Scope and acceptance

- Add an optional **Group by parent page** view in the desktop presentation picker. Presentations under Courses › Software Design appear together in a collapsible branch, even when those pages carry no Publisher tag. Presentations without a parent page appear under **Ungrouped**.
- Include presentations authored as blocks under their containing page and that page's ancestors. After a move and refresh, a selected presentation appears in its new group and remains selected.
- Keep the flat list as the initial view. Preserve existing presentation eligibility, search, individual selection and multi-selection. Keep manually curated Publication Groups as a separate workflow.
- Apply grouping to browsing in the presentation picker. Document selection, the Artifacts browser and export directory layout are outside this change.

## Owning contexts and architecture

Publishing owns Select presentations. Reuse the authenticated Logseq read boundary and native publication identity. The desktop picker drives selection and the existing export pipeline consumes the selected keys.

## Capabilities

### New Capabilities

- `presentation-selection` owns the desktop process and requirements for browsing presentations by parent page.

### Modified Capabilities

None.

## Decisions and risks

Use Logseq page UUIDs to identify groups, including distinct same-title pages. Verify page and block ancestry on the supported Logseq 2.0.2 host using the same authenticated API that Publisher uses. The user guide's First export procedure needs the new browsing option. The owned implementation map needs a selection binding; the change fits the existing system-wide views.
