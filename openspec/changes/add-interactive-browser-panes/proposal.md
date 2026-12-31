# Add interactive Browser Panes

## Why and outcome

During a live coding demonstration, a lecturer needs to edit code, show the result and consult documentation without losing the running example. Today Lecturer renders each Browser Pane as an independently labelled frame with a fixed height of 380 px. The old Publisher focus toolbar is absent from the native renderer.

A lecturer should be able to keep the editor in place while switching the other side between a running example and its documentation. On another Slide the same example can occupy the available area without any browser controls.

## Scope and acceptance

During *Edit lecture*, prepare a Browser with existing Browser Panes and ordinary Groups. During *Present browser panes*, use tabs, locks, directional splits and temporary groups. Keep up to three pages visible, with addresses optional. Retain the single-pane path. Provide a Live Coding preset with an explicitly enabled code-server and a separately supplied preview. An extra console is optional.

A representative acceptance run changes a sample rate, switches the Sampling and Console group to Docs, restores the live pair with the same value and divider, then shows Sampling alone on another Slide. The editor stays locked during the switch. A separately generated PDF still contains the authored static content.

The change excludes a terminal service, arbitrary command execution from graph text, automatic project installation, a full browser navigation engine, writing live choices back to Logseq and restoration after the presentation session ends.

## Owning contexts and architecture

Authoring owns the typed outline and editing controls. Publishing owns planning, output, runtime session delivery and presentation interaction. Extend the [suite map](../../specs/suite-foundation/architecture/implementation-map.md) using the [selected policy](../../schemas/ddd+arc42+user-doc/templates/architecture-policy.md).

## Capabilities

### New Capabilities

- `interactive-browser-panes` owns the cross-product feature, including its native inputs and the presentation session behavior.

### Modified Capabilities

No existing requirement changes. The [impact assessment](impact.md) identifies reused contracts and the additive schema revision.

## Decisions and risks

The interactive sketches establish the intended interactions, including the corrected Split menu. They simulate destinations. Real frame continuity, access to a private project and handling of sites that refuse embedding need separate proof. The [design](design.md) and [decision assessment](architectural-decisions.md) distinguish proposed product choices from existing capabilities.
