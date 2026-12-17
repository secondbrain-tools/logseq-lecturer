# Export-time date integration

The extension does not call or modify an external Python exporter. Add the included `publication_metadata.py` to that application and call it after normalizing Logseq properties.

```python
from datetime import datetime, timezone
from publication_metadata import date_label

# Capture once per job, not once per slide or once per output format.
generated_at = datetime.now(timezone.utc)

# Use canonical choices, not localized labels or graph-local entity IDs.
metadata = {
    'date_mode': 'generation',  # generation | fixed | custom | none
    'date_label': '',           # existing free-text custom label
    'publication_date': None,   # ISO YYYY-MM-DD, date, or journal-day integer
}
rendered_date = date_label(
    metadata,
    generated_at=generated_at,
    timezone='Europe/Berlin',
)
# Pass rendered_date to the presentation/document date-label placeholder.
```

Native Logseq choice values need resolving to canonical keys via the schema manifest/choice UUIDs before this call. A native Publication date stores a journal-node reference, so resolve that node's `block/journal-day` first. Do not pass its database entity ID as a calendar date.

An unset Date source preserves an existing nonblank custom label first, then a fixed date, then falls back to generation. Unknown modes or invalid dates raise an error. Generation mode requires an explicit timezone-aware timestamp; it never silently treats the plugin-install date as the export date.

The JavaScript equivalent is `src/publication-metadata.js`. Both resolvers return an ISO date for generation/fixed modes; formatting/localization can be performed by the renderer after date resolution.
