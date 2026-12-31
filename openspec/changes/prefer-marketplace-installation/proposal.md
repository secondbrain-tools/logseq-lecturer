# Proposal: Install Lecturer from the Logseq Marketplace

## Why and outcome

Logseq lists [Lecturer in its Marketplace](https://github.com/logseq/marketplace/blob/master/packages/logseq-lecturer/manifest.json). The website and README still recommend downloading a ZIP. The guide sends readers from a brief Marketplace mention past build instructions and Developer mode. Its update procedure assumes everyone has a plugin folder.

Make the shortest path clear. An author can install Lecturer inside Logseq, get the matching desktop app and confirm that it reads the intended graph. Someone updating a Marketplace installation can keep using Logseq to manage it.

## Proposed opening for the installation page

> **Install Lecturer in Logseq**
>
> Open a native DB graph in Logseq 2.x. In the Logseq Marketplace, search for **Lecturer** and install it. Under **Installed**, check that Lecturer is enabled and note its version.
>
> **Get the desktop app**
>
> The plugin lets you write your Lecture. To generate slides and PDF handouts on Linux x86-64, download the AppImage from the [release that matches your plugin version](https://github.com/secondbrain-tools/logseq-lecturer/releases).
>
> **Prepare your graph and connect**
>
> Follow [Install and connect](../../../user-doc/install.md) to review the changes in **Lecturer › Setup** and connect the desktop app. Back up existing work before confirming changes. Press **F5** in the app and check for **Logseq: connected** and the name of your graph.

## Scope and acceptance

Keep the existing upgrade warning before the new path. Offer a manual installation when the Marketplace is unavailable and a separate source build when no published pair is available. Neither fallback appears as the next required step after Marketplace installation. Keep one detailed procedure in the guide. The [design](design.md) maps the shorter website route, associated documentation and verification.

## Owning contexts and architecture

Suite foundation owns the static site. Authoring still owns Install schema. The separate desktop app still connects through the local HTTP API. This proposal changes guidance and its tests only. It leaves packaging, release qualification, submission, deployment and product behavior alone.

## Capabilities

### Modified Capabilities

- `product-website` changes [Find the installation path](specs/product-website/spec.md) to give Marketplace installation priority while keeping the alternatives discoverable.

## Decisions and risks

The [catalog entry](https://github.com/logseq/marketplace/blob/master/plugins.json#L2857-L2870) identifies the DB-only plugin `logseq-lecturer` from `secondbrain-tools/logseq-lecturer`. Listing confirms discovery. A real installation, version check and connection still need verification during Apply. If a matching desktop release is missing, avoid pairing the plugin with a different version.
