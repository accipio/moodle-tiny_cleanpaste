# tiny_cleanpaste

Paste clean-up for Moodle's TinyMCE editor.

Content pasted from Microsoft Word, Word Online, Google Docs and LibreOffice Writer arrives as clean semantic HTML that follows the site styles: real headings, nested lists with their numbering, bold and italic, links, tables and images, with no Word-specific styles, classes, comments or tracked changes.

## Install

1. Copy or clone this directory to `lib/editor/tiny/plugins/cleanpaste`.
2. Visit Site administration > Notifications to install.
3. The plugin is enabled on install and has no settings of its own. Site administration > Plugins > Text editors > TinyMCE editor > General settings turns it off.

## What is kept and removed

| Keeps | Removes |
| --- | --- |
| Headings, paragraphs, lists with `start`, bold, italic, underline, strikethrough, sub and superscript, links, tables with `colspan` and `rowspan`, images | Every inline style and class, fonts, colours, Word and Office markup, comments, tracked changes |

The plugin stands down automatically when Tiny Premium has an API key and Powerpaste enabled.

## How it works

- Registers a TinyMCE plugin through `editor_tiny`.
- Listens to the editor `PastePreProcess` event. Content copied from within the editor is left alone. Content from Word, Word Online, Google Docs or LibreOffice Writer is detected and filtered; everything else passes through to core.
- The filter is an ES6 port of the TinyMCE 5.10.9 open-source WordFilter (LGPL 2.1, credited in `thirdpartylibs.xml`), with a few changes listed at the top of `amd/src/local/wordfilter.js`.
- Core's own paste pipeline then re-parses the result against the editor schema, uploads Base64 images through `tiny_media` into the draft area and merges redundant formats. Moodle's server-side cleaning runs on save as for any content.
- Nothing is processed on the server and no data leaves the browser other than the normal draft-area upload.

## Licence

GNU GPL v3 or later. The WordFilter port carries its original LGPL 2.1 notice; the licence text is in `thirdpartylibs/`.
