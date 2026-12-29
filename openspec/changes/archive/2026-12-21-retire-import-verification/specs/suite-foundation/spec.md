## REMOVED Requirements

### Requirement: Preserve a traceable monorepo snapshot

**Reason**: The repository import is complete and no longer supplies the basis for reviewing edits.
**Migration**: Replace the historical inventory check with current contract and architecture checks in the suite and release workflows.

## ADDED Requirements

### Requirement: Verify current suite boundaries

The suite SHALL verify all three published producer projection hashes against the latest applicable approved revisions, reproduce the frozen runtime contracts and reject new or obsolete dependency exceptions independently of historical import files.

#### Scenario: An export is reformatted

- **WHEN** a newline is appended to the published schema manifest without a revised approval
- **THEN** the contract check fails and names schema-manifest.json even though the parsed JSON is unchanged

#### Scenario: A reviewed dependency disappears

- **WHEN** an application module removes its last import of an adapter listed as an exception
- **THEN** the architecture check reports the obsolete allowance until it is removed

## MODIFIED Requirements

### Requirement: Keep proof logs out of the repository
A proof log is the report that a proof, qualification or live-test run writes, such as case results, capability tables, host versions, screenshots and command output. Proof logs SHALL be development output: tools SHALL write them below the ignored folder `output/proof-logs/`, and the repository SHALL NOT track them. Release CI SHALL keep the proof logs of its runs as workflow artifacts.

The repository SHALL keep the frozen contract baseline and pinned proof inputs. The tracked check-input inventory SHALL identify each input and its reader.

#### Scenario: Requalify a template
- **WHEN** the maintainer runs `proof_templates.py --template suite-default`
- **THEN** `templates.json` and `suite-default-capabilities.json` are written below `output/proof-logs/` and the report creates no tracked files

#### Scenario: Run the checks without proof logs
- **WHEN** a fresh checkout contains no proof log
- **THEN** `npm run check` and `npm test` pass and no report appears in the tracked verification inputs.

#### Scenario: Keep release qualification logs
- **WHEN** release CI runs `python3 scripts/release.py native`
- **THEN** the proof logs of that run are uploaded in the workflow artifact `qualification-native` under `native-evidence/`, and the run commits nothing to the repository

