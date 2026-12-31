# Update an existing graph

**Back up the graph before you start.** Keep the backup until you have checked a familiar Lecture in both outputs. If you are new to Lecturer, [install both parts](install.md) instead.

Update Lecturer the same way you installed it.

- **Logseq Marketplace.** In Logseq, open **… › Plugins › Installed**. Find **Lecturer**, choose **Check update** and apply the update if offered. Check that Lecturer is enabled and note the version beside its name.
- **Manually loaded plugin.** Disable the unpacked plugin, replace the contents of its folder with the extracted plugin ZIP from the new release and reload it. Keep the plugin ID `logseq-lecturer`.

Updating the plugin leaves the graph unchanged.

1. Install the desktop app from the [release matching the plugin version](https://github.com/secondbrain-tools/logseq-lecturer/releases). If you cannot find a match, wait before changing the graph.
2. Open the graph in Logseq. Choose **Lecturer › Settings… › Setup** and check its name. Keep the existing tag prefix.
3. [Read the status](#read-the-setup-status) and review the proposed changes. You can cancel the review without changing the graph. If you change a setup option, review again.
4. If you previously used **Publication**, check the [tag names](#upgrade-from-publication) before confirming. For an update, choose **Update now**. For a first installation on this device, use **Install now** after checking the review.
5. Wait for **Up to date**. In the desktop app, choose **Logseq › Reload schema** after changes to installed definitions. Generate a familiar Lecture and [check older settings](#check-older-content).

## Read the Setup status

The status uses a record on this device. **Check installation** reads the actual graph without changing it.

| Status | What to do |
| --- | --- |
| **Not checked on this device** | Choose **Review and install**. Another computer may have set up this graph already. |
| **Check needed** | Choose **Check installation** once for an earlier installation. |
| **Update available** | Choose **Review and update**. Read the list of changes and resolve any named conflict. |
| **Up to date** | No update is pending. To investigate missing tags, use **Check installation**. |
| **Installation stopped** | Earlier steps may already be saved. Stay in the same graph, choose **Review changes** and check what remains before confirming again. |

On large graphs, a phase may take time. If Setup says it is still working, wait. If only the review failed, choose **Review again**. A failed review has written nothing.

## Upgrade from Publication

Leave **Restore renamed tags to their default names** off. A review message may call this “Reset custom tag names”. Check the names in the review, replacing `ll.` with your graph's prefix.

| Earlier name | New name |
| --- | --- |
| `ll.Publication` | `ll.Lecture` |
| `ll.PublicationGroup` | `ll.LectureGroup` |

Setup renames the tags in place. Pages keep their titles, properties and references. If another tag already has a target name, resolve that conflict in Logseq and review again. Avoid creating replacement tags by hand.

## Check older content

Setup preserves saved values. A setting that is no longer used can still be present in Logseq.

- Stored **Tip** and **Question** tones now appear in generated files. For an old `Block.Callout`, use a text Block, select **Callout** under **View** and choose a **Tone**.
- Replace `Block.Question` and `Block.Exercise` with ordinary Blocks using **Question** and **Exercise** under **Tone**. An older Question View alone leaves the Tone unset.
- Since schema 18, Lecturer ignores the former shared **Media width**, **Media height**, **Autoscale** and **Natural** fit. [Choose a media size](media.md#size-images-and-other-media) where needed.

## Maintain the installation

In **Setup › Options**, choose **Review and apply** to apply changed options even when Setup says **Up to date**. Open **Maintenance** for the following tasks.

- **Check installation** reads tags and fields. If something needs repair, choose **Review changes**.
- **Rename tag prefix** lets you change `ll.` to a prefix such as `pub.`. Choose **Review rename** and check the count and sample name before **Rename now**. A name conflict blocks the rename. Assignments, links and exports keep working. Text that mentions a tag stays as written. Custom names stay in place unless you choose to restore the default names in Options.
- **Apply hide-empty setting only** hides empty Lecturer fields. Reload Logseq to update the display.
- **Convert legacy visibility values** handles unambiguous older Presentation and Document values. Back up this graph, choose **Preview conversion**, review the count and confirm the backup before choosing **Apply exact conversions**.

**Before removal**, back up the graph. If you want to stop using the plugin, disabling it keeps your content intact. **Remove Lecturer from this graph** deletes unused Lecturer tags and fields. Choose **Check what blocks removal** first. Removal is blocked while content uses them. Type `UNINSTALL` only when you intend to enable removal.

Each action shows its result beside the button. **Operation report** shows the latest entry and opens on failure. Review the report before sharing a copy. **Copy report** and **Save report** work while it is collapsed. Expand it for **Clear history**.

### Choose the desktop appearance

In **File › Settings… › Appearance**, choose **Light**, **Dark** or **Match system**. The default follows your Linux desktop and uses light windows if no preference is available. Changes apply immediately. Slides, Preview and the PDF keep their [Theme](themes.md).

Earlier app versions copied `DejaVuSans.ttf` into `~/.local/share/fonts`. The app now supplies its own fonts. You may remove the old copy if you know it came from Lecturer and no longer need it.

### Find third-party licenses

In the desktop app, choose **Help › Third-party licenses**. Search for a component
such as `reveal.js` or a license such as `MIT`. Select a result to read its notice
offline. **Open project in browser** follows the selected project's link. The
AppImage also lists its embedded runtime. A wheel installation lists bundled
resources separately from dependencies supplied by your Python environment.

If the notices cannot be read, reinstall the same version or open
`THIRD-PARTY-NOTICES.html` from its release. The [release files](releases.md#publish-manually)
include the application, plugin and launcher sources in `corresponding-source.tar.xz`.
See `appimage-runtime/BUILD.md` inside the archive for launcher instructions.
