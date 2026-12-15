@editor @editor_tiny @tiny_cleanpaste @javascript
Feature: Clean paste from desktop Word
  In order to keep course content consistent with the site styles
  As an author
  I need content pasted from Word to arrive as clean semantic HTML

  Background:
    Given the following "users" exist:
      | username | firstname | lastname | email                |
      | author1  | Author    | One      | author1@example.com  |
    And the following config values are set as admin:
      | bloglevel | 4 |
    And I log in as "author1"
    And I am on site homepage
    And I visit "/blog/edit.php?action=add"

  Scenario: Word structure becomes semantic HTML in clean mode
    When I paste the fixture "word_windows.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should match "<h2>Sample heading</h2>"
    And the "Blog entry body" TinyMCE editor content should match "<ul>\s*<li>Bullet one\s*<ul>\s*<li>Nested bullet</li>"
    And the "Blog entry body" TinyMCE editor content should match "<ol start=\"3\">\s*<li>Third item</li>"
    And the "Blog entry body" TinyMCE editor content should match "<(strong|b)>bold text</(strong|b)>"
    And the "Blog entry body" TinyMCE editor content should match "<(strong|b)>styled bold</(strong|b)>"
    And the "Blog entry body" TinyMCE editor content should match "<(em|i)>italic text</(em|i)>"
    And the "Blog entry body" TinyMCE editor content should not match "mso-"
    And the "Blog entry body" TinyMCE editor content should not match "class=\"(?!img-fluid\")"
    And the "Blog entry body" TinyMCE editor content should not match "<o:p>"
    And the "Blog entry body" TinyMCE editor content should not match "<!--\[if"
    And the "Blog entry body" TinyMCE editor content should not match "style="

  Scenario: A paragraph that only looks like a list item stays a paragraph
    When I paste the fixture "word_windows.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should match "<p>OK\. Not a list item</p>"
    And the "Blog entry body" TinyMCE editor content should match "<p>2024\. Not a list item either</p>"

  Scenario: Word comments and tracked changes are removed
    When I paste the fixture "word_windows.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should not match "COMMENT-BODY"
    And the "Blog entry body" TinyMCE editor content should not match "DELETED-TEXT"
    And the "Blog entry body" TinyMCE editor content should not match "_msocom_"
    And the "Blog entry body" TinyMCE editor content should not match "\[AM1\]"

  Scenario: Links are kept and Word anchors are dropped
    When I paste the fixture "word_windows.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should match "<a href=\"https://example.org/page\">an example page</a>"
    And the "Blog entry body" TinyMCE editor content should not match "href=\"file://"
    And the "Blog entry body" TinyMCE editor content should not match "_GoBack"

  Scenario: Tables keep their structure
    When I paste the fixture "word_windows.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should match "<table>"
    And the "Blog entry body" TinyMCE editor content should match "<td colspan=\"2\""
    And the "Blog entry body" TinyMCE editor content should match "(<tr>[\s\S]*?){3}"
    And the "Blog entry body" TinyMCE editor content should not match "MsoTableGrid"

  Scenario: Images are kept for the upload handler
    When I paste the fixture "word_macos.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should match "<img[^>]*src=\"(data:image/png;base64,|[^\"]*draftfile\.php)"
    And the "Blog entry body" TinyMCE editor content should match "alt=\"Sample image\""
    And the "Blog entry body" TinyMCE editor content should match "<ol start=\"3\">"
    And the "Blog entry body" TinyMCE editor content should not match "DELETED-TEXT"
    And the "Blog entry body" TinyMCE editor content should not match "mso-"

  Scenario: Images that point at a local file are removed
    When I paste the fixture "word_windows.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should not match "file:"
    And the "Blog entry body" TinyMCE editor content should not match "<img"
    And the "Blog entry body" TinyMCE editor content should match "Closing paragraph"

  Scenario: Content copied from inside the editor is not filtered
    When I paste the internal fixture "word_windows.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should match "mso-"

  Scenario: Content copied from a web page is not filtered
    When I paste the fixture "chrome_web.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should match "<blockquote>"
    And the "Blog entry body" TinyMCE editor content should match "<pre>"
    And the "Blog entry body" TinyMCE editor content should match "<p>1\. Not a list item"
    And the "Blog entry body" TinyMCE editor content should not match "<ol"
