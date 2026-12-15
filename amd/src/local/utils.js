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
 * String filter helper, ported from the TinyMCE 5.10.9 paste plugin.
 *
 * Original: modules/tinymce/src/plugins/paste/main/ts/core/Utils.ts
 * Copyright (c) Tiny Technologies, Inc. All rights reserved.
 * Licensed under the LGPL or a commercial license.
 * For LGPL see thirdpartylibs/LICENSE-LGPL-2.1.txt in the plugin root.
 * For commercial licenses see https://www.tiny.cloud/
 *
 * @module      tiny_cleanpaste/local/utils
 * @copyright   Tiny Technologies, Inc.
 * @copyright   2026 Accipio Ltd <support@accipio.com>
 * @license     http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * The non-breaking space character.
 *
 * @type {string}
 */
export const nbsp = ' ';

/**
 * Apply a list of regular expression replacements to a string.
 *
 * Each item is either a RegExp (matches are removed) or a two-element array of
 * a RegExp and a replacement string or function.
 *
 * @param {string} content
 * @param {Array<RegExp|Array>} items
 * @returns {string}
 */
export const filter = (content, items) => {
    items.forEach((item) => {
        if (item instanceof RegExp) {
            content = content.replace(item, '');
        } else {
            content = content.replace(item[0], item[1]);
        }
    });

    return content;
};
