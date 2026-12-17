"""Generate the installed catalog from the reviewed public file inventory."""
import hashlib
import json
import shutil
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

PUBLISHER = Path(__file__).resolve().parents[2]
SUITE = PUBLISHER.parent.parent
sys.path.insert(0, str(PUBLISHER))

from app.template_architecture import TemplateCatalog, TemplateCompositionResolver

INVENTORY = PUBLISHER / "builtin-public-inventory.json"


def main():
    inventory = json.loads(INVENTORY.read_text())
    destination = PUBLISHER / "app/builtin_artifacts"
    with TemporaryDirectory(dir=destination.parent) as directory:
        stage = Path(directory)
        files = {}
        for name, entry in inventory.items():
            relative = Path(name)
            source = SUITE / entry["source"]
            if relative.is_absolute() or ".." in relative.parts:
                raise ValueError(f"Invalid package path: {name}")
            if not source.resolve().is_relative_to(SUITE) or source.absolute() != source.resolve():
                raise ValueError(f"Invalid source path: {entry['source']}")
            data = source.read_bytes()
            digest = hashlib.sha256(data).hexdigest()
            if digest != entry["sha256"]:
                raise ValueError(f"Public resource needs review: {name}")
            target = stage / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
            files[name] = digest
        catalog = TemplateCatalog.discover_native(stage)
        resolver = TemplateCompositionResolver(catalog)
        for target in ("presentation", "document"):
            resolver.resolve(requested_output=target)
        manifest = {
            "version": 1, "files": files,
            "bytes": sum((stage / name).stat().st_size for name in files),
            "artifacts": [{"id": m.id, "type": m.type.value} for m in catalog.manifests.values()],
        }
        marker = "lecturer-builtin-manifest.json"
        (stage / marker).write_text(json.dumps(manifest, indent=2) + "\n")
        if destination.exists():
            if not (destination / marker).is_file():
                raise RuntimeError("BUILTIN_DESTINATION_NOT_OWNED")
            shutil.rmtree(destination)
        stage.rename(destination)


if __name__ == "__main__":
    main()
