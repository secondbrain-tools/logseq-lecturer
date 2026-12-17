# Contract verification

These development inputs supply the frozen [runtime contracts](../../app/contracts/README.md).
Run `npm run contracts:check` from the repository root to compare packaged bytes,
verify the approved producer projections and exercise the isolated Python loader.

The [verification input inventory](../../tests/verification-inputs/README.md)
identifies the archived inputs. Historical paths inside the frozen manifest describe
the original capture. The checker resolves the archive by its input fingerprint
and verifies its SHA-256 digest before reading it.

The integration matrix records field and choice obligations by target. A pending
entry does not establish renderer support. Native empty lists and explicit none
choices retain their distinct meanings in the frozen vectors.
