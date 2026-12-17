## MODIFIED Requirements

### Requirement: Capture snapshot and plan output

Publishing SHALL read native snapshot inputs and plan target-specific output using the packaged contracts, without loading plugin source at runtime.

Publishing SHALL admit a native host reporting a numeric three-component Logseq version from 2.0.0 inclusive to 3.0.0 exclusive when the authenticated API identifies a DB-capable host, the open DB graph has the required identity and path, and the connection capability checks pass. Hosts outside the version range and hosts that fail a connection check SHALL establish no snapshot session.

#### Scenario: Connect across the Logseq DB 2.x range

- **WHEN** Publisher connects to a DB host reporting 2.0.0, 2.0.1, 2.0.2, 2.0.3, or 2.1.0 with valid credentials and successful graph and capability checks
- **THEN** Publisher establishes a session carrying the reported version and the open graph UUID, and can read a page from that session

#### Scenario: Reject unsupported major versions

- **WHEN** the authenticated host reports version 1.99.0 or 3.0.0
- **THEN** Publisher reports NATIVE_HOST_INCOMPATIBLE and leaves no active session

#### Scenario: Reject a DB host whose capabilities are unavailable

- **WHEN** a 2.0.3 DB host answers the connection probe for native property definitions without a list
- **THEN** Publisher reports NATIVE_CAPABILITY_UNAVAILABLE and leaves no active session

#### Scenario: Reject a file graph

- **WHEN** the host reports 2.0.3 with DB support but the open graph is a file graph
- **THEN** Publisher reports NATIVE_DB_GRAPH_REQUIRED and leaves no active session

#### Scenario: Run installed Publisher without Node

- **WHEN** an installed Publisher is given a captured publication and Node is absent
- **THEN** normalization and compilation use packaged Python/resources
