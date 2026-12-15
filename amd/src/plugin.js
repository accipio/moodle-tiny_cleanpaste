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
 * Tiny Clean Paste plugin.
 *
 * Listens to PastePreProcess and runs the Word filter on content that came from
 * Word, Word Online, Google Docs or LibreOffice Writer. Every inline style and class
 * is removed. Core's own paste pipeline then re-parses the result against the editor
 * schema, uploads any Base64 images and merges formats; Moodle cleans again on save.
 *
 * @module      tiny_cleanpaste/plugin
 * @copyright   2026 Accipio Ltd <support@accipio.com>
 * @license     http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Log from 'core/log';
import {getTinyMCE} from 'editor_tiny/loader';
import {getPluginMetadata} from 'editor_tiny/utils';

import common from './common';
import {isWordContent, filterWordContent} from './local/wordfilter';

const {component, pluginName} = common;

/**
 * Attach the paste listener to an editor instance.
 *
 * @param {Object} tinyMCE The tinymce global
 * @param {TinyMCE} editor
 */
const setup = (tinyMCE, editor) => {
    editor.on('PastePreProcess', (e) => {
        if (e.internal || !isWordContent(e.content)) {
            return;
        }

        // TinyMCE has already cancelled the browser's own paste and does not catch a listener
        // error, so a failure here would paste nothing. Leave the content as it came instead:
        // core then pastes it as it does without this plugin.
        try {
            e.content = filterWordContent(tinyMCE, editor, e.content);
        } catch (error) {
            Log.error(`${component}: the content was pasted without clean-up. ${error}`);
        }
    });
};

// eslint-disable-next-line no-async-promise-executor
export default new Promise(async(resolve) => {
    const [
        tinyMCE,
        pluginMetadata,
    ] = await Promise.all([
        getTinyMCE(),
        getPluginMetadata(component, pluginName),
    ]);

    tinyMCE.PluginManager.add(pluginName, (editor) => {
        setup(tinyMCE, editor);

        return pluginMetadata;
    });

    // No editor options and nothing to configure, so no configuration module.
    resolve([pluginName, {}]);
});
