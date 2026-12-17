from pathlib import Path
import pytest
import yaml
from app.config import YamlConfig, resolve_template_roots
from app.presentation.runtime_manager import PresentationRuntimeManager
from app.template_architecture.builtin import builtin_directory


def test_saved_checkout_default_uses_packaged_catalog_without_rewriting_settings(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    path = tmp_path / "config.yaml"
    original = "templates:\n  root-directories: [template-modules]\noutput-dir: custom-output\n"
    path.write_text(original)
    config = YamlConfig(path)
    with pytest.warns(RuntimeWarning, match="using bundled artifacts"):
        assert config.get_template_root_directories(absolute=True) == [builtin_directory()]
    with pytest.warns(RuntimeWarning, match="using bundled artifacts"):
        manager = PresentationRuntimeManager(config.config)
    assert manager.catalog.manifests
    assert path.read_text() == original
    assert config.config["output-dir"] == "custom-output"


def test_real_checkout_and_explicit_custom_roots_remain_selected(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    (tmp_path / "template-modules").mkdir()
    assert resolve_template_roots({"templates": {"root-directories": ["template-modules"]}}) == [Path("template-modules"), builtin_directory()]
    custom = tmp_path / "custom"
    assert resolve_template_roots({"templates": {"root-directories": [str(custom)]}}) == [custom, builtin_directory()]
    assert resolve_template_roots({"templates": {"root-directories": [str(custom)], "only-custom-directories": True}}) == [custom]
    with pytest.raises(ValueError, match="NATIVE_ARTIFACT_MANIFEST_REQUIRED"):
        PresentationRuntimeManager({"templates": {"root-directories": [str(custom)]}})


def test_empty_roots_still_use_packaged_defaults():
    assert resolve_template_roots({}) == [builtin_directory()]
    assert resolve_template_roots({"templates": {"only-custom-directories": True}}) == [builtin_directory()]


@pytest.mark.parametrize("old", [True, False])
def test_the_earlier_built_in_setting_has_no_effect_and_is_dropped_on_saving(tmp_path, old):
    custom = tmp_path / "custom/themes/campus"
    custom.mkdir(parents=True)
    (custom / "manifest.yaml").write_text("id: campus\ntype: theme\nname: Campus\n")
    path = tmp_path / "config.yaml"
    path.write_text(yaml.safe_dump({"templates": {"root-directories": [str(tmp_path / "custom")], "include-builtins": old}}))
    config = YamlConfig(path, tolerate_errors=True)
    assert not config.issues
    assert config.get_template_root_directories() == [tmp_path / "custom", builtin_directory()]
    config.save_config()
    saved = yaml.safe_load(path.read_text())["templates"]
    assert "include-builtins" not in saved and saved["only-custom-directories"] is False


def test_a_copy_that_kept_a_built_in_id_is_named_with_the_two_remedies(tmp_path):
    from shutil import copytree
    copytree(builtin_directory(), tmp_path / "copy")
    path = tmp_path / "config.yaml"
    templates = {"root-directories": [str(tmp_path / "copy")]}
    path.write_text(yaml.safe_dump({"templates": templates}))
    [issue] = YamlConfig(path, tolerate_errors=True).issues
    assert "exists more than once" in issue.message and "use only custom directories" in issue.message
    path.write_text(yaml.safe_dump({"templates": {**templates, "only-custom-directories": True}}))
    assert not YamlConfig(path, tolerate_errors=True).issues


@pytest.mark.parametrize('text', ['templates: [broken', 'templates: 123', 'logseq: {url: invalid}', 'templates: {root-directories: [/missing/custom]}', 'watcher: bad', 'watcher: {poll-interval-ms: bad}', 'output-dir: []'])
def test_gui_configuration_recovers_and_reports_errors(tmp_path, monkeypatch, text):
    monkeypatch.chdir(tmp_path)
    path = tmp_path / 'config.yaml'; path.write_text(text)
    config = YamlConfig(path, tolerate_errors=True)
    assert config.startup_issues
    assert PresentationRuntimeManager(config.config).catalog.manifests
    assert path.read_text() == text


@pytest.mark.parametrize('text', ['templates: [broken', 'templates: {root-directories: [/missing/custom]}', 'artifact-root: /proc/logseq-lecturer-invalid'])
def test_real_gui_remains_available_with_broken_yaml(tmp_path, monkeypatch, text):
    import tkinter as tk
    try:
        probe = tk.Tk(); probe.destroy()
    except tk.TclError:
        pytest.skip('Display unavailable')
    from app.gui import PresentationApp
    monkeypatch.chdir(tmp_path)
    monkeypatch.setenv('XDG_CONFIG_HOME', str(tmp_path / 'config'))
    monkeypatch.setenv('HOME', str(tmp_path / 'home'))
    folder = tmp_path / 'config/logseq-lecturer'; folder.mkdir(parents=True)
    path = folder / 'config.yaml'; path.write_text(text)
    app = PresentationApp()
    try:
        app.update()
        assert app.configuration_notice is not None
        assert 'Configuration issues · ' in app.log_text.get('1.0', 'end')
        assert path.read_text() == text
    finally:
        app.destroy()
