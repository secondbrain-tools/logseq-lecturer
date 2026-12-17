"""Render only the bytes accepted by composition acquisition."""
from collections.abc import Mapping
from types import MappingProxyType
from app.contracts import immutable
from app.logseq.native import NativeDataError

def resource(bundle,name,read_default):
    if bundle is None:return read_default()
    data=bundle.get(name)
    if not isinstance(data,bytes):raise NativeDataError('CAPTURED_RENDERER_RESOURCE_REQUIRED',name)
    return data

class SnapshotBundle(Mapping):
    def __init__(self, snapshot):
        self._resources = MappingProxyType({r.relative_path.as_posix(): r for r in snapshot.resources})

    def __iter__(self):
        return iter(self._resources)

    def __len__(self):
        return len(self._resources)

    def __contains__(self, name):
        return name in self._resources

    def __getitem__(self, name):
        return self._resources[name].read_bytes()


def snapshot_bundle(snapshot):
    return SnapshotBundle(snapshot)


def freeze_bundle(bundle):
    if bundle is None or isinstance(bundle, SnapshotBundle):
        return bundle
    return immutable(dict(bundle))
