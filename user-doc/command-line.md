# Command line

Use `logseq-lecturer` in a terminal, script or scheduled job. With no command it opens the desktop app. If you installed the wheel in the [project environment](install.md#start-the-desktop-app), use `.venv/bin/logseq-lecturer` in place of `logseq-lecturer` from the project folder.

To export [your presentation](first-lecture.md) with a connected app, run the first three commands. Replace `"Two dice"` in both examples with your Lecture title in quotes. Check the result before generating. The command name `publications` still lists Lectures.

```sh
logseq-lecturer status
logseq-lecturer publications list
logseq-lecturer check "Two dice"
```

When you are ready to update both outputs, run the following command.

```sh
logseq-lecturer generate "Two dice" --outputs both
```

## Connect

The command line uses the settings of the desktop app. If you have already connected the Lecturer app to Logseq, no further setup is needed. To use another settings file, pass `--config FILE` or set `LOGSEQ_LECTURER_CONFIG`. A settings file named this way must exist.

On a server, keep the token out of the settings file and the command line. For an interactive Bash session, read it without showing it or saving it in shell history. Use the address of your local server.

```sh
read -rs -p "Logseq token " LOGSEQ_API_TOKEN
export LOGSEQ_API_TOKEN
logseq-lecturer --endpoint http://127.0.0.1:12315/api status
```

`--token-env NAME` reads the token from another variable. `logseq-lecturer paths` shows the settings file, the output folder and every other path the app uses, without connecting.

## Find Lectures

```sh
logseq-lecturer publications list
logseq-lecturer publications list --by-parent
logseq-lecturer groups list
```

The lists contain the same Lectures and Lecture Groups as the desktop list. `--type document` lists documents instead of presentations, `--search TEXT` filters by title, and `--by-parent` groups the rows by parent page as the desktop view does.

You can identify a Lecture in three ways.

- its title, for example `Intro` (case and extra spaces are ignored).
- its parent path, for example `"Software Design/Intro"`.
- its UUID or its key `GRAPH_UUID/PUBLICATION_UUID` from `publications list --format json`.

If a title is used more than once, the command stops with exit code 4 and lists the candidates with their parent paths. Use the parent path or the key instead. Parts of titles are never matched.

## Check without writing

```sh
logseq-lecturer check --group "Semester 1"
logseq-lecturer check Intro --strict
```

Check reads the Lectures and reports problems without writing to the output folder. It exits with code 1 if there is an error. With `--strict`, warnings fail too. Check does not run Typst or the presentation renderer, so a problem that only these find is reported by Generate.

## Generate

```sh
logseq-lecturer generate Intro
logseq-lecturer generate --group "Semester 1" --keep-going
logseq-lecturer generate --parent "Courses/Software Design"
logseq-lecturer generate --all --type document
```

Generate is incremental, as in the desktop app: unchanged outputs are kept. Add `--force` for a full run. Name the Lectures, or use exactly one of `--group`, `--parent` or `--all`. `--parent` includes the whole branch below the page.

By default, Generate uses the outputs, Theme, Template and Preset that the Lecture and its DesignProfile choose. For one run you can override them: `--outputs presentation|document|both|none`, `--theme ID` for both outputs, `--presentation-theme`, `--document-theme`, `--presentation-template`, `--document-template`, `--preset` and `--app-preset`. These options are not saved. `logseq-lecturer themes list`, `templates list`, `presets list` and `app-presets list` show the IDs the desktop menus offer; add `--output presentation` or `--output document` to see what fits one output. `catalog show ID` shows where an artifact comes from.

`--output-dir`, `--artifact-root` and `--keep-generations`/`--no-keep-generations` change the output location for one run, again without saving.

When a Lecture fails, Generate prints its problems in the same words as the desktop Problems tab and exits with code 1. It stops at the first failure unless you pass `--keep-going`.

### Put one build in a folder of your choice

```sh
logseq-lecturer generate Intro --into /srv/www/intro
```

`--into` puts the Current build of one Lecture directly into the folder: `index.html` and the PDF are at the top of the folder. Use it, for example, for a web server or a synchronised folder. The rules:

- The folder must be empty, or it must already contain this Lecture's build. A folder with other files, or with another Lecture's build, is refused and nothing is changed. The command exits with code 1 and `BUILD_DESTINATION_CONFLICT`.
- On an update, Lecturer replaces only the files it installed. Files you added yourself, such as `CNAME`, stay.
- Lecturer keeps its bookkeeping in a hidden `.lecturer` folder inside the destination. Do not delete it while you still want updates in that folder.
- `--into` takes exactly one Lecture, and cannot be combined with `--output-dir` or with generation history.

## Follow changes and Preview

```sh
logseq-lecturer watch Intro
logseq-lecturer preview Intro --open
```

`watch` generates again after every change in Logseq, like **Automatic generation** in the desktop app. A failed run is reported and watching continues. `preview` serves the live Preview and prints its URL; `--open` also opens the browser, and `--host`/`--port` choose the address. Both run until you press Ctrl+C or the process receives SIGTERM, and then exit with code 130 or 143.

## Outputs and cleanup

**Check the dry run first.** Collection deletes older versions and unused cache files. Keep a separate copy of anything you need to retain.

```sh
logseq-lecturer outputs list
logseq-lecturer outputs collect --dry-run
```

Only run the next command if you want to delete the listed files.

```sh
logseq-lecturer outputs collect
```

`outputs list` shows what the Artifacts tab shows. `--all` also shows entries hidden in the tab. `outputs collect` removes old Generations and unused cache files and keeps the three most recent Generations of each Lecture, anything an open Preview still uses and anything newer than the grace period. `--keep N` and `--grace-seconds S` change these limits. `--dry-run` reports what would be removed and removes nothing. If an export is running, collection waits for another time and exits with code 1.

## Settings

```sh
logseq-lecturer settings show
logseq-lecturer settings set output-dir /srv/lecturer
logseq-lecturer settings unset output-dir
printf '%s\n' "$TOKEN" | logseq-lecturer settings set logseq.token -
```

Settings use the YAML keys of the settings file; `settings show` lists the keys in use, and the source distribution has a commented example in `apps/lecturer-app/docs/native-config.example.yaml`. `set` checks the value before it saves anything: an unknown key or a value the desktop app would reject is refused, and the file stays as it was. Other keys and their values are kept. `show` and `get` never print the token. With `-` as the value, `set` reads it from standard input, so the token does not appear in the shell history.

To copy a Template into your own catalog and use it right away:

```sh
logseq-lecturer templates copy suite-default course-look --to ~/lecture-catalog --add-root
```

To see what a Theme may set for a Template, and what a Theme sets itself:

```sh
logseq-lecturer catalog show suite-default
```

For a Template the result lists each Theme token with its type, its outputs and its default; for a Theme it lists the tokens that the Theme sets in its own manifest, without the inherited ones. Both also list the font families they ship, with their files. The [Themes](themes.md) page explains the tokens of Suite Default.

## Versions

`logseq-lecturer --version` prints one line. `logseq-lecturer version` reports the versions of the app, the plugin it was released with, Typst, Python, the qualified Logseq version and the authoring revision. If Logseq is reachable, it also reports the Logseq version, the installed Lecturer plugin version and whether the graph's Lecturer tags and properties are complete. If they are out of date, open **Lecturer › Settings… › Setup** in Logseq and choose **Install / update**. `version --check` exits with code 1 if the installed plugin is missing or differs from the one released with the app, or if anything else needs an update, and with code 3 if Logseq is not reachable.

## Scripts and exit codes

`--format json` prints one JSON document on standard output. It has the members `schema` (`logseq-lecturer/cli-v1`), `command`, `status`, `result` and, after a failure, `error` and `problems`. Progress goes to standard error; `--quiet` turns it off. `watch` prints one JSON line per event. `generate --report FILE` also writes the document to a file.

For each Lecture, `generate --format json` reports `outputMode`, `generationId`, `revision`, `build.directory`, `build.entrypoints` and `targets`. Use `build.entrypoints.document` for the PDF path.

| Exit code | Meaning |
| --- | --- |
| 0 | Done. |
| 1 | A Lecture failed, Check found problems, or collection is busy. |
| 2 | The command line or a setting is invalid. Nothing was changed. |
| 3 | Logseq is not reachable or the token is wrong. |
| 4 | A Lecture, Group or parent page was not found or is ambiguous. |
| 130, 143 | `watch` or `preview` stopped after Ctrl+C or SIGTERM. |

## Moving from `export` and `collect`

The commands `export` and `collect` of earlier versions are replaced. Run with the old options, they exit with code 2 and print the replacement command:

| Before | Now |
| --- | --- |
| `export --graph G --publication P` | `generate G/P --force --format json` |
| `export … --changed-only` | `generate …` (incremental is the default) |
| `export … --targets document` | `generate … --outputs document` |
| `export … --templates DIR` | `settings set templates.root-directories '["DIR"]'`, and `settings set templates.only-custom-directories true` to leave the built-in catalog out |
| `collect --artifact-root R` | `outputs collect --artifact-root R` |

For a custom template catalog, see [Select an independent theme](themes.md#select-an-independent-theme).
