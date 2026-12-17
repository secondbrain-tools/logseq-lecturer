# Design

The Distribution build adapter in scripts/appimage.py removes only the CPython 3.13 x86-64 MarkupSafe accelerator from the staged site-packages directory. Check for its absence through require_slim and exercise the real fallback through Jinja in isolated embedded Python. Keep strip and cache isolation unchanged. The product adapter in scripts/license_inputs.py still compares every installed dependency and native file with the two inventories. Verify the only removed key in each and preserve every remaining digest.

Document the omission for maintainers in licenses/provenance.md. Check it against a real build, the packaged notice and a negative fixture. No user operation, deployment view, contract binding or glossary changes. Integrate the requirement separately and review the suite-foundation implementation map and license qualification evidence at that time.
