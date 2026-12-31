# Proposal: Bundle diagram converters in the Linux AppImage

## Why and outcome

A lecturer installing the AppImage should not have to find matching converter releases for Mermaid, Bermaid or Draw.io. Include the two offline tools with the application. Keep video conversion on the host.

## Scope and acceptance

A relocated AppImage installation with neither diagram command on PATH can make both diagrams. FFmpeg remains external. Existing standalone wheel installations, explicit Draw.io settings and Chromium for Document rendering stay supported. No new plugin resources or user downloads at runtime are required.

## Owning contexts and architecture

Distribution owns the AppDir, release materials and qualification. Publishing binds the converters for Plan output and publication through existing media adapters. Reuse the suite-foundation implementation map and the unintegrated render-bermaid-diagrams change as the input baseline.

## Capabilities

### Modified Capabilities

The suite-distribution delta adds the diagram tools to the Linux package and its qualification.
