"""Open validated native artifacts through a generation-aware preview service."""
from contextlib import nullcontext
from pathlib import Path
from app.logseq.native import PublicationIdentity,NativeDataError
from app.artifacts.published import DirectOutput, reader
from .frontend_runtime import open_presentation_frontend_detailed


def _presentation_generation(artifact_root, identity, *, allow_missing=False, output_directory=None):
    """Read the selected committed pointer and manifest without scanning the store."""
    try:
        publisher = reader(artifact_root, output_directory)
        key = publication_identity(identity)
        lock = publisher.lock(key) if output_directory and publisher.build_writer.has_allocation(key) else nullcontext()
        with lock:
            generation = publisher.published(key, verify_files=False)
    except (OSError, ValueError, KeyError, TypeError) as error:
        raise NativeDataError('PRESENTATION_UNAVAILABLE') from error

    status = generation.manifest['targets']['presentation']['status'] if generation is not None else 'not-generated'
    if allow_missing and status == 'not-generated':
        return None
    if status not in ('fresh', 'stale'):
        raise NativeDataError('PRESENTATION_UNAVAILABLE')
    return generation


def committed_generation(artifact_root, identity, *, allow_missing=False, output_directory=None):
    generation = _presentation_generation(artifact_root, identity, allow_missing=allow_missing, output_directory=output_directory)
    if generation is None:
        return None
    return generation.pointer, generation.manifest


def presentation_html_path(identity,export_dir,config=None):
    config = config or {}
    root = Path(config.get('artifact-root') or Path(export_dir) / 'artifacts')
    generation = _presentation_generation(root, identity, output_directory=export_dir)
    return str(generation.directory / generation.manifest['targets']['presentation']['entrypoint'])


def publication_identity(value):
    if isinstance(value,PublicationIdentity):return value
    if not isinstance(value,str) or len(value.split('/'))!=2:raise NativeDataError('PUBLICATION_IDENTITY_REQUIRED')
    return PublicationIdentity(*value.split('/'))


def open_committed_presentation(publisher,identity,preview,config,*,enabled_runtimes=(),frontend=None):
    identity=publication_identity(identity);committed=publisher.published(identity, verify_files=False)
    if committed is None or committed.manifest['targets']['presentation']['status'] not in ('fresh','stale'):raise NativeDataError('PRESENTATION_UNAVAILABLE')
    # Preview/session ownership is explicit. No template, HTML or runtime asset
    # is read from a mutable checkout or written beneath committed.directory.
    from .service_catalog import opening_options
    url=preview.open_publication(identity,enabled_runtimes=tuple(enabled_runtimes),**opening_options(config,identity))
    launch=(frontend or open_presentation_frontend_detailed)(url,committed.manifest['displayTitle'],config)
    return {'url':url,'generationId':None if isinstance(committed, DirectOutput) else committed.manifest['generationId'],'launch':launch}


def open_detached_presentation(artifact_root,identity,config,*,enabled_runtimes=(),frontend=None,output_directory=None):
    from .server_registry import ensure_detached_server,open_publication
    identity=publication_identity(identity)
    directory = output_directory or config.get('output-dir')
    output = _presentation_generation(artifact_root, identity, output_directory=directory)
    public_config = {k:v for k,v in config.items() if k != "_workspace-opening"}
    server = ensure_detached_server(artifact_root, public_config, output_directory=directory)
    from .service_catalog import opening_options
    url = open_publication(server, identity, enabled_runtimes=enabled_runtimes, **opening_options(config,identity))
    launch = (frontend or open_presentation_frontend_detailed)(url, output.manifest['displayTitle'], public_config)
    return {'url': url, 'generationId': None if isinstance(output, DirectOutput) else output.manifest['generationId'], 'launch': launch}
