# Design: add-dark-colour-scheme

## Approach and decisions

- **One theme, two palettes.** `app/ui/theme.py` keeps one ttk theme, `lecturer`, on `clam`. The colour tokens become two palettes, `PALETTES["light"]` (today's `TOKENS`) and `PALETTES["dark"]`, with the same keys. `TOKENS` stays the active palette, so code that reads `theme.TOKENS[...]` keeps working.
- **Change in place, do not rebuild.** A colour-scheme change recolours the open windows instead of recreating them, so selections, typed text, scroll positions and running work stay as they are.
- **The setting is the user's; the preference is the system's.** `appearance.colour-scheme` in the YAML configuration holds `system`, `light` or `dark`. The system preference is read, never stored.

## Hexagonal realization

### Colour tokens and recolouring (Tk adapter)

- **Dark palette** (planning values; each pair was checked with `theme.contrast_ratio` on 2026-12-11; the lowest text pair is 6.96:1):

  | Token | Light (unchanged) | Dark |
  | --- | --- | --- |
  | surface | `#F6F7F7` | `#161C1E` |
  | sunken | `#ECEFEF` | `#111618` |
  | field | `#FFFFFF` | `#1D2528` |
  | border | `#D3D9DA` | `#2F3B3F` |
  | control | `#7A898E` | `#7F9094` |
  | text | `#15282E` | `#E4EBEC` |
  | muted | `#4A5A5F` | `#A9B6BA` |
  | disabled | `#8C989C` | `#66757A` |
  | accent | `#1F6F73` | `#5BBDBA` |
  | accent_active | `#185A5D` | `#76CAC7` |
  | accent_pressed | `#134749` | `#93D6D3` |
  | accent_soft | `#DCEFEF` | `#20413F` |
  | on_accent | `#FFFFFF` | `#0C2022` |
  | ok | `#2E7D32` | `#73C977` |
  | warn | `#9A5B00` | `#E3AA52` |
  | error | `#B3261E` | `#F2948B` |
  | warn_soft | `#FBF0DC` | `#3A2F19` |

  In the dark palette the accent is light, so `on_accent` is dark and pressed states get lighter. Apply may adjust values; the contrast tests decide.
  - Changed in Apply, task 2.1: the fixed colour of a pressed button (`#C8E3E3`) became the token `pressed` (dark `#2A5452`), with the text pair `("text", "pressed")`.
- **`theme.use_scheme(root, scheme)`**:
  1. returns at once if `scheme` is already in use;
  2. records the old palette and replaces the contents of `TOKENS` with the new palette;
  3. re-renders every mark image in place (`PhotoImage.configure(data=…)`), so every widget and ttk element that shows a mark updates;
  4. re-runs the style configuration of `_configure` on the same ttk theme. Element creation (`element_create`) runs only when the theme is created, so it moved to `_create_elements`;
  5. adds the option-database rules of `_options` again, for windows created later;
  6. recolours classic Tk widgets: it walks every widget of the interpreter, toplevels included, and replaces each colour option whose value is a token of the old palette with the same token of the new palette. It does the same for `Text` and `ttk.Treeview` tag colours and for menu entries;
  7. sets the root background.
- **Shared values.** In the light palette `field` and `on_accent` are both `#FFFFFF`. A colour option whose value is shared takes the token that fits the option: background options (`background`, `highlightbackground`, `selectbackground`, `activebackground`, `troughcolor`, `inactiveselectbackground`) the background token, the others the foreground token. The mapping is a pure function and tested on its own.
- **Direct token reads.** `publish_page` (the empty state), `log_view` (tags) and `config_ui` (`_page_background`) read tokens when they are built. The walk in step 6 covers them; no local colour code remains outside `theme.py`.

### Read the system preference (new driven adapter)

- **Module:** `app/ui/system_appearance.py`, without `tkinter`.
  - `read_preference(timeout=0.5) -> "dark" | "light" | None`:
    1. `gdbus call --session --dest org.freedesktop.portal.Desktop --object-path /org/freedesktop/portal/desktop --method org.freedesktop.portal.Settings.ReadOne org.freedesktop.appearance color-scheme`; if that method is unknown, the same with `Read`, whose answer is nested one level deeper. Portal values: 1 prefer dark, 2 prefer light, 0 no preference.
    2. Otherwise `gsettings get org.gnome.desktop.interface color-scheme`: `'prefer-dark'` is dark, `'prefer-light'` and `'default'` light.
    3. Otherwise `None`. A missing tool, a non-zero exit, a timeout or an unknown answer all count as unread; the function never raises.
  - `watch(callback) -> stop`: starts `gdbus monitor --session --dest org.freedesktop.portal.Desktop --object-path /org/freedesktop/portal/desktop` and a daemon reader thread. A `SettingChanged ('org.freedesktop.appearance', 'color-scheme', <uint32 N>)` line calls `callback(preference)`. `stop()` ends the process. Without `gdbus` it returns a `stop` that does nothing.
  - `resolve(setting, preference) -> "light" | "dark"`: pure; `system` uses `preference` and treats `None` as light.
  - On platforms other than Linux, `read_preference` returns `None` and `watch` does nothing.
- **Child environment:** the commands run with the user's environment. Apply checked the AppImage's `AppRun` (`scripts/appimage.py`): it sets only `PYTHONDONTWRITEBYTECODE`, not `LD_LIBRARY_PATH`, so no adjustment is needed.
- **Timeout:** the 0.5 s limit covers the whole read, fallbacks included (changed in Apply: one deadline instead of a limit per call).
- **Thread rule:** the reader thread calls `callback` only; the window passes the value to Tk with `after`, as for every other worker.

### Choose the colour scheme (desktop composition)

- **Configuration:** `default_config["appearance"] = {"colour-scheme": "system"}`. `YamlConfig` checks the value; another value becomes an issue through `add_issue`, for example "The colour scheme “blue” is not Match system, Light or Dark; this session uses Match system.", and `settings_page_for` maps it to `appearance`.
- **Settings:** `SETTINGS_PAGES` gains `("appearance", "Appearance", "How the Lecturer app's windows look.")` before Advanced. The page has one group, "Colour scheme", with three radio buttons: "Match system (currently Dark)" or "(currently Light)", using the preference read at the start of the app, "Light" and "Dark". Save writes the value.
- **Startup:** `PresentationApp.__init__` loads the configuration before the theme (changed in Apply: it was loaded after `theme.apply`), reads the setting and, for `system`, calls `read_preference`, then `theme.apply(self, scheme=…)` builds the theme in the resolved scheme. It starts `watch` only while the setting is `system`.
- **Opening Settings:** when no watch runs (Light or Dark fixed), `edit_config` reads the preference first, so "Match system (currently …)" names what the desktop reports (added in Apply after review finding D1).
- **Saving Settings:** `save_callback` resolves the setting and calls `theme.use_scheme`. It starts or stops `watch` when the setting changes to or from `system`.
- **System change:** the watch callback, through `after`, calls `theme.use_scheme(resolve("system", preference))` while the setting is `system`.
- **Closing:** `on_closing` stops the watch process.

## Delivery slices and risks

1. **Palettes and recolouring:** `theme.py`; no visible change while Light is used.
2. **System preference adapter:** `system_appearance.py` with fake host tools.
3. **Setting, Settings page, startup and live change.**
4. **Documentation and evidence.**

- **Compatibility:** without the new key, the setting is `system`. On a desktop that prefers dark, the window turns dark after the update; this is the intended default.
- **Rollback:** reverting restores the light window; an `appearance` key left in the YAML file is ignored.
- **Risk: recolouring misses a widget.** The recolour test walks every widget after a switch and fails on any colour option or tag that still holds a light-only token value.
- **Risk: a blocking host tool.** Every call has a timeout of 0.5 s; the watch runs in a child process and a daemon thread.

## Publication and reconciliation mapping

| Basis | Action | Maintained target | Check |
| --- | --- | --- | --- |
| `specs/suite-distribution/spec.md` (this change) | Merge the added requirement | `openspec/specs/suite-distribution/spec.md` | `openspec validate --strict` |
| `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Local design and desktop composition" | Add one sentence: the desktop windows use a light or dark palette of `app/ui/theme.py`, chosen in Settings or read from the system by `app/ui/system_appearance.py` | Same file | Read against the code; link check |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Contrast of both palettes | `test_desktop_theme.py`: every `TEXT_PAIRS` and `CONTROL_PAIRS` pair meets its minimum in each palette; both palettes have the same keys | Computed ratios |
| Token mapping | `test_desktop_theme.py`: the old→new mapping, including the shared light value of `field` and `on_accent` by option kind | Pure function |
| Recolouring | `test_desktop_theme.py` and `test_publish_page.py`: after `use_scheme("dark")` on the full main window with Settings open, no classic widget option, `Text` tag or Treeview tag holds a light-only token; ttk styles look up dark values; a mark image renders the dark colours; the list selection, search text and Log stay; switching back restores the light values. Negative control: skipping step 6 fails the test | Real Tk |
| Preference reading | New `test_system_appearance.py`: `ReadOne` and `Read` answers 0, 1, 2; the `gsettings` fallback; missing tools, non-zero exit, timeout and garbage give `None`; the monitor line calls back with dark and light. The tests run the real adapter against stub `gdbus` and `gsettings` scripts on a temporary `PATH`, so the child-process boundary is real | Stub host tools; the real portal is checked once by hand on the development machine and recorded |
| Resolution | `test_system_appearance.py`: `resolve` for each setting with dark, light and `None` | Pure |
| Startup | `test_publish_page.py`: with `system` and a dark preference the root background is the dark `surface` before the first `mainloop` turn; with no preference it is light | Real Tk, patched `read_preference` |
| Settings and live change | `test_config_editor.py` and `test_publish_page.py`: the Appearance page shows the three choices and saves them; saving Dark recolours the open window; a watch event recolours only while `system` is set; Tk is touched only on the main thread (`ThreadRecordingTk`); closing stops the watch | Real Tk, fake watch |
| Invalid value | `test_configuration_issues.py`: `colour-scheme: blue` gives the issue sentence and the Appearance page | Temporary config |
| Architecture | `npm run test:architecture`: `system_appearance` must not import `tkinter`. Negative control: an injected import fails the check | Python graph |
| Visual result | A short review of the main window, Settings and dialogs in Dark at 800 px; findings kept, captures not | Review, not a test |

## arc42 views

No view changes (impact, "arc42 impact").

## User documentation plan

| Audience / need | Basis | Action / target | Check |
| --- | --- | --- | --- |
| Desktop users who want a dark window | The delivered Appearance page | `user-doc/README.md`, "Install and connect": one paragraph on Settings › Appearance, the three choices, Match system on Linux desktops and its Light fallback, and that slides and PDFs keep their Theme | Whole-unit review against the delivered window; `docs-check.py --source-only` |
