# Complete release license qualification

## 1. Native evidence

- [x] 1.0 Replace the maintainer name with an explicit approval flag. Verify that pending items, missing evidence and a stale inventory block approval. Update the review instructions.
- [x] 1.1 Complete predecessor task 1.3. Snapshot protected paths and preserve dirty work. Reconcile all four product inputs and exported resources with upstream package evidence, the pinned launcher, notices, omitted tools and redistribution terms. Resolve gaps and record explicit approval against the reviewed digest. Test missing and stale evidence.
- [x] 1.2 Omit the Berkeley DB extension from the AppImage, reconcile native fingerprints, verify SQLite in the isolated interpreter and check a rebuilt distribution.
- [x] 1.3 Apply the chosen MIT license to project-owned template and export resources, preserve other grants and verify packaged and relocated notices.
- [x] 1.4 Verify the four upstream packages as review units, retain transitive SBOM information and test missing and changed license evidence.
- [x] 1.5 Verify the pinned launcher as an upstream artifact, test changed launcher bytes and preserve source delivery and explicit approval.

## 2. Mounted launcher

- [x] 2.1 Complete predecessor task 2.4. Verify the delivered launcher sources and instructions, rebuild with a marked libfuse in isolation and demonstrate successful mounted startup with the unchanged payload on both target platforms.

## 3. Production verification and evidence

- [x] 3.0 Fix the relocated AppRun failure with an empty PATH. Check argument forwarding and the working directory, rebuild the AppImage and candidate and repeat local installed qualification.
- [x] 3.1 Complete predecessor task 3.2. Exercise production candidate creation, installed and native jobs, receipt rejection, assembly, checksums and read-only verification as described in design.md. Test changed companions after qualification. Check instructions and books, record evidence and limitations in verification.md and prepare integration.json. Leave publication manual.
- [x] 3.2 Deliver one corresponding source archive. Verify matching launcher inputs, the updated embedded notice, stale asset rejection, the nested rebuild procedure and local installed qualification.

## Integration handoff

The owner authorized synchronization and archival after the 0.10.0 release. The [verification record](verification.md) documents the review against the [design](design.md). The [integration receipt](integration.json) records the final targets and checksums. Run the closure gate before moving the change.
