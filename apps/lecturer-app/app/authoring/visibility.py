"""Publishing visibility fallback for explicitly typed Title Slides."""
from .models import Presence

def title_slide_fallback(node):
    slide_type = node.fields.get("slide_type")
    return node.kind == "slide" and getattr(slide_type, "state", None) == Presence.VALUE and slide_type.value == "title"


def visible_in_target(visibility, target):
    return visibility in ("show", target)
