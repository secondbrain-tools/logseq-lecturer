"""Public native export entrypoint."""
from app.native_processor import NativeProcessor, ExportResult
Processor=NativeProcessor
__all__=["Processor","NativeProcessor","ExportResult"]
