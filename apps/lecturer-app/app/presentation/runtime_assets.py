"""Static resources are packaged during staging; opening never writes a generation."""
from app.renderer.runtime import runtime_resources,stage_runtime_html
from app.renderer.composition_static import staged_composition,StaticComposition
