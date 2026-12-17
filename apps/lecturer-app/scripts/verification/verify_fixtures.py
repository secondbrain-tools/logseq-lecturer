#!/usr/bin/env python3
"""Verify preserved M0-03 bytes and native identity/content invariants offline."""
from pathlib import Path
import hashlib
import json

root = Path(__file__).resolve().parents[2]
manifest = json.loads((root / "tests/fixtures/logseq2/manifest.json").read_text())
capture = (root / manifest["capture"]).resolve()
assert capture.is_relative_to(root / "tests/fixtures/logseq2"), "Fixture path escaped its root"
for name, expected in manifest["hashes"].items():
    assert Path(name).name == name, "Unsafe fixture filename"
    assert hashlib.sha256((capture / name).read_bytes()).hexdigest() == expected, name
assert hashlib.sha256(json.dumps(manifest["hashes"], separators=(",", ":")).encode()).hexdigest() == manifest["captureHash"]
data = json.loads((capture / "native.json").read_text())
negative = json.loads((capture / "synthetic-negative.json").read_text())
nodes = data["captures"]
raw = lambda role: nodes[role]["raw"]
assert data["inputFingerprint"] == manifest["inputFingerprint"]
assert data["hostVersion"] == "2.0.2"
assert len(data["nativeGraphIdentity"]) == 1
assert len(data["nativeGraphIdentity"][0][0][":kv/value"]) == 36
assert "not live host captures" in negative["provenance"]
for role, node in nodes.items():
    assert node["provenance"].startswith("observed from real Logseq")
    assert node["uuid"] == node["raw"]["uuid"], role
assert raw("blockPublication")["title"] == raw("duplicatePublication")["title"]
assert raw("blockPublication")["uuid"] != raw("duplicatePublication")["uuid"]
assert raw("renamedChoice")["title"] == "Fixture renamed Card"
assert raw("firstContent")["title"] == "The first actual content block must survive export."
assert raw("outsidePage")["id"] in {v["id"] for v in raw("outsideRef")["refs"]}
assert raw("outsideBlock")["id"] in {v["id"] for v in raw("outsideRef")["refs"]}
assert data["missingTarget"]["response"] is None
assert data["emptyOutputs"]["emptyPresence"] is False
assert data["emptyOutputs"]["missingPresence"] is False
assert raw("embed.first")["link"]["id"] == raw("embed.repeated")["link"]["id"] == raw("embed.target")["id"]
assert raw("embed.first")["uuid"] != raw("embed.repeated")["uuid"]
assert len(data["nativeNegativeEmbeds"]["positiveControl"]["raw"]) == 1
for case in data["nativeNegativeEmbeds"]["cases"]:
    assert case["error"] is None, case["kind"]
    values = [row[0] for row in case["raw"]]
    if case["kind"] == "self":
        assert len(values) == 1 and values[0]["link"]["id"] == values[0]["id"]
    else:
        assert len(values) == 2
        assert values[0]["link"]["id"] == values[1]["id"]
        assert values[1]["link"]["id"] == values[0]["id"]
assert raw("source.book.author.0")["order"] < raw("source.book.author.1")["order"] < raw("source.book.editor")["order"]
assert data["authoring"]["sourceMapping"]["status"].startswith("provisional")
for kind in ("png", "mp4", "drawio"):
    asset = data["assets"][kind]
    assert asset["nativeRaw"][":logseq.property.asset/type"] == kind
    assert asset["nativeRaw"][":logseq.property.asset/checksum"] == asset["sha256"]
    assert asset["bytes"] == (capture / asset["sourceFile"]).stat().st_size
    assert asset["nativeFilename"] == f"{asset['uuid']}.{kind}"
assert set(negative["cases"]) == {"selfEmbed", "cyclicEmbeds"}
print(f"Verified {len(nodes)} real native captures, all preserved file hashes, native assets/references, ordered sources, and explicit synthetic negatives.")
