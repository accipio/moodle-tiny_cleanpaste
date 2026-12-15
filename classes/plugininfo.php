<?php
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

namespace tiny_cleanpaste;

use context;
use editor_tiny\editor;
use editor_tiny\plugin;

/**
 * Tiny Clean Paste plugin.
 *
 * @package    tiny_cleanpaste
 * @copyright  2026 Accipio Ltd <support@accipio.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class plugininfo extends plugin {
    /**
     * Whether the plugin is enabled for this editor instance.
     *
     * Stands down when Tiny Premium has Powerpaste enabled, so the two never
     * process the same paste.
     *
     * @param context $context The context that the editor is used within
     * @param array $options The options passed in when requesting the editor
     * @param array $fpoptions The filepicker options passed in when requesting the editor
     * @param editor|null $editor The editor instance in which the plugin is initialised
     * @return bool
     */
    public static function is_enabled(
        context $context,
        array $options,
        array $fpoptions,
        ?editor $editor = null
    ): bool {
        return !self::is_powerpaste_enabled($context, $options, $fpoptions, $editor);
    }

    /**
     * Whether Tiny Premium's Powerpaste plugin will load for this editor instance.
     *
     * Requires the Premium subplugin to be enabled, then defers to Premium's own gate (API key
     * and capability) and to the list of Premium plugins it will load for this user, so this
     * plugin stays on for any user who would not get Powerpaste anyway.
     *
     * No capability is named here. Moodle 4.5 has one Premium capability and a list made from
     * the admin toggles alone; Moodle 5.0 renamed that capability and also filters the list on
     * a capability for each Premium plugin. Premium's own answers are correct on both.
     *
     * @param context $context The context that the editor is used within
     * @param array $options The options passed in when requesting the editor
     * @param array $fpoptions The filepicker options passed in when requesting the editor
     * @param editor|null $editor The editor instance in which the plugin is initialised
     * @return bool
     */
    public static function is_powerpaste_enabled(
        context $context,
        array $options,
        array $fpoptions,
        ?editor $editor = null
    ): bool {
        if (!class_exists(\tiny_premium\plugininfo::class)) {
            return false;
        }
        // A subplugin disabled in Manage TinyMCE plugins is dropped by editor_tiny before it ever
        // asks is_enabled(), so Premium's own gate never sees that case and this check must.
        if (!array_key_exists('premium', \editor_tiny\plugininfo\tiny::get_enabled_plugins())) {
            return false;
        }
        if (!\tiny_premium\plugininfo::is_enabled($context, $options, $fpoptions, $editor)) {
            return false;
        }
        $config = \tiny_premium\plugininfo::get_plugin_configuration_for_context($context, $options, $fpoptions, $editor);
        return in_array('powerpaste', explode(',', $config['premiumplugins'] ?? ''), true);
    }
}
