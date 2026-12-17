from enum import Enum


class GenerationMode(Enum):
    PRESENTATION_ONLY = "presentation_only"
    DOCUMENT_ONLY = "document_only"
    BOTH = "both"
