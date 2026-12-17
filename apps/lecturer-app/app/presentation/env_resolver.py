"""Environment variable resolution for template manifest {env.NAME} placeholders.

Provides a lightweight .env file parser and variable resolver that follows
a priority chain: os.environ > config.yaml env > .env file > manifest default.
"""

from __future__ import annotations

import os
import re
from pathlib import Path
from typing import Optional


class EnvResolver:
    """Resolve {env.NAME} placeholders from os.environ, .env files, config, and manifest defaults.

    Priority chain (highest to lowest):
      1. os.environ[NAME]
      2. Config-level env (from config.yaml)
      3. .env file value
      4. Manifest-declared default
      5. Empty string fallback
    """

    def __init__(
        self,
        env_files: list[Path | str] | None = None,
        config_env: dict[str, str] | None = None,
    ):
        self._dotenv: dict[str, str] = {}
        self._config_env: dict[str, str] = config_env or {}
        if env_files:
            self._load_dotenv(env_files)

    def _load_dotenv(self, env_files: list[Path | str]) -> None:
        """Load the first existing .env file from a list of candidate paths."""
        for path in env_files:
            resolved = Path(path).expanduser().resolve()
            if resolved.is_file():
                with open(resolved, encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if not line or line.startswith("#") or "=" not in line:
                            continue
                        key, _, value = line.partition("=")
                        key = key.strip()
                        value = value.strip().strip("\"'") if value else ""
                        if key:
                            self._dotenv[key] = value
                break  # first .env file wins, subsequent ones are ignored

    def add_env_file(self, path: Path | str) -> None:
        """Add a .env file candidate — only loads if no .env has been loaded yet."""
        if not self._dotenv:
            self._load_dotenv([path])

    def resolve(self, name: str, manifest_default: str = "") -> str:
        """Resolve a single variable following the priority chain."""
        if name in os.environ:
            return os.environ[name]
        if name in self._config_env:
            return self._config_env[name]
        if name in self._dotenv:
            return self._dotenv[name]
        return manifest_default

    def substitute(self, text: str, manifest_env: dict[str, str] | None = None) -> str:
        """Replace all {env.NAME} and {env.NAME:default} placeholders in a string.

        Inline defaults (after colon) act as a fallback of last resort,
        below the manifest env block and above the empty string.

        Priority: os.environ > config.yaml env > .env file > manifest env block
                > inline default > empty string
        """
        manifest_env = manifest_env or {}

        def _replacer(m: re.Match) -> str:
            var_name = m.group(1).strip()
            inline_default = m.group(2)
            if inline_default is not None:
                inline_default = inline_default.strip()
            manifest_default = manifest_env.get(var_name, "")
            resolved = self.resolve(var_name, manifest_default)
            if not resolved and inline_default:
                return inline_default
            return resolved

        return re.sub(r"\{env\.([^}:]+)(?::([^}]*))?\}", _replacer, text)
