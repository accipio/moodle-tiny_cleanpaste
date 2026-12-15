// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Word, Word Online, Google Docs and LibreOffice Writer paste filter, ported from the TinyMCE 5.10.9
 * paste plugin.
 *
 * Original: modules/tinymce/src/plugins/paste/main/ts/core/WordFilter.ts
 * Copyright (c) Tiny Technologies, Inc. All rights reserved.
 * Licensed under the LGPL or a commercial license.
 * For LGPL see thirdpartylibs/LICENSE-LGPL-2.1.txt in the plugin root.
 * For commercial licenses see https://www.tiny.cloud/
 *
 * Changes from the original:
 * - Settings are passed in as parameters instead of read from editor.getParam().
 * - img elements are kept so that core's paste_data_images upload path receives them, except
 *   those with a file:// src, which a browser cannot load and which carry a local user path.
 * - Numeric font weights of 600 and above are treated as bold; other font weights are dropped.
 * - Bold and italic styles wrap in strong and em, not b and i.
 * - s is emitted instead of strike.
 * - Underline, line-through, subscript and superscript styles on a span wrap in u, s, sub and sup.
 *   Google Docs and Word Online write these as styles only. Underline is not added inside a link.
 * - Only a paragraph that carries an mso-list style becomes a list item; text that merely looks
 *   like a list marker is left alone.
 * - ol keeps its start attribute, and data-* and aria-* attributes are removed everywhere.
 * - TinyMCE APIs are taken from the tinymce global passed in by the caller.
 * - LibreOffice Writer content is detected as well, on its nested font tags.
 *
 * @module      tiny_cleanpaste/local/wordfilter
 * @copyright   Tiny Technologies, Inc.
 * @copyright   2026 Accipio Ltd <support@accipio.com>
 * @license     http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {filter, nbsp} from './utils';

/**
 * The elements and attributes allowed through the filter.
 *
 * @type {string}
 */
export const defaultValidElements = (
    '-strong/b,-em/i,-u,-span,-p,-ol[start],-ul,-li,-h1,-h2,-h3,-h4,-h5,-h6,' +
    '-p/div,-a[href|name],sub,sup,s,br,del,table[width],tr,' +
    'td[colspan|rowspan|width],th[colspan|rowspan|width],thead,tfoot,tbody,' +
    'img[src|alt|width|height]'
);

/**
 * Whether the content comes from LibreOffice Writer.
 *
 * Writer's HTML export wraps every run in font tags that carry both a size attribute and an
 * inline font-size, which does not appear in Word, Word Online or Google Docs output.
 * Writer's orphans and widows paragraph styles are not tested: Chrome adds the same
 * properties to anything copied from a web page.
 *
 * @param {string} content
 * @returns {boolean}
 */
const isLibreOfficeContent = (content) => {
    return (/<font\s[^>]*\bsize="\d+"[^>]*\bstyle="font-size:\s*[\d.]+pt"/i).test(content);
};

/**
 * Whether the content comes from MS Word, Word Online, Google Docs or LibreOffice Writer.
 *
 * Only body markup is tested. TinyMCE drops everything before the body tag from a real paste
 * before PastePreProcess fires, so a generator meta tag is never available here.
 *
 * @param {string} content
 * @returns {boolean}
 */
export const isWordContent = (content) => {
    return (
        (/<font face="Times New Roman"|class="?Mso|style="[^"]*\bmso-|style='[^']*\bmso-|w:WordDocument/i).test(content) ||
        (/class="OutlineElement/).test(content) ||
        (/id="?docs-internal-guid-/.test(content)) ||
        isLibreOfficeContent(content)
    );
};

/**
 * Whether the text starts with a numbered list marker such as "1. " or "a. ".
 *
 * @param {string} text
 * @returns {boolean}
 */
const isNumericList = (text) => {
    const patterns = [
        /^[IVXLMCD]+\.[ \u00a0]/, // Roman upper case.
        /^[ivxlmcd]+\.[ \u00a0]/, // Roman lower case.
        /^[a-z]{1,2}[.)][ \u00a0]/, // Alphabetical a-z.
        /^[A-Z]{1,2}[.)][ \u00a0]/, // Alphabetical A-Z.
        /^[0-9]+\.[ \u00a0]/, // Numeric lists.
        /^[\u3007\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d]+\.[ \u00a0]/, // Japanese.
        /^[\u58f1\u5f10\u53c2\u56db\u4f0d\u516d\u4e03\u516b\u4e5d\u62fe]+\.[ \u00a0]/, // Chinese.
    ];

    text = text.replace(/^[\u00a0 ]+/, '');

    return patterns.some((pattern) => pattern.test(text));
};

/**
 * Whether the text starts with a bullet glyph.
 *
 * @param {string} text
 * @returns {boolean}
 */
const isBulletList = (text) => /^[\s\u00a0]*[\u2022\u00b7\u00a7\u25CF]\s*/.test(text);

/**
 * Convert fake bullet and numbered lists into real OL and UL elements.
 *
 * @param {Object} AstNode The tinymce.html.Node constructor
 * @param {Object} node Root node whose children are converted
 */
const convertFakeListsToProperLists = (AstNode, node) => {
    let currentListNode;
    let prevListNode;
    let lastLevel = 1;

    const getText = (textNode) => {
        let txt = '';

        if (textNode.type === 3) {
            return textNode.value;
        }

        if ((textNode = textNode.firstChild)) {
            do {
                txt += getText(textNode);
            } while ((textNode = textNode.next));
        }

        return txt;
    };

    const trimListStart = (listNode, regExp) => {
        if (listNode.type === 3) {
            if (regExp.test(listNode.value)) {
                listNode.value = listNode.value.replace(regExp, '');
                return false;
            }
        }

        if ((listNode = listNode.firstChild)) {
            do {
                if (!trimListStart(listNode, regExp)) {
                    return false;
                }
            } while ((listNode = listNode.next));
        }

        return true;
    };

    const removeIgnoredNodes = (ignoreNode) => {
        if (ignoreNode._listIgnore) {
            ignoreNode.remove();
            return;
        }

        if ((ignoreNode = ignoreNode.firstChild)) {
            do {
                removeIgnoredNodes(ignoreNode);
            } while ((ignoreNode = ignoreNode.next));
        }
    };

    const convertParagraphToLi = (paragraphNode, listName, start) => {
        const level = paragraphNode._listLevel || lastLevel;

        // Handle list nesting.
        if (level !== lastLevel) {
            if (level < lastLevel) {
                // Move to parent list.
                if (currentListNode) {
                    currentListNode = currentListNode.parent.parent;
                }
            } else {
                // Create new list.
                prevListNode = currentListNode;
                currentListNode = null;
            }
        }

        if (!currentListNode || currentListNode.name !== listName) {
            prevListNode = prevListNode || currentListNode;
            currentListNode = new AstNode(listName, 1);

            if (start > 1) {
                currentListNode.attr('start', '' + start);
            }

            paragraphNode.wrap(currentListNode);
        } else {
            currentListNode.append(paragraphNode);
        }

        paragraphNode.name = 'li';

        // Append list to previous list if it exists.
        if (level > lastLevel && prevListNode) {
            prevListNode.lastChild.append(currentListNode);
        }

        lastLevel = level;

        // Remove start of list item "1. " or "&middot; " etc.
        removeIgnoredNodes(paragraphNode);
        trimListStart(paragraphNode, /^\u00a0+/);
        trimListStart(paragraphNode, /^\s*([\u2022\u00b7\u00a7\u25CF]|\w+\.)/);
        trimListStart(paragraphNode, /^\u00a0+/);
    };

    // Build a list of all root level elements before we start altering them in the loop below.
    const elements = [];
    let child = node.firstChild;
    while (typeof child !== 'undefined' && child !== null) {
        elements.push(child);

        child = child.walk();
        if (child !== null) {
            while (typeof child !== 'undefined' && child.parent !== node) {
                child = child.walk();
            }
        }
    }

    for (let i = 0; i < elements.length; i++) {
        node = elements[i];

        if (node.name === 'p' && node.firstChild) {
            // Unlike the original, only a paragraph that Word marked with mso-list is a list item.
            // The text tests below would otherwise turn any paragraph that starts "OK. " or
            // "2024. " into a list item and delete that first word. Desktop Word marks every list
            // paragraph; Word Online, Google Docs and LibreOffice Writer write real lists.
            if (!node._listLevel) {
                currentListNode = null;
                continue;
            }

            // Find first text node in paragraph.
            const nodeText = getText(node);

            // Detect unordered lists look for bullets.
            if (isBulletList(nodeText)) {
                convertParagraphToLi(node, 'ul');
                continue;
            }

            // Detect ordered lists 1., a. or ixv.
            if (isNumericList(nodeText)) {
                // Parse OL start number.
                const matches = /([0-9]+)\./.exec(nodeText);
                let start = 1;
                if (matches) {
                    start = parseInt(matches[1], 10);
                }

                convertParagraphToLi(node, 'ol', start);
                continue;
            }

            // Convert paragraphs marked as lists but doesn't look like anything.
            convertParagraphToLi(node, 'ul', 1);
        } else {
            // If the root level element isn't a p tag which can be processed by convertParagraphToLi,
            // it interrupts the lists, causing a new list to start instead of having elements from the
            // next list inserted above this tag.
            prevListNode = currentListNode;
            currentListNode = null;
        }
    }
};

/**
 * Whether a font-weight value means bold.
 *
 * Word uses the keyword; Google Docs uses the numeric 700.
 *
 * @param {string} value
 * @returns {boolean}
 */
const isBoldWeight = (value) => {
    if (/bold/i.test(value)) {
        return true;
    }
    const numeric = parseInt(value, 10);
    return !isNaN(numeric) && numeric >= 600;
};

/**
 * Whether a node sits inside a link.
 *
 * @param {Object} node
 * @returns {boolean}
 */
const isInsideLink = (node) => {
    for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.name === 'a') {
            return true;
        }
    }

    return false;
};

/**
 * The elements that replace the text-decoration and vertical-align styles of a span.
 *
 * Google Docs and Word Online write underline, strikethrough, subscript and superscript as
 * styles only. Other elements are left alone: vertical-align on a table cell is layout, and an
 * inline element cannot wrap a block. Both sources underline the span inside every link, which
 * the site's link style already covers, so that underline is not kept.
 *
 * @param {Object} node The node being filtered
 * @param {string} decoration The text-decoration or text-decoration-line value
 * @param {string} verticalAlign The vertical-align value
 * @returns {string[]} Element names, innermost first
 */
const getStyleElements = (node, decoration, verticalAlign) => {
    const names = [];

    if (node.name !== 'span') {
        return names;
    }

    if (/\bunderline\b/i.test(decoration) && !isInsideLink(node)) {
        names.push('u');
    }

    if (/\bline-through\b/i.test(decoration)) {
        names.push('s');
    }

    if (/^sub$/i.test(verticalAlign)) {
        names.push('sub');
    } else if (/^super$/i.test(verticalAlign)) {
        names.push('sup');
    }

    return names;
};

/**
 * MS style property names and the W3C names they become.
 *
 * @type {Object<string, string>}
 */
const msStyleNames = {
    'horiz-align': 'text-align',
    'vert-align': 'vertical-align',
    'font-color': 'color',
    'mso-foreground': 'color',
    'mso-background': 'background',
    'mso-highlight': 'background',
};

/**
 * Record the list level from an mso-list style and mark the glyph span for removal.
 *
 * @param {Object} node
 * @param {string} styleValue The whole style attribute
 * @param {string} value The mso-list value
 */
const markListNode = (node, styleValue, value) => {
    // Parse out list indent level for lists.
    const matches = /\w+ \w+([0-9]+)/i.exec(styleValue);
    if (matches) {
        node._listLevel = parseInt(matches[1], 10);
    }

    // Remove these nodes <span style="mso-list:Ignore">o</span>.
    // Since the span gets removed we mark the text node and the span.
    if (/Ignore/i.test(value) && node.firstChild) {
        node._listIgnore = true;
        node.firstChild._listIgnore = true;
    }
};

/**
 * Filter the style attribute of a node, converting MS styles and dropping everything not allowed.
 *
 * @param {Object} tinymce The tinymce global
 * @param {Object} editor The editor instance
 * @param {Object|null} validStyles Map of allowed style property names, or null for none
 * @param {boolean} retainAll Whether every non-mso style is retained
 * @param {Object} node The node being filtered
 * @param {string} styleValue The raw style attribute value
 * @returns {string|null}
 */
const filterStyles = (tinymce, editor, validStyles, retainAll, node, styleValue) => {
    const outputStyles = {};
    const styles = editor.dom.parseStyle(styleValue);
    let decoration = '';
    let verticalAlign = '';

    tinymce.util.Tools.each(styles, (value, name) => {
        // Convert various MS styles to W3C styles.
        switch (name) {
            case 'mso-list':
                markListNode(node, styleValue, value);
                break;

            case 'font-weight':
            case 'font-style':
                if (value !== 'normal') {
                    outputStyles[name] = value;
                }
                return;

            case 'text-decoration':
            case 'text-decoration-line':
                decoration += ' ' + value;
                break;

            case 'vertical-align':
            case 'vert-align':
                verticalAlign = value.trim();
                name = 'vertical-align';
                break;

            case 'mso-element':
                // Remove track changes code.
                if (/^(comment|comment-list)$/i.test(value)) {
                    node.remove();
                    return;
                }

                break;

            default:
                name = msStyleNames[name] || name;
        }

        if (name.indexOf('mso-comment') === 0) {
            node.remove();
            return;
        }

        // Never allow mso- prefixed names.
        if (name.indexOf('mso-') === 0) {
            return;
        }

        // Output only valid styles.
        if (retainAll || (validStyles && validStyles[name])) {
            outputStyles[name] = value;
        }
    });

    // Convert bold style to a "strong" element.
    if (outputStyles['font-weight'] && isBoldWeight(outputStyles['font-weight'])) {
        node.wrap(new tinymce.html.Node('strong', 1));
    }
    delete outputStyles['font-weight'];

    // Convert italic style to an "em" element.
    if (/(italic)/i.test(outputStyles['font-style'])) {
        node.wrap(new tinymce.html.Node('em', 1));
    }
    delete outputStyles['font-style'];

    // Convert underline, line-through, subscript and superscript styles to elements.
    getStyleElements(node, decoration, verticalAlign).forEach((name) => {
        node.wrap(new tinymce.html.Node(name, 1));
    });

    // Serialize the styles and see if there is something left to keep.
    const outputStyle = editor.dom.serializeStyle(outputStyles, node.name);
    if (outputStyle) {
        return outputStyle;
    }

    return null;
};

/**
 * Remove data-* and aria-* attributes from every element under the root.
 *
 * @param {Object} rootNode
 */
const removeDataAttributes = (rootNode) => {
    let node = rootNode;
    while ((node = node.walk())) {
        if (node.type !== 1 || !node.attributes) {
            continue;
        }
        // AstNode.attributes is an array whose "map" property is a name-to-value object,
        // so use filter rather than map on it.
        const names = node.attributes
            .filter((attribute) => attribute.name.startsWith('data-') || attribute.name.startsWith('aria-'))
            .map((attribute) => attribute.name);
        names.forEach((name) => node.attr(name, null));
    }
};

/**
 * Filter Word content into clean semantic HTML.
 *
 * @param {Object} tinymce The tinymce global
 * @param {Object} editor The editor instance
 * @param {string} content The raw clipboard HTML
 * @param {Object} [options] Mirrors the original paste_retain_style_properties, paste_word_valid_elements
 *     and paste_convert_word_fake_lists settings so later releases can expose them without touching the port.
 * @param {string} [options.retainStyleProperties=''] Space or comma separated style names to keep, or 'all'
 * @param {string} [options.validElements] TinyMCE valid_elements string for the strict schema
 * @param {boolean} [options.convertFakeLists=true] Whether to rebuild Word's fake lists
 * @returns {string}
 */
export const filterWordContent = (tinymce, editor, content, options = {}) => {
    const {
        retainStyleProperties = '',
        validElements = defaultValidElements,
        convertFakeLists = true,
    } = options;

    const Tools = tinymce.util.Tools;
    const retainAll = retainStyleProperties === 'all';
    let validStyles = null;
    if (retainStyleProperties && !retainAll) {
        validStyles = Tools.makeMap(retainStyleProperties.split(/[, ]/));
    }

    // Remove basic Word junk.
    content = filter(content, [
        // Remove apple new line markers.
        /<br class="?Apple-interchange-newline"?>/gi,

        // Remove google docs internal guid markers.
        /<b[^>]+id="?docs-internal-[^>]*>/gi,

        // Word comments like conditional comments etc.
        /<!--[\s\S]+?-->/gi,

        // Remove comments, scripts (e.g., msoShowComment), XML tag, VML content,
        // MS Office namespaced tags, and a few other tags. Unlike the original, img is kept.
        /<(!|script[^>]*>.*?<\/script(?=[>\s])|\/?(\?xml(:\w+)?|meta|link|style|\w:\w+)(?=[\s/>]))[^>]*>/gi,

        // Convert <strike> into <s> for line-through.
        [/<(\/?)strike>/gi, '<$1s>'],

        // Replace nsbp entities to char since it's easier to handle.
        [/&nbsp;/gi, nbsp],

        // Convert <span style="mso-spacerun:yes">___</span> to string of alternating
        // breaking/non-breaking spaces of same length.
        [/<span\s+style\s*=\s*"\s*mso-spacerun\s*:\s*yes\s*;?\s*"\s*>([\s\u00a0]*)<\/span>/gi,
            (str, spaces) => {
                return (spaces.length > 0) ?
                    spaces.replace(/./, ' ').slice(Math.floor(spaces.length / 2)).split('').join(nbsp) : '';
            }
        ],
    ]);

    // Setup strict schema.
    const schema = tinymce.html.Schema({
        // eslint-disable-next-line camelcase
        valid_elements: validElements,
        // eslint-disable-next-line camelcase
        valid_children: '-li[p]',
    });

    // Add style/class attribute to all element rules since the user might have removed them from
    // the valid elements option and we need to check them for properties.
    Tools.each(schema.elements, (rule) => {
        if (!rule.attributes.class) {
            rule.attributes.class = {};
            rule.attributesOrder.push('class');
        }

        if (!rule.attributes.style) {
            rule.attributes.style = {};
            rule.attributesOrder.push('style');
        }
    });

    // Parse HTML into DOM structure. Moodle turns TinyMCE's sanitiser off (xss_sanitization is
    // false), so nothing sanitises after this filter. The protection is the strict schema, which
    // drops script elements and event attributes, and the parser's own script URL filter, which
    // runs with sanitize off as well.
    const domParser = tinymce.html.DomParser({sanitize: false}, schema);

    // Filter styles to remove "mso" specific styles and convert some of them.
    domParser.addAttributeFilter('style', (nodes) => {
        let i = nodes.length;
        let node;

        while (i--) {
            node = nodes[i];
            node.attr('style', filterStyles(tinymce, editor, validStyles, retainAll, node, node.attr('style')));

            // Remove pointless spans.
            if (node.name === 'span' && node.parent && !node.attributes.length) {
                node.unwrap();
            }
        }
    });

    // Check the class attribute for comments or del items and remove those.
    domParser.addAttributeFilter('class', (nodes) => {
        let i = nodes.length;
        let node;
        let className;

        while (i--) {
            node = nodes[i];

            className = node.attr('class');
            if (/^(MsoCommentReference|MsoCommentText|msoDel)$/i.test(className)) {
                node.remove();
            }

            node.attr('class', null);
        }
    });

    // Remove all del elements since we don't want the track changes code in the editor.
    domParser.addNodeFilter('del', (nodes) => {
        let i = nodes.length;

        while (i--) {
            nodes[i].remove();
        }
    });

    // Remove images that point at a local file. Word for Windows writes the clipboard image as
    // a file:// path in the author's profile, which no browser loads and which would save the
    // author's user name into the content.
    domParser.addNodeFilter('img', (nodes) => {
        let i = nodes.length;

        while (i--) {
            if (/^\s*file:/i.test(nodes[i].attr('src') || '')) {
                nodes[i].remove();
            }
        }
    });

    // Keep some of the links and anchors.
    domParser.addNodeFilter('a', (nodes) => {
        let i = nodes.length;
        let node;
        let href;
        let name;

        while (i--) {
            node = nodes[i];
            href = node.attr('href');
            name = node.attr('name');

            if (href && href.indexOf('#_msocom_') !== -1) {
                node.remove();
                continue;
            }

            if (href && href.indexOf('file://') === 0) {
                href = href.split('#')[1];
                if (href) {
                    href = '#' + href;
                }
            }

            if (!href && !name) {
                node.unwrap();
            } else {
                // Remove all named anchors that aren't specific to TOC, Footnotes or Endnotes.
                if (name && !/^_?(?:toc|edn|ftn)/i.test(name)) {
                    node.unwrap();
                    continue;
                }

                node.attr({
                    href,
                    name,
                });
            }
        }
    });

    // Parse into DOM structure.
    const rootNode = domParser.parse(content);

    // The schema lets data-* and aria-* attributes through on every element. Word Online and
    // Google Docs use them for their own list bookkeeping, so drop them.
    removeDataAttributes(rootNode);

    // Process DOM.
    if (convertFakeLists) {
        convertFakeListsToProperLists(tinymce.html.Node, rootNode);
    }

    // Serialize DOM back to HTML.
    return tinymce.html.Serializer({validate: true}, schema).serialize(rootNode);
};
