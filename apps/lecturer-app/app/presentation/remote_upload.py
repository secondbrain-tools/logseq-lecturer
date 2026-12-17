"""Generalized runtime tool execution — tool path resolution, command building, and subprocess.

Provides pure-logic (no UI) functions: tool-path resolution with platform autoselect,
and streaming subprocess execution returning a typed result.
"""

from __future__ import annotations

import threading
import os
import platform
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable

from app.template_architecture import ArtifactManifest, ArtifactType, RuntimeTool, TemplateCatalog


# ── ToolResult ──────────────────────────────────────────────────────────────


@dataclass
class ToolResult:
    """Result of running a runtime tool binary."""

    returncode: int = 0
    output_lines: list[str] = field(default_factory=list)
    error: str = ""

    @property
    def success(self) -> bool:
        return self.returncode == 0 and not self.error


# ── Tool path resolution ────────────────────────────────────────────────────


def _platform_key() -> tuple[str, str, str]:
    """Return (os_key, arch, extension) for the current platform.

    Normalizes common aliases:
        x86_64 / amd64  → amd64
        aarch64 / arm64  → arm64
    """
    os_key = platform.system().lower()
    arch = platform.machine().lower()
    if arch in ("x86_64", "amd64"):
        arch = "amd64"
    elif arch in ("aarch64", "arm64"):
        arch = "arm64"
    extension = ".exe" if os_key == "windows" else ""
    return os_key, arch, extension


def _is_executable(path: Path) -> bool:
    """Return True if *path* exists and is executable by the current user."""
    return path.is_file() and os.access(str(path), os.X_OK)


def resolve_tool_path(
    manifest: ArtifactManifest,
    tool: RuntimeTool,
    config: dict[str, Any] | None = None,
) -> str | None:
    """Return the absolute path to the best binary for *tool* in *manifest*, or None.

    Resolution order:
    1. **Config override** (if *config* provided):
       ``config["runtime-options"][<runtime_id>]["tools"][<tool_name>]["binary-path"]``
    2. **Platform autoselect** from the declaring runtime's source directory
       (``manifest.source``):
       - ``<source>/<binary>-<os>-<arch>[.exe]``  (preferred)
       - ``<source>/<binary>[.exe]``               (fallback)

    Returns ``None`` when no executable binary is found.
    """
    source_dir = Path(manifest.source) if manifest.source else None

    # 1. Config override
    if config is not None and manifest.id is not None:
        runtime_options = config.get("runtime-options", {})
        if isinstance(runtime_options, dict):
            rid_opts = runtime_options.get(manifest.id, {})
            if isinstance(rid_opts, dict):
                tools_opts = rid_opts.get("tools", {})
                if isinstance(tools_opts, dict):
                    tool_opts = tools_opts.get(tool.name, {})
                    if isinstance(tool_opts, dict):
                        override = str(tool_opts.get("binary-path", "")).strip()
                        if override:
                            resolved = Path(override).expanduser().resolve()
                            if not _is_executable(resolved):
                                return None
                            return str(resolved)

    # 2. Platform autoselect from the manifest's source directory
    if source_dir is None or not source_dir.is_dir():
        return None

    os_key, arch, extension = _platform_key()
    platform_key = f"{os_key}-{arch}"

    candidates = [
        source_dir / f"{tool.binary}-{platform_key}{extension}",
        source_dir / f"{tool.binary}{extension}",
    ]

    for candidate in candidates:
        if _is_executable(candidate):
            return str(candidate)

    return None


# ── Execution ───────────────────────────────────────────────────────────────


def run_tool(
    tool_path: str,
    args: list[str],
    *,
    on_line: Callable[[str], None] | None = None,
    timeout: float = 120,
) -> ToolResult:
    """Run a tool binary with *args* and return a structured result.

    Lines from stdout/stderr are yielded through ``on_line`` (if given) as they
    arrive.  A timeout kills the subprocess and populates ``error``.
    """
    cmd = [tool_path] + list(args)
    output_lines: list[str] = []

    # --- Run subprocess -------------------------------------------------------
    returncode = -1
    try:
        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
        )

        # Use a thread to read stdout (so we can enforce a total timeout)
        read_done = threading.Event()

        def _reader():
            nonlocal returncode
            try:
                assert proc.stdout is not None
                for line in proc.stdout:
                    line = line.rstrip("\n\r")
                    output_lines.append(line)
                    if on_line:
                        on_line(line)
                returncode = proc.wait()
            except Exception:
                pass
            finally:
                read_done.set()

        reader_thread = threading.Thread(target=_reader, daemon=True)
        reader_thread.start()

        if not read_done.wait(timeout=timeout):
            # Timeout — kill and report
            proc.kill()
            reader_thread.join(timeout=2)
            return ToolResult(
                returncode=-1,
                output_lines=output_lines,
                error=f"Tool timed out after {timeout}s",
            )

        reader_thread.join(timeout=2)

    except FileNotFoundError:
        return ToolResult(
            returncode=-1,
            output_lines=output_lines,
            error=f"Tool not found: {tool_path}",
        )
    except OSError as e:
        return ToolResult(
            returncode=-1,
            output_lines=output_lines,
            error=f"Tool failed — {e}",
        )

    if returncode != 0:
        tail = "\n".join(output_lines[-10:]) if output_lines else "(no output)"
        return ToolResult(
            returncode=returncode,
            output_lines=output_lines,
            error=f"Tool returned exit code {returncode}\n{tail}",
        )

    return ToolResult(
        returncode=0,
        output_lines=output_lines,
    )


# ── Deprecated shims (upload-specific) ──────────────────────────────────────


UploadResult = ToolResult  # backward-compatible alias


def resolve_upload_tool_path(
    config: dict[str, Any], catalog: TemplateCatalog | None = None
) -> str | None:
    """DEPRECATED: Use ``resolve_tool_path(manifest, tool, config)`` instead."""
    # Look up the remote-notes-client manifest
    if catalog is None:
        manifest = None
    else:
        manifest = catalog.get("remote-notes-client", ArtifactType.RUNTIME)
    if manifest is None:
        return None

    upload_tool = manifest.tools.get("upload") if manifest.tools else None
    if upload_tool is None:
        return None

    return resolve_tool_path(manifest, upload_tool, config)


def build_upload_command(
    tool_path: str, server_url: str, access_token: str, html_path: str
) -> list[str]:
    """DEPRECATED: Tool args now come from the manifest ``tools[*].args`` list."""
    cmd = [tool_path, "--server-url", server_url, "--html-file", html_path]
    if access_token:
        cmd.extend(["--access-token", access_token])
    return cmd


def run_upload(
    tool_path: str,
    server_url: str,
    access_token: str,
    html_path: str,
    *,
    on_line: Callable[[str], None] | None = None,
    timeout: float = 120,
) -> UploadResult:
    """DEPRECATED: Use ``run_tool()`` directly."""
    import warnings
    warnings.warn(
        "run_upload() is deprecated; use the generalized run_tool() pipeline instead.",
        DeprecationWarning,
        stacklevel=2,
    )
    cmd = build_upload_command(tool_path, server_url, access_token, html_path)
    return run_tool(tool_path, cmd[1:], on_line=on_line, timeout=timeout)
