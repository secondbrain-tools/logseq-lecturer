import json
import os
import tempfile
from pathlib import Path
from typing import List, Optional, Dict, Any
from dataclasses import dataclass, asdict, field
import logging

from app.config import get_user_config_dir
from app.logseq.selection import NativeSelection

logger = logging.getLogger(__name__)


@dataclass
class AppState:
    """
    Centralized state management for the Logseq Lecturer application.

    This class manages all user selections and UI state, with persistence
    to maintain state between application sessions.
    """

    state_version: int = 2
    workspace_registry_version: int = 1
    workspace_deliveries: dict = field(default_factory=dict)
    workspaces: dict = field(default_factory=dict)
    active_workspace: str = ''
    workspace_views: dict = field(default_factory=dict)
    workspace_links: dict = field(default_factory=dict)
    workspace_source: str = ''
    workspace_outputs: dict = field(default_factory=dict)
    selection_notice: Optional[str] = None

    # Main selection type (Document, Presentation, Lecture Group)
    selected_type: str = "Presentation"

    # Selected groups and presentations/documents
    selected_groups: List[str] = None
    selected_presentations: List[str] = None

    # Desktop composition overrides
    selected_preset: Optional[str] = None
    # Read the previous shared selection until the catalog can migrate it.
    selected_theme: Optional[str] = None
    selected_themes: Dict[str, str] = field(default_factory=dict)
    change_presentation_template: bool = False
    change_typst_template: bool = False
    selected_presentation_template: Optional[str] = None
    selected_document_template: Optional[str] = None
    # The main window's last "WxH+X+Y"; older versions drop the key when loading.
    window_geometry: Optional[str] = None
    # The user's last choice of the Auto-generate switch, restored once Generate is ready.
    auto_generate: bool = False
    preview_destination: str = "single-window"
    # The grouped publication list and the groups the user opened, by their row identifiers
    # (presentation-selection, "Select presentations by parent page").
    group_by_parent_page: bool = False
    expanded_groups: List[str] = field(default_factory=list)

    # Export directory
    export_directory: str = ""

    # Filter toggles
    presentation_only: bool = False
    document_only: bool = False

    # Search filters (not persisted, just for current session)
    group_search_filter: str = ""
    presentation_search_filter: str = ""
    template_group_search_filter: str = ""
    presentation_template_search_filter: str = ""
    document_template_search_filter: str = ""

    def __post_init__(self):
        """Initialize mutable default values."""
        if not isinstance(self.workspaces,dict) or not all(isinstance(k,str) and isinstance(v,str) for k,v in self.workspaces.items()):
            self.workspaces={}
        for attr in ('workspace_links','workspace_views','workspace_outputs','workspace_deliveries'):
            if not isinstance(getattr(self,attr),dict):
                setattr(self,attr,{})
        if self.active_workspace and self.active_workspace not in self.workspaces:
            self.active_workspace=''
            self.workspace_source=''
            self.auto_generate=False
            self.selection_notice="Workspace unavailable. Review the output folder and reselect the Lecture."
        if self.preview_destination not in ("single-window", "browser"):
            self.preview_destination = "single-window"
        if self.selected_groups is None:
            self.selected_groups = []
        if self.selected_presentations is None:
            self.selected_presentations = []
        if self.state_version != 2:
            self.selected_groups = []
            self.selected_presentations = []
            self.selection_notice = "Please reselect native lectures and groups."
        else:
            try:
                for key in [*self.selected_groups,*self.selected_presentations]:NativeSelection.identity(key)
            except ValueError:
                self.selected_groups = []
                self.selected_presentations = []
                self.selection_notice = "Please reselect native lectures and groups."
        self.state_version = 2

    def get_state_file_path(self) -> Path:
        """Get the path to the state file in user's home directory."""
        config_dir = get_user_config_dir()
        return Path(config_dir) / "state.json"

    def save_to_file(self) -> bool:
        """
        Save the current state to a JSON file.

        Returns:
            bool: True if successful, False otherwise
        """
        if type(self.workspace_registry_version) is not int or self.workspace_registry_version != 1:
            logger.error("Unsupported Workspace registry. The original state file was preserved.")
            return False
        try:
            state_file = self.get_state_file_path()
            state_file.parent.mkdir(parents=True, exist_ok=True)

            # Create a copy of state without search filters (they're session-only)
            state_dict = asdict(self)
            session_only_keys = [
                "group_search_filter",
                "presentation_search_filter",
                "template_group_search_filter",
                "presentation_template_search_filter",
                "document_template_search_filter",
            ]

            for key in session_only_keys:
                state_dict.pop(key, None)

            with tempfile.NamedTemporaryFile("w", dir=state_file.parent, encoding="utf-8", delete=False) as f:
                json.dump(state_dict, f, indent=2, ensure_ascii=False)
                f.flush()
                os.fsync(f.fileno())
            try:
                os.replace(f.name,state_file)
            finally:
                Path(f.name).unlink(missing_ok=True)

            logger.info(f"State saved to {state_file}")
            return True

        except Exception as e:
            logger.error(f"Failed to save state: {e}")
            return False

    @classmethod
    def load_from_file(cls, default_export_dir: str = "") -> "AppState":
        """
        Load state from JSON file, or return default state if file doesn't exist.

        Args:
            default_export_dir: Default export directory if none is saved

        Returns:
            AppState: Loaded state or default state
        """
        state_file = AppState().get_state_file_path()

        try:
            if state_file.exists():
                with open(state_file, "r", encoding="utf-8") as f:
                    state_dict = json.load(f)
                version = state_dict.get("workspace_registry_version", 1)
                if type(version) is not int or version != 1:
                    return cls(workspace_registry_version=version, export_directory=default_export_dir,
                               selection_notice="Unsupported Workspace registry. Use a matching app version. Settings cannot be saved.")
                state_dict.setdefault("state_version", 1)

                # Create instance with loaded data
                from dataclasses import fields
                known={f.name for f in fields(cls)}
                state = cls(**{k:v for k,v in state_dict.items() if k in known})
                logger.info(f"State loaded from {state_file}")
                if not state.export_directory and default_export_dir:
                    state.export_directory = default_export_dir
                return state
            else:
                logger.info("No saved state found, using defaults")

        except Exception as e:
            logger.error(f"Failed to load state: {e}, using defaults")

        # Return default state
        default_state = cls()
        if default_export_dir:
            default_state.export_directory = default_export_dir
        return default_state

    def update_selected_type(self, selected_type: str) -> None:
        """Update the selected type (Document/Presentation/Lecture Group)."""
        if selected_type != self.selected_type:
            self.selected_type = selected_type
            # Clear related selections when type changes
            if selected_type != "Publication Group":
                self.selected_groups = []

    def update_selected_groups(self, groups: List[str]) -> None:
        """Update the list of selected groups."""
        for key in groups or []:NativeSelection.identity(key)
        self.selected_groups = groups.copy() if groups else []
        if groups:self.selection_notice = None

    def update_selected_presentations(self, presentations: List[str]) -> None:
        """Update the list of selected presentations/documents."""
        for key in presentations or []:NativeSelection.identity(key)
        self.selected_presentations = presentations.copy() if presentations else []
        if presentations:self.selection_notice = None

    def update_selected_preset(self, preset: Optional[str]) -> None:
        """Update selected preset."""
        self.selected_preset = preset

    def migrate_theme_selection(self, choices: Dict[str, List[str]]) -> None:
        if self.selected_theme is None:
            return
        if not self.selected_themes:
            supported = [target for target, ids in choices.items() if self.selected_theme in ids]
            self.selected_themes = {
                target: self.selected_theme for target in (supported or choices)
            }
        self.selected_theme = None

    def update_selected_theme(self, target: str, theme: Optional[str]) -> None:
        themes = dict(self.selected_themes)
        if theme is None:
            themes.pop(target, None)
        else:
            themes[target] = theme
        self.selected_themes = themes

    def select_theme_for_both_outputs(self, theme: str) -> None:
        self.selected_themes = {'presentation': theme, 'document': theme}

    def clear_theme_selections(self) -> None:
        self.selected_theme = None
        self.selected_themes = {}

    def update_change_presentation_template(self, enabled: bool) -> None:
        """Update whether the presentation template should be overridden."""
        self.change_presentation_template = enabled

    def update_change_typst_template(self, enabled: bool) -> None:
        """Update whether the Typst template should be overridden."""
        self.change_typst_template = enabled

    def update_presentation_template(self, template: Optional[str]) -> None:
        """Update selected presentation template."""
        self.selected_presentation_template = template

    def update_document_template(self, template: Optional[str]) -> None:
        """Update selected Typst/document template."""
        self.selected_document_template = template

    def update_export_directory(self, directory: str) -> None:
        """Update export directory."""
        self.export_directory = directory

    def update_presentation_only(self, enabled: bool) -> None:
        """Update presentation only filter."""
        self.presentation_only = enabled
        if enabled:
            self.document_only = False  # Exclusive with document_only

    def update_document_only(self, enabled: bool) -> None:
        """Update document only filter."""
        self.document_only = enabled
        if enabled:
            self.presentation_only = False  # Exclusive with presentation_only

    def get_publish_type(self) -> str:
        """Get the publish type based on selected type."""
        if self.selected_type == "Publication Group":
            return "group"
        return self.selected_type.lower()

    def has_selection(self) -> bool:
        return bool(self.selected_groups if self.get_publish_type() == "group" else self.selected_presentations)

    def is_valid_for_generation(self) -> tuple[bool, str]:
        """
        Check if current state is valid for generation.

        Returns:
            tuple: (is_valid, error_message)
        """
        if self.selection_notice:
            return False, self.selection_notice

        if not self.export_directory:
            return False, "Choose an output folder."

        if not self.has_selection():
            item = "Lecture group" if self.get_publish_type() == "group" else self.selected_type
            return False, f"Select at least one {item}."

        if self.change_presentation_template and not self.selected_presentation_template:
            return False, "Choose a slides template under Advanced, or set it to From Logseq (default)."

        if self.change_typst_template and not self.selected_document_template:
            return False, "Choose a PDF template under Advanced, or set it to From Logseq (default)."

        return True, ""

    def to_generation_params(self) -> Dict[str, Any]:
        """
        Convert current state to parameters for generation functions.

        Returns:
            Dictionary containing parameters for generation
        """
        return {
            "publish_type": self.get_publish_type(),
            "selected_groups": self.selected_groups,
            "selected_presentations": self.selected_presentations,
            "selected_preset": self.selected_preset,
            "selected_themes": self.selected_themes,
            "change_presentation_template": self.change_presentation_template,
            "change_typst_template": self.change_typst_template,
            "selected_presentation_template": self.selected_presentation_template,
            "selected_document_template": self.selected_document_template,
            "export_directory": self.export_directory,
            "presentation_only": self.presentation_only,
            "document_only": self.document_only,
        }

    def __str__(self) -> str:
        """String representation for debugging."""
        return (
            f"AppState(type={self.selected_type}, "
            f"groups={len(self.selected_groups)}, "
            f"presentations={len(self.selected_presentations)}, "
            f"export_dir='{self.export_directory}')"
        )
