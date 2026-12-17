## ADDED Requirements

### Requirement: Choose Tone independently of View

Authoring SHALL offer the following two ordered groups as one single-valued Tone for shared, Presentation, Document and applicable default settings. Publishing SHALL honour each value with existing target and default precedence. The plugin and Suite Default SHALL use these distinct local SVG shapes. The default palette SHALL use the indicated colour families, with contrast adjusted for the surface. Themes MAY override output colours independently.

| General Tone | Icon | Colour |
| --- | --- | --- |
| Neutral | circle in the picker only | Grey |
| Info | info-circle | Blue |
| Success | circle-check | Green |
| Warning | alert-triangle | Orange |
| Danger | alert-octagon | Red |
| Important | exclamation-circle | Violet |
| Tip | bulb | Gold |

| Teaching Tone | Icon | Colour |
| --- | --- | --- |
| Question | help-circle | Teal |
| Exercise | pencil | Indigo |
| Solution | key | Green |
| Definition | book | Blue |
| Example | flask | Teal |
| Summary | list-check | Violet |

#### Scenario: Override just the Document
- **WHEN** a Card has shared Question and Document Solution and its shared View changes to Plain
- **THEN** the Slide shows a question mark and the Document shows a key, both on Plain content.

#### Scenario: Distinguish two green choices offline
- **WHEN** an author opens the installed plugin and exports Success and Solution without a network connection
- **THEN** the picker and both Suite Default outputs distinguish a circled check from a key even with the same green.

### Requirement: Simplify the installed vocabulary without modifying authored content

Install schema SHALL retain Plain, Card, Callout, Statement and Hero as content Views, all nine Table Views and Block.Quote with attribution. It SHALL omit Block.Callout, Block.Question, Block.Exercise, callout_kind, the legacy Views support, compact, definition, example, question, quote, panel, compare, flow, timeline, split and table, and the Tones caution and failure. It SHALL preserve retained identities including the reactivated Tip and Question Tones. Neither installation nor opening an editor SHALL delete or rewrite old graph data. Authoring and Publishing SHALL identify removed inputs with a warning and ignore them for resolution without inferring replacements.

#### Scenario: Distinguish old identities
- **WHEN** an existing Block stores View question and Tone tip
- **THEN** the obsolete View is reported and skipped, the bulb is rendered for Tip and the graph still contains both original values.

#### Scenario: Keep a real Callout
- **WHEN** a graph has one old Block.Callout with callout_kind warning and another ordinary Block with View Callout and Tone Warning
- **THEN** the first reports its removed inputs without acquiring a new Tone and the second retains its side marker and triangle.
