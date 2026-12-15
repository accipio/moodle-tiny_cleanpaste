@editor @editor_tiny @tiny_cleanpaste @javascript
Feature: Cleaned paste survives saving
  In order to trust what I see in the editor
  As an author
  I need the cleaned HTML to survive Moodle's server-side cleaning when the form is saved

  Background:
    Given the following "users" exist:
      | username | firstname | lastname | email                |
      | author1  | Author    | One      | author1@example.com  |
    And the following config values are set as admin:
      | bloglevel | 4 |
    And I log in as "author1"
    And I am on site homepage
    And I visit "/blog/edit.php?action=add"

  Scenario: Saved blog entry keeps the semantic markup and none of the Word markup
    When I set the field "Entry title" to "Pasted from Word"
    And I paste the fixture "word_windows.html" into the "Blog entry body" TinyMCE editor
    And I press "Save changes"
    And I should see "Pasted from Word"
    And I click on "Edit" "link" in the ".blog_entry" "css_element"
    Then the "Blog entry body" TinyMCE editor content should match "<ul>\s*<li>Bullet one"
    And the "Blog entry body" TinyMCE editor content should match "<ol start=\"3\">"
    And the "Blog entry body" TinyMCE editor content should match "<(strong|b)>bold text</(strong|b)>"
    And the "Blog entry body" TinyMCE editor content should match "<table"
    And the "Blog entry body" TinyMCE editor content should not match "mso-"
    And the "Blog entry body" TinyMCE editor content should not match "COMMENT-BODY"
