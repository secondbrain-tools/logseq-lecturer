"""Application boundary for creating an independent template artifact."""

import re


def copy_template(source_id, new_id, destination, *, occupied_ids, read_template, publish_template):
    if not re.fullmatch(r"[a-z0-9][a-z0-9._-]*", new_id):
        raise ValueError("Enter a valid lowercase template ID.")
    if new_id == source_id or new_id in occupied_ids:
        raise ValueError(f"Template ID already in use: {new_id}")
    manifest, files = read_template(source_id)
    manifest = {**manifest, "id": new_id, "aliases": []}
    return publish_template(destination, new_id, manifest, files)
