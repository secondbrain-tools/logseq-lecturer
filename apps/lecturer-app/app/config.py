from __future__ import annotations

import copy
import os
import sys
from pathlib import Path

import yaml
from dataclasses import dataclass

# Configuration keys and phrases of configuration issues, mapped to the Settings page that corrects them.
_SETTINGS_PAGES = (
    (("output-dir", "output-layout", "output-filename", "output storage", "output state"), "output"),
    (("template", "catalog", "preset"), "templates"),
    (("watcher", "show-window-on-problems"), "auto-generate"),
    (("presentation-frontend", "auto-start-live-server", "runtime"), "presentation"),
    (("development", "export"), "advanced"),
    (("appearance", "colour-scheme", "colour scheme", "tray-icon", "minimize-to-tray"), "appearance"),
)

# Interface names of settings and what a valid value is, for configuration issues (critique 2, N19).
_SETTING_NAMES = {
    "output-dir": ("default output folder", "a folder name"),
    "artifact-root": ("artifact folder", "a folder name"),
    "output-layout": ("output folder layout", "a layout name"),
    "watcher": ("Auto-generate settings", "a group of settings"),
    "poll-interval-ms": ("Auto-generate check interval", "a number of milliseconds"),
    "debounce-delay-ms": ("Auto-generate delay", "a number of milliseconds"),
    "templates": ("template settings", "a group of settings"),
    "logseq": ("Logseq connection settings", "a group of settings"),
    "colour-scheme": ("colour scheme", "Match system, Light or Dark"),
    "tray-icon": ("setting “Show an icon in the system tray”", "on or off"),
    "minimize-to-tray": ("setting “Minimize to the tray”", "on or off"),
    "show-window-on-problems": ("setting “Show the window when an automatic update has problems”", "on or off"),
}
# Interface words for setting values in issue sentences.
_ON_OFF = {True: "on", False: "off"}
_VALUE_NAMES = {"colour-scheme": {"system": "Match system", "light": "Light", "dark": "Dark"},
                "tray-icon": _ON_OFF, "minimize-to-tray": _ON_OFF, "show-window-on-problems": _ON_OFF}
COLOUR_SCHEMES = ("system", "light", "dark")
# On/off settings of the desktop window: key -> (section, default) (add-tray-icon).
FLAGS = {
    "tray-icon": ("appearance", True),
    "minimize-to-tray": ("appearance", False),
    "show-window-on-problems": ("auto-generate", True),
}
_KINDS = ((bool, "on or off"), (dict, "a group of settings"), (list, "a list"), (str, "text"), ((int, float), "a number"))


def settings_page_for(text: str | None) -> str:
    """The Settings page that corrects an issue named by a configuration key or a sentence; Connection otherwise."""
    text = (text or "").lower()
    if "logseq connection" in text:
        return "connection"
    for needles, page in _SETTINGS_PAGES:
        if any(needle in text for needle in needles):
            return page
    return "connection"


@dataclass(frozen=True)
class ConfigurationIssue:
    """A configuration issue in interface words: the setting's key, if one is known, and its Settings page."""
    key: str | None
    message: str
    page: str

    @classmethod
    def from_text(cls, text: str, key: str | None = None) -> "ConfigurationIssue":
        message = text.strip()
        if message and message[-1] not in ".!?":
            message += "."
        return cls(key, message, settings_page_for(key or text))


def _wrong_value_message(key, value, expected) -> str:
    kind = next(text for types, text in _KINDS if isinstance(expected, types))
    label, kind = _SETTING_NAMES.get(key, (f"setting “{key}”", kind))
    if isinstance(expected, (dict, list)):
        return f"The {label} are not {kind}; this session uses the defaults." if label.endswith("settings") \
            else f"The {label} is not {kind}; this session uses the defaults."
    shown = _VALUE_NAMES.get(key, {}).get(expected)
    if shown is not None:
        return f"The {label} “{value}” is not {kind}; this session uses {shown}."
    return f"The {label} “{value}” is not {kind}; this session uses “{expected}”."


def _catalog_message(error: str) -> str:
    """What the banner says about a template catalog that cannot be used."""
    code, _, artifact = error.partition(": ")
    if code == "ARTIFACT_ID_DUPLICATE":
        return (f"“{artifact}” exists more than once in the template folders and the built-in catalog; this session "
                "uses only the built-in catalog. Give your copy another ID, or use only custom directories.")
    return "The template catalog cannot be read; this session uses the bundled templates."


default_config = {
    "logseq": {"url": "http://127.0.0.1:12315/api", "token": ""},
    "export": {"verify-consistency": False, "keep-generations": False},
    "development": {"verify-hashes": False},
    "templates": {
        "root-directories": [],
        "only-custom-directories": False,  # Custom directories add to the built-in catalog unless this is on.
        "default-template": "suite-default",
        "default-preset": None,
    },
    "output-dir": "output",
    # The colours of the desktop windows: "system" follows the desktop, or "light" / "dark".
    "appearance": {"colour-scheme": "system", "tray-icon": True, "minimize-to-tray": False},
    # Automatic updates: bring the hidden or minimized window forward when one fails or reports an error.
    "auto-generate": {"show-window-on-problems": True},
    "output-layout": {"include-graph-name": True, "hierarchy-depth": 0},
    "auto-start-live-server": False,
    "output-filename-max-length": 120,  # Caps the PDF title and the displayed artifact name.
    "presentation-frontend": {
        "server": {
            "mode": "detached-process",
            "host": "127.0.0.1",
            "port": 0,
        },
        "runtime": {
            "name": "chromium",
            "executable": "auto",
            "args": ["--app={url}", "--new-window"],
        },
        "artifact-enabled-runtimes": [],
        "artifact-last-activation": [],
    },
    "watcher": {
        "poll-interval-ms": 200,  # milliseconds between page checks
        "debounce-delay-ms": 100,  # milliseconds to wait after last change
        "template-ignore-patterns": [  # patterns to ignore in template monitoring
            ".git",
            "__pycache__",
            ".DS_Store",
            ".pyc",
            ".pyo",
            ".tmp",
            ".temp",
            "~",
            ".swp",
            ".swo",
            ".bak",
            ".backup",
            "node_modules",
            ".env",
            ".venv",
            "venv",
            ".idea",
            ".vscode",
        ],
    },
    "env": {},  # optional env overrides, e.g. ACCESS_TOKEN: "my-token"
    "runtime-options": {},  # per-runtime toggles, e.g. {"remote-notes-client": {"auto-upload": true}}
}


def get_user_config_dir():
    appname = "logseq-lecturer"
    if os.name == "nt":  # Windows
        config_dir = os.getenv("APPDATA")
        if config_dir is None:
            config_dir = os.path.expanduser("~")
        config_dir = os.path.join(config_dir, appname)
    elif sys.platform == "darwin":  # macOS
        config_dir = os.path.expanduser("~/Library/Application Support")
        config_dir = os.path.join(config_dir, appname)
    else:
        config_dir = os.getenv("XDG_CONFIG_HOME", os.path.expanduser("~/.config"))
        config_dir = os.path.join(config_dir, appname)
    return config_dir


def resolve_template_roots(config: dict, *, absolute: bool = False) -> list[Path]:
    """Resolve catalogs, translating only an unavailable old checkout default.

    Explicit custom roots still reach strict catalog validation. Loading existing
    settings must not rewrite the user's YAML or resolve defaults inside a mount.
    """
    from app.template_architecture.builtin import builtin_directory
    import warnings

    roots = config.get("templates", {}).get("root-directories", [])
    if isinstance(roots, (str, Path)):
        roots = [roots]
    resolved = []
    for root in roots or [builtin_directory()]:
        path = Path(root).expanduser()
        if not path.is_absolute() and path == Path("template-modules") and not path.exists():
            warnings.warn(
                "Legacy template root 'template-modules' is unavailable; using bundled artifacts. "
                "Configure an absolute template root for a custom catalog.",
                RuntimeWarning,
                stacklevel=2,
            )
            path = builtin_directory()
        if absolute and not path.is_absolute():
            path = (Path.cwd() / path).resolve()
        resolved.append(path)
    if not config.get("templates", {}).get("only-custom-directories"):
        builtin = builtin_directory()
        if all(path.resolve() != builtin.resolve() for path in resolved):
            resolved.append(builtin)
    return resolved


class YamlConfig:
    def __init__(self, config_file=None, *, tolerate_errors=False):
        self.tolerate_errors = tolerate_errors
        self.startup_issues = []  # technical sentences for the Log
        self.issues: list[ConfigurationIssue] = []  # the same issues in interface words, for the banner
        self.config = copy.deepcopy(default_config)
        if config_file is None:
            config_dir = get_user_config_dir()
            if not os.path.exists(config_dir):
                try:
                    os.makedirs(config_dir)
                except OSError as error:
                    if not tolerate_errors:
                        raise
                    self.add_issue(None, f"Cannot create settings directory ({type(error).__name__}); using session defaults.",
                                   "The settings folder cannot be created; this session uses the defaults.")
            self.config_file = os.path.join(config_dir, "config.yaml")
        else:
            self.config_file = config_file
        self.load_config()

    def add_issue(self, key: str | None, log_text: str, message: str | None = None) -> None:
        """Record a configuration issue: ``log_text`` for the Log, ``message`` in interface words for the banner."""
        self.startup_issues.append(log_text)
        issue = ConfigurationIssue.from_text(message or log_text, key)
        self.issues.append(ConfigurationIssue(key, issue.message, settings_page_for(key or log_text)))

    def revalidate(self) -> list[ConfigurationIssue]:
        """The issues of the saved file, checked like at start; the loaded configuration stays."""
        return YamlConfig(self.config_file, tolerate_errors=True).issues

    def _merge_dicts(self, base: dict, override: dict) -> dict:
        for key, value in override.items():
            expected = base.get(key)
            if self.tolerate_errors and expected is not None:
                wrong_type = (
                    isinstance(expected, dict) and not isinstance(value, dict)
                    or isinstance(expected, bool) and not isinstance(value, bool)
                    or type(expected) in (int, float) and (not isinstance(value, (int, float)) or isinstance(value, bool))
                    or isinstance(expected, str) and not isinstance(value, str)
                    or isinstance(expected, list) and not isinstance(value, list) and not (key == 'root-directories' and isinstance(value, (str, Path)))
                )
                if wrong_type:
                    self.add_issue(key, f"Invalid configuration value for {key}; using its default for this session.",
                                   _wrong_value_message(key, value, expected))
                    continue
            if isinstance(value, dict) and isinstance(base.get(key), dict):
                self._merge_dicts(base[key], value)
            else:
                base[key] = copy.deepcopy(value)
        return base

    def _normalize_template_roots(self) -> None:
        templates = self.config.setdefault("templates", {})
        roots = templates.get("root-directories")
        if roots is None:
            roots = default_config["templates"]["root-directories"]
        elif isinstance(roots, (str, Path)):
            roots = [str(roots)]
        else:
            roots = [str(root) for root in roots if str(root).strip()]
        templates["root-directories"] = roots or copy.deepcopy(default_config["templates"]["root-directories"])
        templates.pop("root-directory", None)
        # Replaced by only-custom-directories; every saved file holds it, so it does not show a choice.
        templates.pop("include-builtins", None)

    def _migrate_runtime_tools_config(self) -> None:
        """Migrate old runtime-options keys to new per-tool keys.

        Old keys (still read for backward compatibility):
          - ``runtime-options.remote-notes-client.auto-upload``
          - ``presentation-frontend.notes-server.upload-tool-path``

        New keys:
          - ``runtime-options.<runtime_id>.tools.<tool_name>.auto-trigger``
          - ``runtime-options.<runtime_id>.tools.<tool_name>.binary-path``
        """
        runtime_opts = self.config.setdefault("runtime-options", {})
        if not isinstance(runtime_opts, dict):
            runtime_opts = {}
            self.config["runtime-options"] = runtime_opts

        # Migrate remote-notes-client options
        client_opts = runtime_opts.get("remote-notes-client", {})
        if isinstance(client_opts, dict):
            tools_opts = client_opts.setdefault("tools", {})
            if not isinstance(tools_opts, dict):
                tools_opts = {}
                client_opts["tools"] = tools_opts

            upload_opts = tools_opts.setdefault("upload", {})
            if not isinstance(upload_opts, dict):
                upload_opts = {}
                tools_opts["upload"] = upload_opts

            # auto-upload → tools.upload.auto-trigger
            if "auto-upload" in client_opts and "auto-trigger" not in upload_opts:
                upload_opts["auto-trigger"] = client_opts.pop("auto-upload")

        # Migrate presentation-frontend.notes-server.upload-tool-path
        pf = self.config.get("presentation-frontend", None)
        if isinstance(pf, dict):
            notes_srv = pf.get("notes-server", {})
            if isinstance(notes_srv, dict) and "upload-tool-path" in notes_srv:
                old_path = notes_srv.pop("upload-tool-path", "")
                if old_path:
                    # Ensure the nested path exists
                    client_opts = runtime_opts.setdefault("remote-notes-client", {})
                    if not isinstance(client_opts, dict):
                        client_opts = {}
                        runtime_opts["remote-notes-client"] = client_opts
                    tools_opts = client_opts.setdefault("tools", {})
                    if not isinstance(tools_opts, dict):
                        tools_opts = {}
                        client_opts["tools"] = tools_opts
                    upload_opts2 = tools_opts.setdefault("upload", {})
                    if not isinstance(upload_opts2, dict):
                        upload_opts2 = {}
                        tools_opts["upload"] = upload_opts2
                    if "binary-path" not in upload_opts2:
                        upload_opts2["binary-path"] = old_path

    def load_config(self):
        try:
            self._load_config()
        except (yaml.YAMLError, OSError, TypeError, AttributeError, ValueError) as error:
            if not self.tolerate_errors:
                raise
            self.config = copy.deepcopy(default_config)
            self.add_issue(
                None,
                f"Cannot load settings from {self.config_file} ({type(error).__name__}). "
                "Using defaults for this session; the original file is unchanged.",
                f"The settings file cannot be read ({type(error).__name__}); this session uses the defaults "
                "and leaves the file unchanged.")
        if self.tolerate_errors:
            self._check_startup_settings()

    def colour_scheme(self) -> str:
        """The saved colour scheme of the desktop windows: ``"system"``, ``"light"`` or ``"dark"``."""
        appearance = self.config.get("appearance")
        value = appearance.get("colour-scheme") if isinstance(appearance, dict) else None
        return value if value in COLOUR_SCHEMES else "system"

    def set_colour_scheme(self, value: str) -> None:
        if value not in COLOUR_SCHEMES:
            raise ValueError(f"Unknown colour scheme: {value}")
        appearance = self.config.get("appearance")
        if not isinstance(appearance, dict):
            appearance = self.config["appearance"] = {}
        appearance["colour-scheme"] = value

    def flag(self, key: str) -> bool:
        """An on/off setting of ``FLAGS``; its default when it is missing or not on or off."""
        section, default = FLAGS[key]
        values = self.config.get(section)
        value = values.get(key) if isinstance(values, dict) else None
        return value if isinstance(value, bool) else default

    def set_flag(self, key: str, value: bool) -> None:
        section, _default = FLAGS[key]
        values = self.config.get(section)
        if not isinstance(values, dict):
            values = self.config[section] = {}
        values[key] = bool(value)

    def _check_startup_settings(self):
        from app.logseq.gateway import Endpoint
        for key, (section, default) in FLAGS.items():
            values = self.config.get(section)
            if isinstance(values, dict) and key in values and not isinstance(values[key], bool):
                self.add_issue(key, f"Invalid value {values[key]!r} for {section}.{key}; using {default} for this session.",
                               _wrong_value_message(key, values[key], default))
                values[key] = default
        appearance = self.config.get("appearance")
        value = appearance.get("colour-scheme") if isinstance(appearance, dict) else "system"
        if value not in COLOUR_SCHEMES:
            self.add_issue("colour-scheme", f"Invalid colour scheme {value!r}; using system for this session.",
                           _wrong_value_message("colour-scheme", value, "system"))
            self.config["appearance"] = copy.deepcopy(default_config["appearance"])
        from app.template_architecture import TemplateCatalog
        from app.template_architecture.builtin import builtin_directory
        try:
            connection = self.config['logseq']
            Endpoint(connection['url'], connection['token'])
        except (ValueError, TypeError, AttributeError, KeyError):
            self.add_issue("logseq", "Invalid Logseq connection settings; using the default unauthenticated endpoint for this session.",
                           "The Logseq connection settings are not valid; this session uses the local endpoint without a token.")
            self.config['logseq'] = copy.deepcopy(default_config['logseq'])
        roots = []
        try:
            # Validate the same actual catalog used by export and runtime discovery.
            import warnings
            with warnings.catch_warnings(record=True) as messages:
                warnings.simplefilter('always', RuntimeWarning)
                roots = self.get_template_root_directories(absolute=True)
            for message in messages:
                self.add_issue("templates", str(message.message))
            TemplateCatalog.discover_native(roots)
        except (ValueError, OSError, TypeError, AttributeError, yaml.YAMLError) as error:
            self.add_issue(
                "templates",
                f"Invalid template catalog: {error}. Using bundled artifacts for this session; "
                "correct the catalog path in Settings before using your custom templates.",
                _catalog_message(str(error)))
            self.config['templates']['root-directories'] = []
        # Missing relative legacy defaults must not be re-resolved against a later cwd.
        if self.config['templates']['root-directories'] and roots == [builtin_directory()]:
            self.config['templates']['root-directories'] = []

    def _load_config(self):
        self.config = copy.deepcopy(default_config)
        if os.path.exists(self.config_file):
            with open(self.config_file, "r", encoding="utf-8") as f:
                loaded = yaml.safe_load(f) or {}
            if not isinstance(loaded, dict):
                raise ValueError("Configuration must be a YAML mapping")
            self._merge_dicts(self.config, loaded)

        # Backward-compatible migration: copy old publisher-* keys to new artifact-* keys
        pf = self.config.setdefault("presentation-frontend", {})
        if "publisher-enabled-runtimes" in pf and "artifact-enabled-runtimes" not in pf:
            pf["artifact-enabled-runtimes"] = pf["publisher-enabled-runtimes"]
        if "publisher-last-activation" in pf and "artifact-last-activation" not in pf:
            pf["artifact-last-activation"] = pf["publisher-last-activation"]
        # Remove old keys
        pf.pop("publisher-enabled-runtimes", None)
        pf.pop("publisher-last-activation", None)
        self._normalize_template_roots()

        # Migration: old runtime-options remote-notes-client keys → per-tool keys
        self._migrate_runtime_tools_config()

        # Migration: old notes-server.url → config["env"]["NOTES_SERVER_URL"]
        env_block = self.config.setdefault("env", {})
        if "NOTES_SERVER_URL" not in env_block:
            old_url = str(pf.get("notes-server", {}).get("url", "")).strip()
            if old_url:
                env_block["NOTES_SERVER_URL"] = old_url

    def save_config(self):
        # Atomic: the command line and the desktop app may read or write the same file.
        self._normalize_template_roots()
        write_text_atomic(self.config_file, yaml.dump(self.config, default_flow_style=False, allow_unicode=True))

    def get_template_root_directories(self, *, absolute: bool = False) -> list[Path]:
        return resolve_template_roots(self.config, absolute=absolute)

    def get_artifact_root(self, export_directory=None) -> Path:
        return Path(self.config.get('artifact-root') or Path(export_directory or self.config['output-dir'])/'artifacts').expanduser().absolute()

    def set_template_root_directories(self, roots) -> None:
        self.config.setdefault("templates", {})["root-directories"] = [str(Path(root)) for root in roots]
        self._normalize_template_roots()

    def get_artifact_enabled_runtimes(self) -> list[str]:
        values = self.config.get("presentation-frontend", {}).get("artifact-enabled-runtimes", [])
        return [str(value) for value in values if str(value).strip()]

    def set_artifact_enabled_runtimes(self, runtimes) -> None:
        self.config.setdefault("presentation-frontend", {})["artifact-enabled-runtimes"] = [
            str(runtime).strip() for runtime in runtimes if str(runtime).strip()
        ]

    def get_artifact_last_activation(self) -> list[str]:
        values = self.config.get("presentation-frontend", {}).get("artifact-last-activation", [])
        return [str(value) for value in values if str(value).strip()]

    def set_artifact_last_activation(self, runtimes) -> None:
        self.config.setdefault("presentation-frontend", {})["artifact-last-activation"] = [
            str(runtime).strip() for runtime in runtimes if str(runtime).strip()
        ]

    def get_output_filename_max_length(self) -> int:
        return output_filename_max_length(self.config)


def write_text_atomic(path, text):
    """Replace ``path`` with ``text`` in one step, so a concurrent reader sees the old or the new content."""
    import tempfile
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary = tempfile.mkstemp(prefix="." + path.name + ".", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            stream.write(text)
            stream.flush()
            os.fsync(stream.fileno())
        if path.exists():
            os.chmod(temporary, path.stat().st_mode & 0o7777)
        os.replace(temporary, path)
    except BaseException:
        Path(temporary).unlink(missing_ok=True)
        raise


def keep_generations(config):
    settings = config.get('export', {})
    if not isinstance(settings, dict) or type(settings.get('keep-generations', False)) is not bool:
        raise ValueError('export.keep-generations must be true or false')
    return settings.get('keep-generations', False)


def output_layout(config):
    settings = config.get('output-layout', {})
    if not isinstance(settings, dict):
        raise ValueError('OUTPUT_LAYOUT_INVALID')
    include_graph = settings.get('include-graph-name', True)
    depth = settings.get('hierarchy-depth', 0)
    if type(include_graph) is not bool or type(depth) is not int or not 0 <= depth <= 128:
        raise ValueError('OUTPUT_LAYOUT_INVALID')
    return include_graph, depth


def output_filename_max_length(config) -> int:
    """Return the PDF title and display-name cap. Zero disables the character cap."""
    default = default_config['output-filename-max-length']
    try:
        return int(config.get('output-filename-max-length', default))
    except (TypeError, ValueError):
        return default
