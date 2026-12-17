"""Exporter integration helper for Lecturer schema v3 (Python 3.10+).

Inputs must already be normalized from Logseq entities to canonical choice keys
and plain values. In particular, resolve the native Date reference to an ISO
string or its journal-day number. This module does not read or mutate a graph.
Call once per export job with a shared timezone-aware generation timestamp.
"""
from __future__ import annotations
from datetime import date, datetime
from typing import Any, Mapping
from zoneinfo import ZoneInfo

def date_label(values: Mapping[str, Any], *, generated_at: datetime | None = None,
               timezone: str = 'UTC') -> str:
    """Resolve symbolic generation/fixed/custom/none modes without storing dates."""
    mode = values.get('date_mode')
    label = values.get('date_label')
    fixed = values.get('publication_date')
    if not mode:
        mode = 'custom' if isinstance(label, str) and label.strip() else 'fixed' if fixed else 'generation'
    if mode == 'none':
        return ''
    if mode == 'custom':
        return '' if label is None else str(label)
    if mode == 'fixed':
        if isinstance(fixed, datetime):
            raise ValueError('Use a calendar date, not a datetime, for publication_date.')
        if isinstance(fixed, date):
            return fixed.isoformat()
        text = str(fixed)
        if len(text) == 8 and text.isdigit():
            text = f'{text[:4]}-{text[4:6]}-{text[6:]}'
        if len(text) != 10:
            raise ValueError('publication_date must be an ISO date or journal-day number.')
        return date.fromisoformat(text).isoformat()
    if mode != 'generation':
        raise ValueError(f'Unsupported Date source: {mode!r}')
    if generated_at is None or generated_at.utcoffset() is None:
        raise ValueError('Date of generation needs an explicit timezone-aware export timestamp.')
    return generated_at.astimezone(ZoneInfo(timezone)).date().isoformat()
