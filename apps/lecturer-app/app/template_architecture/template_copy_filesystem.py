"""Filesystem bindings for the Copy template operation."""

import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

import yaml

from .builtin import builtin_directory
from .catalog import TemplateCatalog
from .models import ArtifactType


def read_builtin_template(source_id):
    source = TemplateCatalog.discover_native(builtin_directory()).require_exact(
        source_id, ArtifactType.TEMPLATE
    )
    manifest = yaml.safe_load(source.manifest_path.read_bytes())
    files = {}
    names = source.include_paths
    if names is None:
        names = (path.relative_to(source.source).as_posix() for path in source.source.rglob("*") if path.is_file())
    for name in names:
        path = Path(name)
        candidate = source.source / path
        if (path.is_absolute() or ".." in path.parts or candidate != candidate.resolve()
                or not candidate.resolve().is_relative_to(source.source.resolve())):
            raise ValueError(f"Invalid template resource: {name}")
        if name != source.manifest_path.name:
            files[path] = candidate.read_bytes()
    readme = source.source / "README.md"
    if readme.is_file() and not readme.is_symlink():
        files.setdefault(Path("README.md"), readme.read_bytes())
    return manifest, files


def publish_template(root, new_id, manifest, files):
    root = Path(root).resolve()
    category = root / "templates"
    if root.is_relative_to(builtin_directory().resolve()) or category.is_symlink():
        raise ValueError("Choose a writable custom catalog.")
    category.mkdir(parents=True, exist_ok=True)
    for existing in category.iterdir():
        if not existing.is_dir():
            continue
        for marker in ("manifest.yaml", "manifest.yml", "manifest.json"):
            candidate = existing / marker
            if candidate.is_file():
                data = yaml.safe_load(candidate.read_bytes())
                if isinstance(data, dict) and data.get("type") == "template" and data.get("id") == new_id:
                    raise ValueError(f"Template ID already in use: {new_id}")
                break
    destination = category / new_id
    with TemporaryDirectory(prefix=".template-copy-", dir=root) as temp:
        stage = Path(temp)
        artifact = stage / "templates" / new_id
        artifact.mkdir(parents=True)
        for path, contents in files.items():
            target = artifact / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(contents)
        marker = "manifest.yaml"
        (artifact / marker).write_text(yaml.safe_dump(manifest, sort_keys=False), encoding="utf-8")
        TemplateCatalog.discover_native(stage).require_exact(new_id, ArtifactType.TEMPLATE)
        destination.mkdir()
        try:
            for child in artifact.iterdir():
                if child.name != marker:
                    child.rename(destination / child.name)
            (artifact / marker).rename(destination / marker)
        except OSError:
            shutil.rmtree(destination)
            raise
    return destination
