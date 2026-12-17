## MODIFIED Requirements

### Requirement: Follow direct output in Preview

For direct mode, Follow preview SHALL resolve and serve the Presentation of the completed Current build through the stable live address, including numbered slide links. The first desktop Preview of an eligible Publication in a session of the desktop application SHALL generate its Presentation before opening it, also when Presentation output is already available, and SHALL use the selected publication mode to request only the Presentation. A later Preview of the same Publication in the same session SHALL open the available output and SHALL generate only when no Presentation output is available. Logseq Lecturer SHALL advertise an edited direct result only after publication succeeds. The latest completed live result remains authoritative across a mode change until a succeeding result is published.

Preview SHALL validate served files against the direct revision it advertises. When a client requests a resource from a superseded direct revision, Logseq Lecturer SHALL serve it only when the current build still has the exact authorized bytes. Otherwise the response SHALL mark the old request unavailable until the client follows the current result. The direct build SHALL support live Preview without exposing a new pinned view. Previously retained pinned Generations remain governed by their retention policy.

When opening an existing direct Presentation, Follow preview SHALL establish the completed publication state and the validity of the HTML entrypoint without reading the full Presentation closure. It SHALL make the requested Slide usable without reading model bytes that the Slide does not use. It SHALL verify other declared files when serving them. An invalid completion record or a missing or invalid entrypoint of a declared completed Presentation SHALL report that result as unavailable. Automatic first-Preview generation remains available for an eligible Presentation that has yet to be published, also after its first Preview in the session.

#### Scenario: Open a later Slide with an unused model in the closure

- **GIVEN** a completed direct Presentation includes a 624 MiB model for another Slide
- **WHEN** the author reopens the stable live address at slide 7, fragment 1, which uses text and an image
- **THEN** slide 7 opens at fragment 1 with its image available, and no bytes of the unused model are read or transferred before the Slide is usable

#### Scenario: Reject changed bytes when a later resource is requested

- **GIVEN** a completed direct build has valid HTML and the resource for a later Slide has been overwritten
- **WHEN** the reader opens a Slide that does not use the affected resource and later requests that resource
- **THEN** the initial Slide is usable and Preview rejects the changed bytes under the published resource address

#### Scenario: Report a missing HTML entrypoint of a completed Presentation

- **GIVEN** a completed direct build still declares an HTML entrypoint whose file was removed, and the author already previewed this Publication in the current session
- **WHEN** the author clicks desktop Preview again
- **THEN** the action reports that the existing Presentation is unavailable and leaves the published revision and other output files unchanged

#### Scenario: Follow a direct export with a changed image

- **WHEN** an author replaces an image and a direct export completes while live Preview is open on slide 7
- **THEN** Preview follows the new build at slide 7 or the last available slide, and an old image request cannot receive the new bytes under the earlier revision's address

#### Scenario: Generate on the first Preview of a session

- **GIVEN** a Publication has a completed direct Presentation from an earlier session, and the author has not previewed it since starting the desktop application
- **WHEN** the author clicks desktop Preview
- **THEN** Lecturer generates the Presentation only, publishes it, and opens the live address on the new build; a second Preview in the same session opens the address without generating
