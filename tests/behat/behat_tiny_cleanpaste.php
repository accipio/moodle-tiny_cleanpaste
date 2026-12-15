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

use Behat\Mink\Exception\ExpectationException;

// NOTE: no MOODLE_INTERNAL test here, this file may be required by behat before including /config.php.
// The guards keep a symlinked plugin directory from loading a second copy of either file.
if (!trait_exists('editor_tiny_helpers', false)) {
    require_once(__DIR__ . '/../../../../tests/behat/editor_tiny_helpers.php');
}
if (!class_exists('behat_base', false)) {
    require_once(__DIR__ . '/../../../../../../behat/behat_base.php');
}

/**
 * Behat steps for the Tiny Clean Paste plugin.
 *
 * A real clipboard paste cannot be driven from Behat, so the steps push fixture HTML through
 * the same TinyMCE command a paste ends in (mceInsertClipboardContent), which runs the
 * PastePreProcess listener exactly as a paste would.
 *
 * @package    tiny_cleanpaste
 * @category   test
 * @copyright  2026 Accipio Ltd <support@accipio.com>
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class behat_tiny_cleanpaste extends behat_base {
    use editor_tiny_helpers;

    /**
     * Paste a fixture file into the named TinyMCE editor as if it came from the clipboard.
     *
     * @Given /^I paste the fixture "(?P<fixture_string>[^"]*)" into the "(?P<locator_string>[^"]*)" TinyMCE editor$/
     * @param string $fixture File name under tests/fixtures
     * @param string $locator The editor locator (field label or id)
     */
    public function i_paste_the_fixture(string $fixture, string $locator): void {
        $this->paste_fixture($fixture, $locator, false);
    }

    /**
     * Paste a fixture file as content copied from within the editor itself.
     *
     * @Given /^I paste the internal fixture "(?P<fixture_string>[^"]*)" into the "(?P<locator_string>[^"]*)" TinyMCE editor$/
     * @param string $fixture File name under tests/fixtures
     * @param string $locator The editor locator (field label or id)
     */
    public function i_paste_the_fixture_as_internal(string $fixture, string $locator): void {
        $this->paste_fixture($fixture, $locator, true);
    }

    /**
     * Assert that the editor content matches a regular expression.
     *
     * @Then /^the "(?P<locator_string>[^"]*)" TinyMCE editor content should match "(?P<regex_string>(?:[^"]|\\")*)"$/
     * @param string $locator The editor locator
     * @param string $regex A PCRE pattern body, matched case-insensitively
     */
    public function editor_content_should_match(string $locator, string $regex): void {
        $this->assert_editor_content_matches($locator, $regex, true);
    }

    /**
     * Assert that the editor content does not match a regular expression.
     *
     * @Then /^the "(?P<locator_string>[^"]*)" TinyMCE editor content should not match "(?P<regex_string>(?:[^"]|\\")*)"$/
     * @param string $locator The editor locator
     * @param string $regex A PCRE pattern body, matched case-insensitively
     */
    public function editor_content_should_not_match(string $locator, string $regex): void {
        $this->assert_editor_content_matches($locator, $regex, false);
    }

    /**
     * Compare the editor content against a pattern and fail with the content shown.
     *
     * @param string $locator The editor locator
     * @param string $regex A PCRE pattern body, matched case-insensitively
     * @param bool $expected Whether the pattern is expected to match
     */
    protected function assert_editor_content_matches(string $locator, string $regex, bool $expected): void {
        $content = $this->get_editor_content($locator);
        $matched = (bool) preg_match('~' . $regex . '~i', $content);
        if ($matched !== $expected) {
            $verb = $expected ? 'did not match' : 'unexpectedly matched';
            throw new ExpectationException(
                "Editor content {$verb} '{$regex}'. Content was:\n{$content}",
                $this->getSession()
            );
        }
    }

    /**
     * Push a fixture through mceInsertClipboardContent on the named editor.
     *
     * @param string $fixture File name under tests/fixtures
     * @param string $locator The editor locator
     * @param bool $internal Whether to flag the content as copied from within the editor
     */
    protected function paste_fixture(string $fixture, string $locator, bool $internal): void {
        $this->require_tiny_tags();

        $path = __DIR__ . '/../fixtures/' . basename($fixture);
        if (!is_readable($path)) {
            throw new ExpectationException("Fixture '{$fixture}' not found at {$path}", $this->getSession());
        }
        // Mirror TinyMCE's own trim of a real paste: nothing before the body tag reaches
        // PastePreProcess, so head markers in a fixture must not influence the result.
        $html = preg_replace('~^[\s\S]*<body[^>]*>\s*|\s*</body[^>]*>[\s\S]*$~i', '', file_get_contents($path));
        $html = json_encode($html, JSON_THROW_ON_ERROR);
        $internaljs = $internal ? 'true' : 'false';

        $editorid = $this->get_textarea_for_locator($locator)->getAttribute('id');
        $this->evaluate_javascript_for_editor($editorid, <<<EOF
            instance.setContent('');
            instance.execCommand('mceInsertClipboardContent', false, {html: {$html}, internal: {$internaljs}});
            resolve(true);
        EOF);
    }

    /**
     * Get the serialised content of the named editor.
     *
     * @param string $locator The editor locator
     * @return string
     */
    protected function get_editor_content(string $locator): string {
        $this->require_tiny_tags();
        $editorid = $this->get_textarea_for_locator($locator)->getAttribute('id');

        return (string) $this->evaluate_javascript_for_editor($editorid, 'resolve(instance.getContent());');
    }
}
