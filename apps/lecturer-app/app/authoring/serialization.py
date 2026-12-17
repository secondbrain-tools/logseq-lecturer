"""Explicit serialization of canonical data; snapshots and native IDs stay separate."""
from dataclasses import fields,is_dataclass
from collections.abc import Mapping
from enum import Enum
import json

def model_data(value):
    if isinstance(value,Enum):return value.value
    if is_dataclass(value):return {f.name:model_data(getattr(value,f.name)) for f in fields(value)}
    if isinstance(value,Mapping):return {str(k):model_data(v) for k,v in value.items()}
    if isinstance(value,(tuple,list)):return [model_data(v) for v in value]
    if value is None or isinstance(value,(str,int,float,bool)):return value
    raise TypeError('NONCANONICAL_MODEL_DATA: '+type(value).__name__)

def model_bytes(value):return json.dumps(model_data(value),sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
