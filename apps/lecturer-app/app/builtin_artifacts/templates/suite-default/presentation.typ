// Native document shell; the emitter owns content and resolved target settings.
#import "theme.typ": *
#let title = "{{ title }}"
#let subtitle = "{{ subtitle }}"
#set page(
  paper: "a4",
  margin: suite-page-margin,
  numbering: "1",
  header: context {
    if here().page() > 1 {
      align(right, if subtitle != "" { title + [ – ] + subtitle } else { title })
    }
  },
)
#set list(marker: suite-list-marker)
#show heading: it => [#suite-heading-prefix#it]
#show heading: set block(above: suite-heading-above, below: suite-heading-below)
#set columns(gutter: suite-column-gutter)
// Running text is justified; lists, tables and headings are left-aligned.
#set par(justify: true, leading: suite-leading, spacing: suite-paragraph-spacing)
#show selector.or(list, enum, table, heading): set par(justify: false)
//<<content_placeholder_start>>
//<<content_placeholder_end>>
