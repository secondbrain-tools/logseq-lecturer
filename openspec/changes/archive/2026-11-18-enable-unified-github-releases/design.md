# Design: Deliver verified artifacts without publication

Implementation uses the boundaries and command map in docs/migration/implementation-map.md. Release CI SHALL build once, qualify downloaded artifacts and provide a verified bundle without creating or publishing a GitHub Release.

CI is modeled on the Doc Agent PR-check/v-tag convention, with exact-byte candidate transfer added for this polyglot suite. Tests exercise real installed resources/compiler and isolated Logseq; unit controls reject invalid imports and stale release receipts. User-doc/releases.md maps tools, prerequisites, actions and outputs. Protected spec/model/ADR publication is staged until integration; pending product qualification prevents premature closure.
