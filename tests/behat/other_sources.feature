@editor @editor_tiny @tiny_cleanpaste @javascript
Feature: Clean paste from Word Online, Google Docs and LibreOffice Writer
  In order to keep authoring from other editors consistent with the site styles
  As an author
  I need content pasted from Word Online, Google Docs and LibreOffice Writer to arrive as clean semantic HTML

  Background:
    Given the following "users" exist:
      | username | firstname | lastname | email                |
      | author1  | Author    | One      | author1@example.com  |
    And the following config values are set as admin:
      | bloglevel | 4 |
    And I log in as "author1"
    And I am on site homepage
    And I visit "/blog/edit.php?action=add"

  Scenario: Word Online wrappers are removed and lists survive
    When I paste the fixture "word_online.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should match "<h2>Online heading"
    And the "Blog entry body" TinyMCE editor content should match "<ul>\s*<li>Online bullet one"
    And the "Blog entry body" TinyMCE editor content should match "<ol start=\"3\">\s*<li>Third item"
    And the "Blog entry body" TinyMCE editor content should match "<(strong|b)>bold text</(strong|b)>"
    And the "Blog entry body" TinyMCE editor content should match "<a href=\"https://example.org/page\">link</a>"
    And the "Blog entry body" TinyMCE editor content should match "<u>underlined text</u>"
    And the "Blog entry body" TinyMCE editor content should match "<s>struck text</s>"
    And the "Blog entry body" TinyMCE editor content should match "H<sub>2</sub>O"
    And the "Blog entry body" TinyMCE editor content should match "x<sup>2</sup>"
    And the "Blog entry body" TinyMCE editor content should not match "<u>link"
    And the "Blog entry body" TinyMCE editor content should not match "OutlineElement"
    And the "Blog entry body" TinyMCE editor content should not match "TextRun"
    And the "Blog entry body" TinyMCE editor content should not match "class=\"(?!img-fluid\")"
    And the "Blog entry body" TinyMCE editor content should not match "data-"
    And the "Blog entry body" TinyMCE editor content should not match "style="

  Scenario: Google Docs wrapper is removed and numeric bold is kept
    When I paste the fixture "google_docs.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should match "<h2>Docs heading</h2>"
    And the "Blog entry body" TinyMCE editor content should match "<(strong|b)>bold text</(strong|b)>"
    And the "Blog entry body" TinyMCE editor content should match "<(em|i)>italic text</(em|i)>"
    And the "Blog entry body" TinyMCE editor content should match "<u>underlined text</u>"
    And the "Blog entry body" TinyMCE editor content should match "<s>struck text</s>"
    And the "Blog entry body" TinyMCE editor content should match "H<sub>2</sub>O"
    And the "Blog entry body" TinyMCE editor content should match "x<sup>2</sup>"
    And the "Blog entry body" TinyMCE editor content should not match "<u>link"
    And the "Blog entry body" TinyMCE editor content should match "<a href=\"https://example.org/page\">link</a>"
    And the "Blog entry body" TinyMCE editor content should match "<ul>\s*<li>Docs bullet one"
    And the "Blog entry body" TinyMCE editor content should match "<ol start=\"3\">\s*<li>Third item"
    And the "Blog entry body" TinyMCE editor content should not match "docs-internal-guid"
    And the "Blog entry body" TinyMCE editor content should not match "font-weight"
    And the "Blog entry body" TinyMCE editor content should not match "aria-level"
    And the "Blog entry body" TinyMCE editor content should not match "style="

  Scenario: LibreOffice Writer font tags and paragraph styles are removed
    When I paste the fixture "libreoffice_writer.html" into the "Blog entry body" TinyMCE editor
    Then the "Blog entry body" TinyMCE editor content should match "<p>Maecenas mauris lectus"
    And the "Blog entry body" TinyMCE editor content should match "<ul>\s*<li><(strong|b)>Maecenas non lorem"
    And the "Blog entry body" TinyMCE editor content should match "<(em|i)>Nulla facilisi"
    And the "Blog entry body" TinyMCE editor content should match "<u>Aenean congue"
    And the "Blog entry body" TinyMCE editor content should match "<a href=\"https://products.office.com/en-us/word\">Mauris id ex erat"
    And the "Blog entry body" TinyMCE editor content should match "<li>Maecenas tincidunt est[^<]*vulputate\.</li>\s*</ul>"
    And the "Blog entry body" TinyMCE editor content should not match "<font"
    And the "Blog entry body" TinyMCE editor content should not match "DdeLink"
    And the "Blog entry body" TinyMCE editor content should not match "align="
    And the "Blog entry body" TinyMCE editor content should not match "lang="
    And the "Blog entry body" TinyMCE editor content should not match "style="
