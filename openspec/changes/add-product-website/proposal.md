# Proposal: Introduce Logseq Lecturer through a working example

## Why and outcome

A prospective author can try the two-dice lesson and take away the handout before installing Logseq. A maintainer can build the product website from a checkout without starting the graphical Demo graph environment.

## Scope and acceptance

Provide an English landing page and installation guide with an independently built static output for Cloudflare Pages. A visitor can roll 100 times, see the resulting distribution, download the companion PDF and find the setup steps. Refresh the checked-in pair explicitly after generating the Demo graph locally. Keep the existing books, release workflow and generated Lecture formats intact. Hosting administration, deployment, release promotion and a Logseq Web playground are separate work.

## Owning contexts and architecture

Suite foundation owns the website as documentation and example tooling. It consumes Publishing outputs and describes Authoring setup. The product boundaries in the suite implementation map stay intact. The website has a separate build and operating guide. The desktop deployment view remains applicable.

## Capabilities

### New Capabilities

- `product-website/spec.md` covers discovery, installation guidance, example refresh and static delivery.

### Modified Capabilities

The existing Demo graph requirements still apply. Explain external component development and mounting in both tours and the user guide. Let visitors try the same App outside the Presentation and inspect the host code.

## Decisions and risks

The English lesson and guide support starting with English copy. Keep a reviewed pair in Git so ordinary edits need only Node.js. The tradeoffs are repository growth and possible drift between the example and the product. Review the refreshed assets and notices before public distribution. Package availability must be established before offering downloads.
