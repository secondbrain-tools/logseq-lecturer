"""Vendored native contracts. Runtime access never executes Node or imports the extension."""
from functools import lru_cache
from hashlib import sha256
from importlib.resources import files
import json
from types import MappingProxyType

class ContractError(ValueError):pass

def immutable(value):
    if isinstance(value,dict):return MappingProxyType({k:immutable(v) for k,v in value.items()})
    if isinstance(value,list):return tuple(immutable(v) for v in value)
    return value

@lru_cache(maxsize=2)
def load_contracts(*,verify_hashes=False):
    root=files(__package__)
    try:manifest=json.loads(root.joinpath('manifest.json').read_bytes())
    except (OSError,ValueError) as error:raise ContractError('CONTRACT_MANIFEST_MISSING') from error
    if manifest.get('status')!='frozen':raise ContractError('CONTRACT_NOT_FROZEN')
    contracts={}
    for name,digest in manifest['files'].items():
        data=root.joinpath(name).read_bytes()
        if verify_hashes and sha256(data).hexdigest()!=digest:raise ContractError('CONTRACT_DIGEST_MISMATCH: '+name)
        contracts[name]=json.loads(data)
    from .extensions import extend_authoring
    for extension in manifest.get('authoringExtensions',()):
        contracts['authoring-contract.json']=extend_authoring(contracts['authoring-contract.json'],contracts[extension],manifest['files']['authoring-contract.json'])
    return immutable({'manifest':manifest,**contracts})
