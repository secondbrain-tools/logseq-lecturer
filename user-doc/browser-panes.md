# Present live web pages

Use a **Browser Pane** for a single page. Add a **Browser** when you want to switch tabs or present several pages together. Install the matching Lecturer app and plugin, then run **Install schema**. Replace `ll.` below with the prefix you installed.

For a live editor, start with [code-server in Presentation services](presentation-services.md#try-code-server-on-its-own). To put a preview beside the editor, [set up Live Coding](#set-up-live-coding).

## Place a page

1. Create a bullet directly under a Slide and give it a short title, such as **Sampling**. Hover over the row, open the arrow beside **Block** and choose **Browser Pane**. You can also add `#ll.Block.BrowserPane` manually.
2. Choose **Website** under **Page source** and enter an absolute HTTP or HTTPS **URL** for a page you trust. Use an address without credentials. For **Icon**, enter a symbol such as ∿ or choose `favicon` for the site's own icon.
3. Choose a **Browser display**. **Browser** shows named tabs and addresses. **Focus** starts with compact tabs and hides the addresses. **Embed** shows a single page without controls. Leaving this setting empty on a standalone pane keeps the original title and icon.

<!-- Capture: browser-focus. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, plugin 5dce051f9cb35991, schema 33 fields in an isolated Logseq 2.0.2 graph, Linux, English, light, 100%. Ribbon only. -->
<figure style="break-inside: avoid; margin-inline: 0">

![A standalone Browser Pane with Website, https://example.org/ and Focus selected.](images/browser-focus.png)

<figcaption>

*Focus starts with the address hidden. A standalone pane has its own display and size settings.*

</figcaption>
</figure>

4. Generate the slides and try the page in Preview. Test the actual site before the lecture. Some sites refuse embedding. Use **Open … in new tab** in Browser or Focus if needed.

**Hiding an address is a presentation choice.** The configured URL can still appear in the HTML and PDF. Keep secrets out of the graph. The address row shows the host and port last requested through Lecturer. It cannot track links followed inside the page.

**Site icons make a request during the presentation.** With `favicon`, the tab or standalone label requests `/favicon.ico` from the site when the page first opens. Changing the host or port in the address row updates the icon. Sites that only advertise an icon at another path keep the default symbol. Use a text symbol for a predictable icon offline. Embed has no icon.

**Fill free space** uses the height left after titles, other content and the footer. Multiple flexible Browsers in a flow share that space. **Fit to slide** limits the preferred surface to 380 pixels. For **Custom**, enter a positive length such as `320px` or `18rem` in **Browser height**.

For the PDF, put an explanation under each pane. The document includes the text and any authored website link in outline order, including tabs that start hidden. Use **Visibility** to exclude an entry from an output.

## Find a setting in the ribbon

| What you want to change | Where to edit it |
| --- | --- |
| **Initial placement** and **Lock pane** | Look under **Tab** on a Browser Pane or Group directly inside a Browser. A standalone pane always starts visible. For a pane inside a Group, edit the Group directly under the Browser. |
| **Browser display**, **Browser size**, **Browser height** | Look under **Display** on the Browser or standalone pane. Choose **Custom** to see the height. |
| **Browser session** and **Page key** | Set the session on the Browser and the key on each page under **Session**. A standalone pane has both fields. |
| **Icon**, **Page source**, **URL**, **Service ID** | Use **Page** on the pane. Choose **Website** for a URL or **Service** for a Service ID. |
| **Port**, **Domain preset** | Choose **Local preview**, then open **Connection**. |
| **Project source**, **Project directory**, **Project ID** | Choose **Code server**, then open **Connection**. Use **Runtime directory** for a relative folder such as `demo`. For your own files, choose **Workspace project** and enter a [Project ID](workspaces.md#configure-a-project) such as `sampling`. |

## Change an address during a presentation

1. In **Browser** or **Focus**, choose **URL** if the address rows are hidden. Click the host with the pencil in the pane you want to change. **The audience can see the full address while you edit.** Keep secrets out of the address.
2. Press **End** to append parameters, or edit the port directly. For example, change `http://localhost:5173/plot` to `http://localhost:5174/plot?rate=2`. The server must already be listening on that port. The address must start with `http://` or `https://` and contain no credentials.
3. Press **Enter** or choose the arrow to load the page. Press **Escape** or leave the field to cancel. Navigation can discard unsaved work in that pane.
4. **Reload** and **Open … in new tab** use the confirmed address. Choose the house button, **Restore original address**, to return to the configured destination.

The change lasts for this live page in the open deck. Tabs and Slides that share the page keep it. The graph, generated files and service settings stay unchanged. When a service stops or its binding changes, the edited address is cleared. The code-server editor keeps its private project binding. You can edit the preview beside it.

## Prepare a group and a spare tab

Directly under a Slide, write **Live coding**. Open the arrow beside **Block** and choose **Browser**. Add the child rows yourself. On **Editor** and **Docs**, choose **Browser Pane**. On **Demo**, open the arrow beside **Browser Pane** and choose **Group**. Its two children also offer **Browser Pane**.

Choose the display and size on **Live coding**. Give each Browser Pane its own destination. The resulting outline has these tags.

```text
Live coding       #ll.Block.Browser
  Editor          #ll.Block.BrowserPane
  Demo            #ll.Block.Group
    Sampling      #ll.Block.BrowserPane
    Console       #ll.Block.BrowserPane
  Docs            #ll.Block.BrowserPane
```

Choose **Columns** for Live coding, turn on **Lock pane** for Editor and set **Initial placement** on Docs to **Tab only**. Choose **Rows** and enter `2:1` for the row tracks of Demo. Generate and select Docs. Editor stays on the left. Selecting Demo again brings back both pages on the right.

Only visible entries can start locked. To change a locked pane or Group to **Tab only**, turn off **Lock pane** first.

The Group counts as one tab and two visible pages. Keep one to three pages visible. Add as many spare tabs as needed. For a simpler pair, place Sampling directly beside Editor and omit Demo and Console.

## Present and rearrange

- Select a visible tab to make it active. A new tab replaces the most recently active unlocked entry that can accommodate it. A lock keeps the entry in place while you continue to interact with the page.
- Use **Split** on the right or right-click a visible tab. Choose a layout or select a page and choose **Left**, **Right**, **Above** or **Below** relative to the named entry. At three pages you can move an existing entry. If a direction is disabled because it would move a page across a locked entry, unlock that entry first. Drag a divider or focus it and use the arrow keys.
- Use **Group** to keep an unlocked split together. **Ungroup** restores separate tabs. **Move to tabs** releases the space without closing the page.
- **URL** switches all address rows together. **Maximize browser** covers the slide. **Maximize pane** enlarges one page inside that view. Restore the pane, then the Browser, to return to the slide.
- Use **Escape** in the outer controls to close a menu. Select **Return to slide** before navigating with the arrow keys. While editing inside a page, the page handles its own keyboard input.
- **Restore original layout** resets the arrangement and locks. **Reload** navigates just the selected page and can discard unsaved input. Changes to the layout last for this open deck.

To continue an experiment on another Slide, set **Browser session** to `signals` on both Browsers and **Page key** to `sample` on the matching panes. Use the same destination and capitalization. A standalone pane takes both settings itself. Each shared page can occur only once on a Slide. Without keys, two copies of the same URL are independent. Save important work before replacing or closing the deck.

## Set up Live Coding

For your own files, [configure a Workspace project](workspaces.md#configure-a-project). You can also [introduce prepared files](project-steps.md). **Create live coding pair** uses a folder packaged with the runtime.

Use trusted code and a private machine. The bundled code-server launch listens on loopback with authentication disabled. The editor runs with your account's permissions. A session copy protects the original project from ordinary edits and does not sandbox commands.

For the built-in editor with an automatic preview port, [try the code-server and Vite exercise](presentation-services.md#try-the-included-exercise). For an independently started preview with a fixed port, follow these steps.

1. Install the external `code-server` executable. In [Composition](app-components.md#manage-artifact-selections-in-logseq), include the `code-server` runtime. Review and enable it in **Settings → Services → Configure and check…**. Use a runtime with declared project files or enter `.` for the runtime working directory. A project folder is relative to that directory. Use relative paths here. Enter local folder locations in Workspaces.
2. Prepare a separate local preview service and note its port. Open the inspector for an empty Browser, expand **Live Coding**, choose **Local preview port**, enter the relative project and port, review the pair and choose **Create live coding pair**. If interrupted, inspect the existing children before retrying with the same values.
3. Generate and open the presentation through Preview. The **Code server** pane uses the session project. **Local preview** connects to the configured port or domain preset. Start the preview application yourself. To see edits reflected in that application, run it against the same session copy, for example from the editor terminal.

Use the editor's terminal or supply a separate web page for a console. An icon never starts a service. Export changes you need to keep before ending the session. A static copy of the slides has no private runtime bindings.
