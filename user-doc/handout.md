# Lay out a PDF handout

Open the Lecture's **Document** tab in Logseq. After each change, choose **Slides + PDF** or **PDF only** in the desktop app and choose **Generate**. Use **Publish › Open PDF** to check the result.

## Know the look of the PDF

Suite Default uses Source Sans 3 at 11 pt with 25 mm margins. Paragraphs and notes are justified. Lists, tables and headings align to the left. Nested text becomes paragraphs unless you enable bullets. A different font or margin can change the number of pages.

To change the appearance, [choose a PDF theme](themes.md#choose-a-theme-in-the-lecturer-app). If you maintain a custom Theme, see [the text size and margin settings](themes.md#set-theme-tokens).

## Number headings in a PDF

In the Logseq lecture ribbon, open **Document → Headings** and set
**Numbering**. Choose **Chapters only** for `1`, `2`, or **Chapters + sections**
for `1`, `1.1`, `2`, `2.1`. Choose **None** to turn numbering off. An unset
lecture value follows the Design profile when set, and otherwise defaults
to no numbering.

Under **Contents → Document table of contents**, set **Depth** to `1` for a chapter-only
table of contents or `2` to also list sections under chapters. The PDF contents
uses the same numbers as the headings. The separate **Chapter numbering**
control under **Contents** applies to presentations.

## Set text columns and wide elements in a PDF

1. Under **Document › Page and columns**, choose **Columns** and set it to **2**. The lesson title stays above both columns. The text flows down the left column, then the right.
2. Find an item that needs more room, such as a wide table. Open its **More** tab and find **Page flow**.
3. Turn on **Span columns**. For a figure with a document caption, **Across document columns** in the caption settings has the same effect.

The columns end above the wide item and resume below it on the same page. These are page columns. [Slide and Group layouts](edit.md#arrange-two-items-side-by-side) arrange their own children separately.

| To change the flow | Use |
| --- | --- |
| Print a Slide or Group and its contents across the page | **Columns** set to **1** on that item |
| Use two columns inside a single-column document | **Columns** set to **2** on that item |
| Start the next column with this item | **Column break before** |
| Start a new page with this item | **Page break before** |

### Check the page breaks

When the text above a wide item fits in the remaining space, Lecturer tries to balance the two columns. Longer text fills each column in turn and may continue onto another page. The right column can end early. A manual column break fixes where that column ends.

With several wide items in sequence, the app estimates the available space and adjusts it up to twice. If a page ends too early, try **Page break before** on the first block of the preceding text. Check the new page in the PDF.

A table cell always limits its contents to the cell width. If a child needs a column change, span or break inside a framed block, list or multi-track layout, the PDF may print the children one below the other. The app names the item in a notice.

See also [the PDF table of contents](presentation-contents.md#set-up-the-document-table-of-contents) and [pictures in the handout](media.md#in-the-pdf).
