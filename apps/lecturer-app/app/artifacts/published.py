"""The completed output visible to live consumers in the selected output scope."""
from dataclasses import dataclass
from functools import lru_cache
import json
from pathlib import Path

from app.contracts import immutable
from app.logseq.native import NativeDataError
from .current_build import CurrentBuild, CurrentBuildWriter
from .filesystem import canonical, graph_key, relative, sha
from .validation import validate_contract


@dataclass(frozen=True)
class DirectOutput:
    directory: Path
    pointer: object
    manifest: object
    build: CurrentBuild | None = None

    def __post_init__(self):
        object.__setattr__(self, 'pointer', immutable(self.pointer))
        object.__setattr__(self, 'manifest', immutable(self.manifest))


def direct_pointer(manifest, revision):
    return {'generationId': manifest['generationId'], 'revision': revision,
            'manifestSha256': sha(canonical(manifest))}


def _validated_manifest(encoded):
    manifest = json.loads(encoded)
    manifest['generationId'] = manifest.pop('deliveryToken')
    validate_contract(manifest, 'artifact-manifest.schema.json')
    return immutable(manifest), sha(canonical(manifest))


# Repeated reads of exactly the same completed receipt share immutable
# metadata only. Every reader still resolves ownership and checks files.
_cached_manifest = lru_cache(maxsize=8)(_validated_manifest)


def read_direct(writer, identity):
    publication = writer.publication_state(identity)
    if publication is None:
        return None
    directory, state = publication
    manifest = state.get('direct')
    if manifest is None:
        return None
    encoded = json.dumps(manifest, separators=(',', ':'), allow_nan=False)
    read = _cached_manifest if len(encoded) <= 2_000_000 else _validated_manifest
    manifest, digest = read(encoded)
    if state['pending'] or (manifest['graphUuid'], manifest['publicationUuid']) != (
        identity.graph_uuid, identity.publication_uuid
    ) or manifest['graphKey'] != graph_key(identity.graph_uuid):
        raise NativeDataError('ARTIFACT_CURRENT_INTEGRITY_ERROR')
    entrypoints = {
        name: str(directory / relative(record['entrypoint']))
        for name, record in manifest['targets'].items() if 'entrypoint' in record
    }
    build = CurrentBuild(directory, None, entrypoints, 0, 0)
    pointer = {'generationId': manifest['generationId'], 'revision': state['revision'], 'manifestSha256': digest}
    return DirectOutput(directory, pointer, manifest, build)


def reader(artifact_root, output_directory=None):
    from .publisher import GenerationPublisher

    root = Path(artifact_root).absolute()
    writer = CurrentBuildWriter(output_directory, root) if output_directory else None
    return GenerationPublisher(root, cache_roots=[root / '.resource-cache'], build_writer=writer)
