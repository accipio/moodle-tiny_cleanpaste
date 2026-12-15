@editor @editor_tiny @tiny_cleanpaste @javascript
Feature: Clean paste stands down when disabled
  In order to control which paste behaviour a site gets
  As an administrator
  I need Clean paste to do nothing once it is disabled in the TinyMCE plugin manager

  # The Tiny Premium Powerpaste guard is covered by PHPUnit (tests/plugininfo_test.php):
  # Premium loads its script from the Tiny CDN as soon as an API key is set, so it
  # cannot be driven in Behat without network access.

  Background:
    Given the following "users" exist:
      | username | firstname | lastname | email                |
      | author1  | Author    | One      | author1@example.com  |
    And the following config values are set as admin:
      | bloglevel | 4 |

  Scenario: The plugin is disabled in the TinyMCE plugin manager
    Given I log in as "admin"
    And I navigate to "Plugins > Text editors > TinyMCE editor > General settings" in site administration
    And I toggle the "Disable Clean paste" admin switch "off"
    And I log out
    And I log in as "author1"
    And I visit "/blog/edit.php?action=add"
    When I paste the fixture "word_windows.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should match "mso-"
