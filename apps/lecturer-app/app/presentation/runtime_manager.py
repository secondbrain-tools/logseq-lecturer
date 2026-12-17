"""Runtime discovery and owned, generation-scoped session lifecycle."""
from pathlib import Path
from app.template_architecture import TemplateCatalog,ArtifactType
from .sessions import RuntimeSessionService,RuntimeSession,RuntimeLaunch

class PresentationRuntimeManager:
    """UI discovery facade; launching requires an explicit RuntimeSessionService."""
    def __init__(self,config):
        from app.config import resolve_template_roots
        roots=resolve_template_roots(config)
        self.catalog=TemplateCatalog.discover_native(roots)
    def available_runtime_ids(self):
        return tuple(m.id for m in self.catalog.manifests.values() if m.type==ArtifactType.RUNTIME and m.is_presentation_runtime)
    def stop_all(self):
        for service in list(RuntimeSessionService.instances):service.close()
