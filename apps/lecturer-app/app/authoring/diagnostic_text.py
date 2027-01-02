"""English descriptions of Diagnostics: what is wrong, where, why and what to do.

Pure: driving adapters (desktop GUI, CLI) render the returned views. Codes stay
the stable identity; this text is presentation and may change between versions.
Explicit entries were checked against their raise sites. Families describe
groups of related codes; any other code receives the generic description.
"""
import re
from collections.abc import Mapping
from dataclasses import dataclass,field,replace
from .slide_reference import format_slide_reference

@dataclass(frozen=True)
class MessageSpec:
    summary:str
    explanation:str
    action:str

@dataclass(frozen=True)
class DiagnosticView:
    severity:str
    target_label:str
    summary:str
    outcome:str
    location_text:str
    explanation:str
    action:str
    technical:Mapping=field(default_factory=dict)

M=MessageSpec
SUPPORT=' If the cause is unclear, use Copy for support.'
MESSAGES:Mapping[str,MessageSpec]={
    'MERMAID_SOURCE_REQUIRED':M('This Mermaid diagram has no source.','Lecturer needs Mermaid code, not the Logseq preview.','Enter Mermaid code in the code block or add it as a visible child of the Bermaid or Mermaid renderer.'),
    'MERMAID_CHILD_INVALID':M('This diagram contains a block that cannot be used as Mermaid code.','A Bermaid or Mermaid renderer reads its direct children as source lines.','Put the code directly under the renderer and move other content outside it.'),
    'MERMAID_TOOL_UNAVAILABLE':M('Lecturer cannot start the Mermaid converter.','Bermaid and Mermaid diagrams use Pele with the QuickJS-NG runtime.','Restart npm run dev:app for a Linux checkout, replace a damaged AppImage, or install QuickJS-NG (qjs) on PATH for a Python wheel.'),
    'DRAWIO_TOOL_UNQUALIFIED':M('Lecturer cannot use Draw.io Desktop.','Draw.io diagrams need a separate installation of Draw.io Desktop 32.6.1.','Set tools.drawio.executable to the installed program path and tools.drawio.version to 32.6.1.'),
    'DRAWIO_BUNDLE_UNAVAILABLE':M('The Draw.io installation is incomplete.','Lecturer cannot find resources/app.asar beside the Draw.io executable.','Point tools.drawio.executable to the program in a complete Draw.io Desktop installation.'),
    'MERMAID_RENDER_FAILED':M('Lecturer could not render this Mermaid diagram.','Pele could not produce a usable SVG from the saved code.','Check the diagram syntax and Pele support, or replace the diagram with an exported image.'),
    'RENDERER_MACRO_UNSUPPORTED':M('Lecturer does not recognize this renderer.','Logseq plugins do not run in the generated files.','Use a supported renderer on its own block or replace the preview with an image.'),
    'APP_COMPONENT_IN_NOTE':M('An app component is inside a speaker note.','App components can only be placed on slides, not in notes.','Move the app component out of the note into the slide content.'),
    'ASSET_REFERENCE_UNAVAILABLE':M('An image or file reference cannot be resolved.','The block refers to an asset that Lecturer cannot find in the graph.','Re-insert the image or file in Logseq, or remove the reference.'),
    'AUTHORING_CONTENT_TYPE_UNSUPPORTED':M('This element cannot be part of a lecture.','Lecture groups, sources, source contributors and design profiles are configuration elements, not content.','Move the element out of the Lecture outline.'),
    'AUTHORING_CONTEXT_INVALID':M('This element is in a place where its type is not allowed.','Its Lecturer type requires a different parent, for example a Slide inside a Lecture or Chapter.','Move the block to an allowed parent or change its type.'),
    'BACKGROUND_IN_NOTE_UNSUPPORTED':M('A background is inside a speaker note.','Backgrounds apply to slides or blocks and cannot be set from a note.','Move the background block out of the note.'),
    'BACKGROUND_MULTIPLE_PROVIDERS':M('This slide has more than one background.','Only one background block or background setting can apply to the same slide or block.','Keep one background and remove the others.'),
    'BACKGROUND_TARGET_REQUIRED':M('A background has nothing to apply to.','A slide background must be inside a Slide, and a block background must be inside an ordinary block.','Move the background block under the Slide or block it belongs to.'),
    'DIAGNOSTICS_TRUNCATED':M('More problems were found than are listed.','{omitted} further errors for this output are not shown.','Fix the listed problems and generate again to see the rest.'),
    'DECLARED_RESOURCE_MISSING':M('The file "{file}" of "{artifact}" is missing.','The manifest of "{artifact}" names "{file}" under resources, but the file does not exist or is not listed in include-paths.','Add "{file}" to "{artifact}" and to its include-paths, or remove it from resources.'),
    'DECLARED_RESOURCES_INVALID':M('The entry "{role}" under resources of "{artifact}" cannot be used.','Each entry names one file or a list of files.','Correct the entry "{role}" in the manifest of "{artifact}".'),
    'ARTIFACT_TARGET_INAPPLICABLE':M('The artifact "{artifact}" does not apply to this output.','It was selected for this output, but it supports other outputs only, so it was left out.','Remove "{artifact}" from the selection for this output.'),
    'DOCUMENT_ANIMATION_STATIC':M('The PDF shows animated content in full.','A PDF has no reveal steps, so every element that appears step by step in the Presentation is printed at once.','No action is needed. Use Visibility to leave content out of the PDF.'),
    'BROWSER_SERVICE_INVALID':M('This service is unavailable in the composition.','The ID must name a selected web service with valid dependencies.','Check Service ID and select the required runtimes in Composition.'),
    'BROWSER_CAPACITY':M('This Browser cannot show the selected pages together.','The initial layout needs one to three visible pages. Each visible page inside a Group counts.','Set extra entries to Tab only, or reduce the size of the Group.'),
    'BROWSER_EMBED_INVALID':M('Embed needs one page.','An embedded page has no controls for switching tabs.','Keep one page or choose Browser or Focus.'),
    'BROWSER_MEMBER_INVALID':M('This block cannot be placed here.','A Browser contains Browser Panes or Groups of those panes.','Move other content outside the Browser or put explanatory text under a Browser Pane.'),
    'BROWSER_LAYOUT_INVALID':M('This Browser has an unsupported layout.','A Browser and its Groups split their space horizontally or vertically.','Choose Columns or Rows.'),
    'BROWSER_TRACKS_INVALID':M('The Browser tracks do not match the visible entries.','Each visible entry needs one positive weight.','Use a ratio such as 2:1 for two entries or clear the tracks.'),
    'BROWSER_LOCK_INVALID':M('A hidden tab cannot start locked.','A lock protects a visible position.','Choose Shown or remove the lock.'),
    'PROJECT_KEY_INVALID':M('The Project ID or Step is missing or invalid.','Workspace references use portable names with consistent capitalization.','Use up to 64 letters, digits, hyphens or underscores, starting with a letter or digit. Choose the folder in Workspaces.'),
    'PROJECT_ACTION_INVALID':M('The Project action is invalid.','Only prepared Projects use actions.','Clear the action or select Replace, Add or Continue.'),
    'BROWSER_PROJECT_INVALID':M('The editor project is unavailable.','The editor can open only a folder from its private runtime copy.','Check the project resources and specify a relative folder, or use . for the runtime root.'),
    'BROWSER_SESSION_REQUIRED':M('A page key needs a Browser session.','The session name identifies the set of shared pages.','Set Browser session on the Browser or clear Page key.'),
    'BROWSER_PAGE_CONFLICT':M('This shared page has conflicting placements.','A shared page can appear once per Slide and needs the same destination throughout the deck.','Check the destination or choose a separate page key.'),
    'BROWSER_URL_INVALID':M('The website address is invalid.','A Browser Pane needs a complete HTTP or HTTPS address without credentials.','Check the host and port and remove credentials.'),
    'BROWSER_PORT_INVALID':M('The preview port is invalid.','A local preview needs an available TCP port.','Enter an integer from 1 to 65535.'),
    'BROWSER_DESTINATION_REQUIRED':M('This Browser Pane has no destination.','Each Browser Pane needs a destination, even when it starts as a tab.','Choose a Page source and enter its destination, or remove the unused pane.'),
    'BROWSER_HEIGHT_INVALID':M('The Browser height is invalid.','Custom height needs a positive length.','Enter a length such as 320px or choose Fill free space.'),
    'DOCUMENT_BROWSER_STATIC':M('The PDF shows a browser pane as its text and link.','A PDF cannot show a live web page. It prints the content of the block and the address of the page.','No action is needed. Use Visibility to leave the browser pane out of the PDF.'),
    'DOCUMENT_CENTERED_STACK_NATURAL_FLOW':M('The PDF prints a centered stack one element below the other.','A page of the PDF has no slide height to center in, so the elements follow in their order.','No action is needed.'),
    'DOCUMENT_CODE_HIGHLIGHTS_STATIC':M('The PDF shows code without its highlight steps.','A PDF has no steps, so the code is printed once, without the lines that the Presentation highlights one after the other.','No action is needed.'),
    'DOCUMENT_CODE_NATURAL_HEIGHT':M('The PDF prints code at its full height.','A PDF cannot scroll, so the maximum height of the code block is not used and every line is printed.','No action is needed.'),
    'DOCUMENT_DIAGRAM_STATIC':M('The PDF shows a diagram as a picture.','A PDF cannot show an interactive diagram. It prints the complete diagram as a picture.','No action is needed.'),
    'DOCUMENT_MEDIA_BLEND_NORMAL':M('The PDF shows a picture without its blend mode.','A PDF prints the picture as it is, without mixing it with the background.','No action is needed. Reset Blend mode if the Presentation should look like the PDF.'),
    'DOCUMENT_MEDIA_BORDER_STANDARD':M('The PDF draws the standard border around a picture.','A custom border is shown in the Presentation only. The PDF draws a thin standard border instead.','No action is needed. Choose the standard border if both outputs should look the same.'),
    'DOCUMENT_MEDIA_SHADOW_OMITTED':M('The PDF shows a picture without its shadow.','A shadow is shown in the Presentation only.','No action is needed.'),
    'DOCUMENT_PLACEMENT_NATURAL_FLOW':M('The PDF prints a placed element in the text flow.','A page of the PDF has no slide area to place an element in, so it follows the text before it.','No action is needed.'),
    'DOCUMENT_ROW_TRACKS_NATURAL_FLOW':M('The PDF does not use the row sizes of a layout.','A page of the PDF has no slide height to divide, so every row takes the height of its content.','No action is needed.'),
    'DOCUMENT_ROWS_NATURAL_FLOW':M('The PDF prints a rows layout one row below the other.','A page of the PDF has no slide height, so the rows follow each other at the height of their content.','No action is needed.'),
    'DOCUMENT_TABLE_PRINT_SURFACE':M('The PDF prints a table view as a table.','Showcase, Step, Tag and Card views are shown in the Presentation only. The PDF prints the same rows and columns as a table.','No action is needed.'),
    'DOCUMENT_TITLE_SLIDE_OMITTED':M('A Title Slide with content is printed nowhere.','A Title Slide without a Visibility value is shown in the Presentation only, and this Lecture generates no Presentation. The content below the Slide is missing from the PDF.','Set the Slide type to Standard, or set Visibility to Always or Document only.'),
    'DOCUMENT_VIDEO_STATIC':M('The PDF shows one frame of a video.','A PDF cannot play a video. It prints a still picture of the video.','No action is needed. Use Visibility to leave the video out of the PDF.'),
    'DOCUMENT_COLUMN_BREAK_SINGLE_COLUMN':M('A column break has no effect here.','This element is printed in one text column, so there is no next column to start. An element across the text columns is always printed in one column.','Remove Column break before from the element, or use Page break before.'),
    'DOCUMENT_LAYOUT_LINEARIZED':M('A layout is printed as plain flow in the PDF.','The layout cannot keep its tracks or bullets in the PDF: it is inside another layout with tracks, its track sizes cannot be used, or an element inside it has a page break, a column break, Span columns or a Columns value of its own. Its children are printed one below the other, in their order.','Remove the page setting from the inner element, or set it on the element that holds the layout.'),
    'DOCUMENT_PAGINATION_SURFACE_LINEARIZED':M('A framed element is printed without its frame in the PDF.','The element contains an element with a page break, a column break, Span columns or a Columns value of its own. A frame cannot continue across such a boundary, so the content is printed as plain flow, in its order.','Remove the page setting from the inner element, or set it on the framed element itself.'),
    'DOCUMENT_REGION_LINEARIZED':M('A Columns value is ignored in the PDF.','The element is inside a layout track. A track keeps the number of text columns of its layout.','Remove the Columns value, or move the element out of the layout.'),
    'FIGURE_LABEL_DUPLICATE':M('Two figures use the same label.','Figure labels must be unique so that references point to one figure.','Give one of the figures a different label.'),
    'GENERATION_CANCELLED':M('Generation was cancelled.','The export stopped before it finished. The previous build is unchanged.','Generate again when ready.'),
    'HTML_LAYOUT_UNKNOWN':M('This block uses an unknown layout.','The layout mode is not one that the presentation supports.','Choose a supported layout mode, or reset the layout field.'),
    'NONPORTABLE_SPACING':M('A spacing value cannot be used.','Spacing must consist of one to four supported lengths.','Enter one to four lengths, for example 1em 2em.'),
    'OCCURRENCE_COLLISION':M('Lecturer hit an internal problem.','Two planned occurrences received the same identity. The previous build is unchanged.','Generate again.'+SUPPORT),
    'SETTINGS_DEFAULT_FIELD_UNKNOWN':M('Configured defaults contain an unknown field.','A default value names a field that this Lecturer version does not know.','Remove the unknown field from the configured defaults.'),
    'VIEW_KIND_MISMATCH':M('The selected view does not fit this kind of block.','Some views apply only to tables, others only to ordinary content.','Choose a view that matches the block, or reset the field.'),
    'MARKDOWN_TABLE_HEADER_MISMATCH':M('A Markdown table header does not match its separator row.','The header and the separator line below it must have the same number of columns.','Make the header and separator rows the same width.'),
    'NATIVE_EMBED_UNSUPPORTED':M('An embedded block or page cannot be published.','Lecturer does not expand Logseq embeds into lecture content.','Replace the embed with the content itself or with a block reference.'),
    'NATIVE_PROPERTY_SCHEMA_MISMATCH':M('A Lecturer field has an unexpected definition in this graph.','The field type or cardinality in Logseq differs from what this Lecturer version expects.','Reinstall the schema from the Logseq extension, then generate again.'),
    'NATIVE_TYPE_CONFLICT':M('This block has conflicting Lecturer types.','A block can have only one Lecturer content type, for example Slide or Chapter.','Remove all but one Lecturer type tag from the block.'),
    'NESTED_PUBLICATION_UNSUPPORTED':M('A lecture contains another lecture.','Lectures cannot be nested.','Move the inner lecture out, or remove its Lecture tag.'),
    'PRESENTATION_CONTENTS_CHAPTER_REQUIRED':M('A presentation contents block needs chapters.','This contents mode lists chapters, but the Lecture has none to list.','Add Chapters, or change the contents settings.'),
    'PRESENTATION_SLIDE_REQUIRED':M('Content is outside a slide.','In a presentation, tagged content must belong to a Slide. This block is attached directly to a Chapter or the Lecture.','Indent the block under a Slide, make it a Slide, or remove its Lecturer tag to leave it out of the presentation.'),
    'PUBLICATION_DATE_LABEL_REQUIRED':M('The lecture date label is missing.','The selected date mode shows a custom label, but no label is set.','Enter a date label, or choose another date mode.'),
    'PUBLICATION_DATE_REQUIRED':M('The lecture date is missing.','The selected date mode needs a date, but none is set.','Set a lecture date, or choose another date mode.'),
    'PUBLICATION_MISSING':M('The lecture no longer exists.','Lecturer cannot find the selected lecture in the connected graph.','Reload the selection and choose the lecture again.'),
    'PUBLICATION_TAG_REQUIRED':M('The selected page or block is not a lecture.','It does not carry the Lecture tag.','Add the Lecture tag in Logseq, or select another lecture.'),
    'REFERENCE_HIDDEN':M('A reference points to content that is hidden in this output.','The referenced block is excluded from this output, so the link would lead nowhere.','Change the Visibility of the referenced block, or remove the reference.'),
    'REFERENCE_MISSING':M('A reference points to a block that cannot be found.','The referenced block was deleted or is not part of the captured graph.','Update or remove the reference.'),
    'REFERENCE_NOT_RENDERED':M('A reference points to content that is not shown.','The referenced block belongs to the lecture but produces no visible output here.','Reference visible content, or remove the reference.'),
    'SLIDE_TYPE_INVALID':M('This slide has an unknown slide type.','Only Standard and Title are supported.','Set the Slide type to Standard or Title.'),
    'SNAPSHOT_UNSTABLE':M('The outline kept changing while Lecturer read it.','Lecturer could not capture a consistent state of the lecture.','Pause editing briefly and generate again.'),
    'SOURCE_KEY_COLLISION':M('Two sources use the same citation key.','Citation keys must identify one source.','Give one of the sources a different key.'),
    'SOURCE_METADATA_REQUIRED':M('A source is missing required information.','A cited source lacks a required metadata field.','Complete the source in Logseq, or remove the citation.'),
    'SOURCES_DISABLED':M('Citations are used but Sources are switched off.','The lecture cites sources, but its Sources setting is disabled.','Enable Sources for the Lecture, or remove the citations.'),
    'ARTIFACT_UNKNOWN':M('The {type} "{id}" was not found.','Neither the built-in catalog nor a listed template folder supplies it. If "Use only custom directories" is on, Lecturer does not search the built-in catalog.','In Settings › Templates, add the folder that contains "{id}" or turn off "Use only custom directories", or select another {type}.'),
    'COMPOSITION_DEPENDENCY_MISSING':M('A selected app, plugin or runtime needs another one that was not found.','Neither the built-in catalog nor a listed template folder supplies the required one. If "Use only custom directories" is on, Lecturer does not search the built-in catalog.','In Settings › Templates, add the folder that contains the missing one, or turn off "Use only custom directories".'),
    'THEME_INCOMPATIBLE':M('The selected theme does not fit the selected template.','The theme, or a theme it is based on, was made for another template.','Select another theme or template.'),
    'THEME_TARGET_UNSUPPORTED':M('The selected theme does not support this output.','The theme, or a theme it is based on, does not list this output in its manifest.','Select another theme for this output.'),
    'TEMPLATE_TOKEN_DECLARATION_INVALID':M('The template "{template}" declares "{token}" in a form Lecturer cannot use.','A theme token needs a lowercase name, the type color, length, font or image, outputs that the template supports, and a default of that type; an image has no default.','Correct the entry under theme-tokens in the manifest of "{template}".'),
    'THEME_TOKEN_INVALID':M('The value of "{token}" does not fit its type.','The value set by {source} is not a value of the type that the template declares for "{token}".','Give "{token}" a color such as #245b78 or a length such as 36px, as its type requires.'),
    'FONT_DECLARATION_INVALID':M('The font family "{family}" of "{artifact}" is declared in a form Lecturer cannot use.','A font family needs a name on one line and a list of font files (.ttf or .otf) from the include-paths of "{artifact}". DejaVu Sans and DejaVu Sans Mono are bundled and cannot be declared.','Correct the entry "{family}" under fonts in the manifest of "{artifact}".'),
    'FONT_FILE_MISSING':M('The font file "{file}" of "{family}" is missing.','"{artifact}" declares "{file}" for the family "{family}", but the file was not captured with it.','Add "{file}" to "{artifact}" and to its include-paths, or remove it from the declaration.'),
    'FONT_FILE_UNSUPPORTED':M('The font file "{file}" of "{family}" cannot be used.','"{artifact}" declares "{file}" for "{family}". A declared file must hold exactly one face in TrueType or OpenType format; collections and other formats are not supported.','Replace "{file}" in "{artifact}" with a .ttf or .otf file that holds one face.'),
    'FONT_FAMILY_MISMATCH':M('The font file "{file}" holds the family "{found}", not "{family}".','"{artifact}" declares "{file}" for the family "{family}", but the file says it belongs to "{found}".','In the manifest of "{artifact}", declare "{file}" under "{found}", or use a file of "{family}".'),
    'FOOTER_PLACEHOLDER_UNKNOWN':M('The {side} footer text contains "{name}", which is not a placeholder.','The Slides show "{name}" as typed. The placeholders are {{title}}, {{subtitle}}, {{author}}, {{date}}, {{chapter}}, {{slide}} and {{slides}}; {{none}} alone leaves the place empty.','Correct the name in the Footer field of the Lecture or its Design profile, or remove the braces.'),
    'HTML_THEME_FONT_FALLBACK':M('The Slides cannot use the font family "{family}".','"{family}" is not shipped with the selected Template or Theme, so it may be missing where the Slides are shown. Body text uses DejaVu Sans instead; headings use the family of body text. Available families: {available}.','Choose one of the available families, or ship "{family}" with a Theme.'),
    'DOCUMENT_THEME_FONT_FALLBACK':M('The PDF uses DejaVu Sans instead of "{family}".','"{family}" is not shipped with the selected Template or Theme. The PDF uses only shipped families. Available families: {available}.','Choose one of the available families, or ship "{family}" with a Theme.'),
    'THEME_TOKEN_FILE_UNDECLARED':M('The theme "{theme}" does not declare the file "{file}".','"{theme}" sets "{token}" to "{file}", which is not among its include-paths.','Add "{file}" to the include-paths in the manifest of "{theme}".'),
    'THEME_TOKEN_FILE_MISSING':M('The file "{file}" of the theme "{theme}" is missing.','"{theme}" sets "{token}" to "{file}", but the file was not captured with the theme.','Add "{file}" to the folder of "{theme}", or correct the value of "{token}".'),
    'THEME_TOKEN_FILE_UNSUPPORTED':M('The file "{file}" of the theme "{theme}" cannot be used as an image.','"{theme}" sets "{token}" to "{file}". An image token needs an SVG, PNG or JPEG image.','Replace "{file}" in "{theme}" with an SVG, PNG or JPEG image.'),
    'LOGO_SINGLE_IMAGE_REQUIRED':M('This Logo block does not hold exactly one image.','A Logo block of a Design profile holds one image and nothing else: no other text, no second image and no content below it.','Leave one image in the block. Put a second logo into a Logo block of its own.'),
    'LOGO_OUTSIDE_DESIGN_PROFILE':M('This Logo block is not used.','A Logo block works only directly under the Design profile of the Lecture. It is left out of the output here.','Move the block directly under the Design profile, or choose another block type.'),
    'THEME_TOKEN_UNKNOWN':M('The theme "{theme}" sets "{token}", which the template "{template}" does not offer.','The value is ignored; the output is generated without it. The name may be misspelled, or "{template}" may be a copy made before the template offered "{token}".','Correct or remove "{token}" in the manifest of "{theme}", or declare it in "{template}". The command logseq-lecturer catalog show {template} lists the tokens.'),
    'SLIDE_VARIANT_UNSUPPORTED':M('The template "{template}" has no "{variant}" Slides.','The affected Slides are shown in the standard colours. A copy of a template made before it offered this variant has none either.','Choose Standard as the variant, choose another template, or add the variant to "{template}".'),
    'UNKNOWN_PUBLISHER_FIELD':M('This block uses the Lecturer field "{field}", which this version does not know.','The field may come from a newer extension version or an outdated schema.','Update the Lecturer plugin, or remove the field "{field}" from the block.'),
}
_CONTENTS_IMAGE=M('This Contents block stores an image setting that is no longer supported.','Lecturer shows the list without the image and reads no file for it.','Put an image block next to the Contents block, or give the Contents block a Block background. Then remove the stored value in Logseq.')
# Retired fields whose replacement an author has to know, by code and contract field key.
FIELD_MESSAGES:dict[tuple[str,str],MessageSpec]={
    ('BROWSER_DESTINATION_REQUIRED','browser_source'):replace(
        MESSAGES['BROWSER_DESTINATION_REQUIRED'],summary='{pane} has no destination.'),
    ('BROWSER_DESTINATION_REQUIRED','browser_url'):M(
        '{pane} has no URL.', 'The selected Page source is Website.',
        'Enter an HTTP or HTTPS address in URL, or choose another Page source.'),
    ('BROWSER_DESTINATION_REQUIRED','port'):M(
        '{pane} needs a port or domain preset.', 'The selected Page source is Local preview.',
        'Open Connection and enter a Port or choose a Domain preset.'),
    ('RETIRED_INPUT','contents_image'):_CONTENTS_IMAGE,
    ('RETIRED_INPUT','contents_image_position'):_CONTENTS_IMAGE,
    ('RETIRED_VALUE','slide_background'):M('The Slide background of this Slide is not a colour.','Lecturer ignores the stored value and reads no file for it. The field takes a colour such as #e9c46a.','For an image or video, add a block with it to the Slide and give it the type Slide background. Then remove the stored value in Logseq.'),
}
# Ordered: the first matching family describes a code without an explicit entry.
FAMILIES:tuple[tuple[re.Pattern,MessageSpec],...]=tuple((re.compile(p),s) for p,s in (
    (r'^RETIRED_',M('This block uses a setting that is no longer supported.','Lecturer ignores the retired setting.','Remove the setting or replace it with its current equivalent.')),
    (r'(_INTEGRITY_ERROR|_SYMLINK|_CORRUPT|_MISMATCH_INTERNAL)$|^(ARTIFACT|LEASE|RETENTION|RUNTIME|SESSION|PREVIEW|CAPABILITY|CONTRACT|AUTHORING_EXTENSION|RESOURCE|COMPOSITION|GENERATION|TYPST|CACHE|QUALIFIED|INTRINSIC|IMMUTABLE|NATIVE_INPUT|CORE_FONT|PRESENTATION_RUNTIME|RENDERER|BUILD|DESIRED|MUTABLE|TARGET|STATIC_RUNTIME|GENERATED|MACRO_RENDERER|CAPTURED|BROWSER|NATIVE_TEMPLATE|RUNTIME_HTML)_',
        M('Lecturer hit an internal problem.','This is not caused by the content shown. The previous build is unchanged.','Generate again.'+SUPPORT)),
    (r'^REFERENCE_',M('A reference cannot be resolved.','The referenced content or its ancestry cannot be followed safely.','Check the reference and the referenced block.')),
    (r'^(CSL|CITATION|BIBLIOGRAPHY|SLIDE_BIBLIOGRAPHY)_',M('The citation or bibliography configuration cannot be used.','The citation style or bibliography settings are not supported.','Check the citation style and the Sources settings of the Lecture.')),
    (r'^SOURCES?_',M('A source is incomplete or inconsistent.','Lecturer needs complete, unique source entries to format citations.','Complete the source in Logseq, or remove the citation.')),
    (r'^THEME_',M('The theme settings cannot be used.','A theme value or extension setting is not valid.','Check the theme settings, or select another theme.')),
    (r'^(SVG|DRAWIO|DIAGRAM|MEDIA|IMAGE|VIDEO|ASSET|NATIVE_ASSET|REMOTE_ASSET|MATH|DOCUMENT_MEDIA)_',
        M('An image, video, diagram or formula cannot be used.','The file is missing, unsupported or could not be converted for this output.','Check that the file exists in the graph and uses a supported format, or replace it.')),
    (r'^(TABLE|MARKDOWN_TABLE)_',M('A table cannot be converted.','The table structure or one of its table settings is not supported.','Check the rows and columns of the table and its table settings.')),
    (r'^BACKGROUND_',M('A background cannot be applied.','A background setting is not valid or not supported here.','Check the background settings of the Slide or block.')),
    (r'^APP_COMPONENT_',M('An app component cannot be placed.','The component or its app is not available in this Lecture.','Select the app for the Lecture and check the component ID.')),
    (r'^(SELECTION|PUBLICATION)_',M('The selected lecture cannot be used.','The selection no longer matches the connected graph.','Reload the selection and choose the lecture again.')),
    (r'_INVALID$',M('A setting has a value Lecturer cannot use.','The value is outside the supported range or format.','Choose a valid value for the field shown, or reset it to use the default.')),
    (r'_(UNSUPPORTED|UNQUALIFIED)$',M('This content uses a feature that this output does not support.','The selected output or template cannot render it.','Change the content, or exclude it from this output with Visibility.')),
    (r'_REQUIRED$',M('Required information is missing.','An element lacks a value or part that it needs.','Fill in the missing field shown, or remove the incomplete element.')),
    (r'^(NATIVE|AUTHORING|SNAPSHOT|GROUP)_',M('Lecturer could not read the outline as expected.','A Logseq value or the outline structure is not in the expected form.','Check the block shown in Logseq. If a field definition changed, reinstall the schema from the extension.')),
))
TARGETS={'presentation':'Presentation','document':'Document (PDF)'}


def message_spec(code:str)->tuple[MessageSpec,str]:
    """Return the description and its kind: 'explicit', 'family' or 'generic'."""
    if code in MESSAGES:return MESSAGES[code],'explicit'
    for pattern,spec in FAMILIES:
        if pattern.search(code):return spec,'family'
    return M('Lecturer reported '+code+'.','There is no detailed description for this problem yet.','Check the location shown.'+SUPPORT),'generic'


class _Params(dict):
    def __missing__(self,key):return '?'


def _fill(text,params):
    try:return text.format_map(_Params({str(k):str(v) for k,v in (params or {}).items()}))
    except (ValueError,IndexError):return text


def _quoted(title):return ' "'+title+'"' if title else ''


def format_location(location,*,include_publication=False)->str:
    if location is None:return ''
    parts=[]
    if include_publication and location.publication_title:parts.append('Lecture'+_quoted(location.publication_title))
    if location.chapter:parts.append('Chapter '+str(location.chapter[0])+_quoted(location.chapter[1]))
    if location.slide:
        reference,title=location.slide
        label=('Slide '+format_slide_reference(reference) if reference else 'Slide')+_quoted(title)
        parts.append(('after ' if location.relation=='after' else '')+label)
    if location.excerpt:parts.append('"'+location.excerpt+'"')
    if location.field_key:parts.append('field "'+(location.field_title or location.field_key)+'"')
    if not parts and location.publication_title:parts.append('Lecture'+_quoted(location.publication_title))
    return ' › '.join(parts)


def _outcome(severity,target_label):
    output=target_label or 'output'
    if severity=='error':return 'The '+output+' was not generated.'
    if severity=='warning':return 'The '+output+' was generated with a fallback.'
    return ''


def technical(diagnostic)->dict:
    location=diagnostic.location
    data={'code':diagnostic.code,'severity':diagnostic.severity,'target':diagnostic.target,'node':diagnostic.node_uuid,'field':diagnostic.field}
    if location is not None and location.slide and location.slide[0]:data['slide']=format_slide_reference(location.slide[0])
    params=diagnostic.params or {}
    for key in ('attribute','type'):
        if params.get(key):data[key]=str(params[key])
    return {k:v for k,v in data.items() if v}


def describe(diagnostic,*,include_publication=False)->DiagnosticView:
    spec=FIELD_MESSAGES.get((diagnostic.code,diagnostic.field)) or message_spec(diagnostic.code)[0];params=dict(diagnostic.params or {})
    if diagnostic.code=='BROWSER_DESTINATION_REQUIRED':
        number=params.get('pane_number')
        params['pane']=f'Browser Pane {number}' if number else 'This Browser Pane'
        if number and diagnostic.location and not diagnostic.location.excerpt:
            params['pane']+=' (untitled)'
    target_label=TARGETS.get(diagnostic.target or '',diagnostic.target or '')
    return DiagnosticView(diagnostic.severity,target_label,_fill(spec.summary,params),_outcome(diagnostic.severity,target_label),
        format_location(diagnostic.location,include_publication=include_publication),_fill(spec.explanation,params),_fill(spec.action,params),technical(diagnostic))


def view_data(view:DiagnosticView)->dict:
    """Plain data for machine-readable reports."""
    return {'severity':view.severity,'output':view.target_label,'summary':view.summary,'outcome':view.outcome,'location':view.location_text,
            'explanation':view.explanation,'action':view.action,'technical':dict(view.technical)}


def location_text(view:DiagnosticView)->str:
    """'Copy location': readable text including titles and the excerpt."""
    head=view.summary+(' ('+view.target_label+')' if view.target_label else '')
    return head+('\n'+view.location_text if view.location_text else '')


def support_text(diagnostics,version:str)->str:
    """'Copy for support': codes and identities only, never titles, excerpts or values."""
    lines=['Logseq Lecturer '+str(version)]
    for d in diagnostics:
        data=technical(d)
        lines.append(' '.join(str(data[k]) if k in ('severity','code') else k+'='+str(data[k]) for k in ('severity','code','target','slide','node','field','attribute','type') if k in data))
    return '\n'.join(lines)


def summary_line(diagnostics)->str:
    """One sentence per output, e.g. '2 errors prevented the Presentation.'"""
    by={}
    for d in diagnostics:by.setdefault(d.target or '',[]).append(d.severity)
    sentences=[]
    for target,severities in by.items():
        label=TARGETS.get(target,target) or 'the lecture';errors=severities.count('error');warnings=severities.count('warning')
        plural=lambda n,w:str(n)+' '+w+('s' if n!=1 else '')
        if errors:sentences.append(plural(errors,'error')+' prevented the '+label+'.')
        elif warnings:sentences.append('The '+label+' was generated with '+plural(warnings,'warning')+'.')
    return ' '.join(sentences)
