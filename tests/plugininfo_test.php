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

use context_system;

/**
 * Tests for the Tiny Clean Paste plugin info.
 *
 * @package    tiny_cleanpaste
 * @category   test
 * @copyright  2026 Accipio Ltd <support@accipio.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \tiny_cleanpaste\plugininfo
 */
final class plugininfo_test extends \advanced_testcase {
    /**
     * The plugin stands down for a user who will get Tiny Premium Powerpaste.
     */
    public function test_is_enabled_false_when_powerpaste_enabled(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        set_config('apikey', 'dummy-key', 'tiny_premium');
        \tiny_premium\manager::set_plugin_config(['enabled' => 1], 'powerpaste');
        $context = context_system::instance();

        $this->assertTrue(plugininfo::is_powerpaste_enabled($context, [], []));
        $this->assertFalse(plugininfo::is_enabled($context, [], []));
    }

    /**
     * The plugin is enabled when Powerpaste is off or unconfigured.
     */
    public function test_is_enabled_true_when_powerpaste_disabled(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $context = context_system::instance();

        $this->assertFalse(plugininfo::is_powerpaste_enabled($context, [], []));
        $this->assertTrue(plugininfo::is_enabled($context, [], []));

        set_config('apikey', 'dummy-key', 'tiny_premium');
        \tiny_premium\manager::set_plugin_config(['enabled' => 0], 'powerpaste');

        $this->assertTrue(plugininfo::is_enabled($context, [], []));
    }

    /**
     * Disabling the Premium subplugin in Manage TinyMCE plugins keeps Clean paste on even when
     * the API key and Powerpaste toggle are still set, because editor_tiny never loads Premium.
     */
    public function test_is_enabled_true_when_premium_subplugin_disabled(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        set_config('apikey', 'dummy-key', 'tiny_premium');
        \tiny_premium\manager::set_plugin_config(['enabled' => 1], 'powerpaste');
        \editor_tiny\plugininfo\tiny::enable_plugin('premium', 0);
        $context = context_system::instance();

        $this->assertFalse(plugininfo::is_powerpaste_enabled($context, [], []));
        $this->assertTrue(plugininfo::is_enabled($context, [], []));
    }

    /**
     * A Powerpaste toggle without a Premium API key does not stand the plugin down,
     * because Premium never loads without a key.
     */
    public function test_is_enabled_true_when_powerpaste_toggled_without_api_key(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        \tiny_premium\manager::set_plugin_config(['enabled' => 1], 'powerpaste');
        $context = context_system::instance();

        $this->assertFalse(plugininfo::is_powerpaste_enabled($context, [], []));
        $this->assertTrue(plugininfo::is_enabled($context, [], []));
    }

    /**
     * A user without the Premium capability keeps Clean paste even when Powerpaste is on,
     * because Premium will not load for them.
     */
    public function test_is_enabled_true_for_user_without_premium_capability(): void {
        $this->resetAfterTest();
        set_config('apikey', 'dummy-key', 'tiny_premium');
        \tiny_premium\manager::set_plugin_config(['enabled' => 1], 'powerpaste');
        // Moodle 5.0 renamed the Premium capability; Moodle 4.5 has the old name only.
        $capability = get_capability_info('tiny/premium:use') ? 'tiny/premium:use' : 'tiny/premium:accesspremium';
        $context = context_system::instance();
        $this->set_user_with_prohibited_capability($capability);

        $this->assertFalse(plugininfo::is_powerpaste_enabled($context, [], []));
        $this->assertTrue(plugininfo::is_enabled($context, [], []));
    }

    /**
     * A user who has Premium but not the Powerpaste capability keeps Clean paste,
     * because Premium will not load Powerpaste for them.
     */
    public function test_is_enabled_true_for_user_without_powerpaste_capability(): void {
        if (!get_capability_info('tiny/premium:usepowerpaste')) {
            $this->markTestSkipped('This Moodle version has no capability for each Tiny Premium plugin.');
        }
        $this->resetAfterTest();
        set_config('apikey', 'dummy-key', 'tiny_premium');
        \tiny_premium\manager::set_plugin_config(['enabled' => 1], 'powerpaste');
        $context = context_system::instance();
        $this->set_user_with_prohibited_capability('tiny/premium:usepowerpaste');

        $this->assertTrue(\tiny_premium\plugininfo::is_enabled($context, [], []));
        $this->assertFalse(plugininfo::is_powerpaste_enabled($context, [], []));
        $this->assertTrue(plugininfo::is_enabled($context, [], []));
    }

    /**
     * Create a user, prohibit one capability for them at system level and log them in.
     *
     * @param string $capability The capability to prohibit
     */
    private function set_user_with_prohibited_capability(string $capability): void {
        $user = $this->getDataGenerator()->create_user();
        $context = context_system::instance();
        $roleid = $this->getDataGenerator()->create_role();
        assign_capability($capability, CAP_PROHIBIT, $roleid, $context->id);
        role_assign($roleid, $user->id, $context->id);
        $this->setUser($user);
    }
}
