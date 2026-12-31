# Proposal: Render Bermaid diagrams

## Why and outcome

A lecturer who switched to Bermaid for Logseq preview cannot generate slides. The app rejects the macro and calls it an internal problem. The existing Mermaid macro also lacks output conversion. Generate should use the saved diagram source in both outputs, independently of the editor preview.

## Scope and acceptance

A Slide containing `{{renderer :bermaid, 445}}` and a child flowchart produces one diagram, not source text. The unsized form, Mermaid code blocks and corresponding Mermaid renderers share this behavior. A missing source or local converter needs a located remedy. Editor zoom, theme parity, arbitrary plugin execution and changes to Draw.io conversion are out of scope.

## Owning contexts and architecture

Authoring recognizes diagrams during Edit lecture. Publishing owns Plan output and local media conversion in the existing publication paths. The implementation map in suite-foundation and the Media size rules apply.

## Capabilities

### Modified Capabilities

`suite-foundation/spec.md` adds the accepted source representations, output and failure behavior.
