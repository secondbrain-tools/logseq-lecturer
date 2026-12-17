"""The Lecturer namespace in a Logseq DB graph.

This module is the app's only home for the plugin-namespaced idents that the
Lecturer plugin creates (see the authoring contract's ``pluginId`` and field
``apiKey`` values). Other modules build idents through it instead of repeating
literals, so the namespace can be checked in one place."""

PLUGIN_ID = 'logseq-lecturer'
KEY_PREFIX = 'logseq_lecturer_'
PROPERTY_PREFIX = f':plugin.property.{PLUGIN_ID}/'
CLASS_PREFIX = f':plugin.class.{PLUGIN_ID}/'


def property_ident(api_key):
    """Return the DataScript attribute of a contract field's ``apiKey``."""
    return PROPERTY_PREFIX + api_key


def field_ident(key):
    """Return the DataScript attribute of a contract field ``key``."""
    return PROPERTY_PREFIX + KEY_PREFIX + key


def is_property_ident(value):
    """Tell whether an attribute belongs to the Lecturer property namespace."""
    return str(value).startswith(PROPERTY_PREFIX)


def local_name(api_key):
    """Strip the Lecturer key prefix from a property's local name."""
    return api_key.removeprefix(KEY_PREFIX)
