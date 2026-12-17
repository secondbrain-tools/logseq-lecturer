# Fix startup with inherited template roots

## Why
A saved relative template-modules default crashes standalone GUI startup outside the checkout.

## What Changes
Resolve the unavailable legacy default to packaged artifacts in both configuration access and runtime discovery. Keep explicit custom catalog errors and user YAML intact. Extend installed GUI smoke to load inherited settings.

## Capabilities
### Modified Capabilities
- suite-distribution: compatible startup with saved settings.

## Impact
Configuration adapter, runtime discovery facade, isolated tests and installed smoke; no graph/wire identity changes.
