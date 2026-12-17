"""Structured, graph-scoped preflight diagnostics without request credentials."""
from collections.abc import Mapping
from dataclasses import dataclass,field as dataclass_field
from .serialization import model_data

# generation-notices, "Report the PDF form of a Presentation feature as information":
# the Document shows these features in the form a PDF supports. That is the designed
# output, not a fallback, so the notice is information. Every other notice of the
# document renderer or of a capability fallback is a warning.
DOCUMENT_ADAPTATIONS=frozenset({
    'DOCUMENT_VIDEO_STATIC','DOCUMENT_DIAGRAM_STATIC','DOCUMENT_ANIMATION_STATIC',
    'DOCUMENT_CODE_HIGHLIGHTS_STATIC','DOCUMENT_CODE_NATURAL_HEIGHT','DOCUMENT_TABLE_PRINT_SURFACE',
    'DOCUMENT_MEDIA_BORDER_STANDARD','DOCUMENT_MEDIA_SHADOW_OMITTED','DOCUMENT_MEDIA_BLEND_NORMAL',
    'DOCUMENT_ROWS_NATURAL_FLOW','DOCUMENT_ROW_TRACKS_NATURAL_FLOW','DOCUMENT_CENTERED_STACK_NATURAL_FLOW',
    'DOCUMENT_PLACEMENT_NATURAL_FLOW','DOCUMENT_BROWSER_STATIC',
})

def notice_severity(code:str)->str:
    """Severity of a notice that rendering or a capability fallback reports."""
    return 'info' if code in DOCUMENT_ADAPTATIONS else 'warning'

@dataclass(frozen=True)
class SourceLocation:
    """Where in the captured Lecture outline a Diagnostic applies.

    ``chapter`` is ``(number, title)``; ``slide`` is ``(reference, title)`` where
    ``reference`` is the Slide reference number or ``None`` when unknown.
    ``relation`` is ``'inside'`` for the enclosing Slide or ``'after'`` for the
    nearest preceding Slide of content outside every Slide.
    """
    node_uuid:str
    publication_title:str=''
    chapter:tuple|None=None
    slide:tuple|None=None
    relation:str='inside'
    excerpt:str=''
    field_key:str|None=None
    field_title:str|None=None

@dataclass(frozen=True)
class Diagnostic:
    code:str
    graph_uuid:str
    publication_uuid:str
    node_uuid:str|None=None
    field:str|None=None
    target:str|None=None
    severity:str='error'
    message:str=''
    location:SourceLocation|None=None
    params:Mapping=dataclass_field(default_factory=dict)
@dataclass(frozen=True)
class DiagnosticReport:
    diagnostics:tuple[Diagnostic,...]=()
    resolutions:tuple=()
    @property
    def errors(self):return tuple(v for v in self.diagnostics if v.severity=='error')
    def to_dict(self):return model_data(self)
    def raise_if_errors(self):
        if self.errors:raise PreflightError(self)
class PreflightError(ValueError):
    def __init__(self,report):
        self.report=report
        super().__init__('; '.join(d.code+(' ['+d.target+']' if d.target else '')+(' ('+d.node_uuid+')' if d.node_uuid else '') for d in report.errors))
