/**
 * HTML Parser Unit Tests
 *
 * @author Sai Santhosh V C
 * @license MIT
 */

package com.webcrawler.extractor.parsers

import org.scalatest.flatspec.AnyFlatSpec
import org.scalatest.matchers.should.Matchers

class HtmlParserSpec extends AnyFlatSpec with Matchers {

  val sampleHtml: String =
    """
      |<!DOCTYPE html>
      |<html>
      |<head>
      |  <title>Test Page</title>
      |  <meta name="description" content="A test page for unit testing">
      |</head>
      |<body>
      |  <a href="/page1">Page 1</a>
      |  <a href="/page2">Page 2</a>
      |  <a href="https://example.com/page3">Page 3</a>
      |  <a href="">Empty Link</a>
      |</body>
      |</html>
      |""".stripMargin

  "extractLinks" should "extract all href values" in {
    val links = HtmlParser.extractLinks(sampleHtml)
    links should contain("/page1")
    links should contain("/page2")
    links should contain("https://example.com/page3")
  }

  it should "filter out empty hrefs" in {
    val links = HtmlParser.extractLinks(sampleHtml)
    links should not contain ""
  }

  it should "return empty Seq for null input" in {
    HtmlParser.extractLinks(null) shouldBe empty
  }

  it should "return empty Seq for empty input" in {
    HtmlParser.extractLinks("") shouldBe empty
  }

  it should "handle malformed HTML gracefully" in {
    val malformed = "<a href='/page1'>Link</a><a href='/page2'"
    val links = HtmlParser.extractLinks(malformed)
    links should contain("/page1")
  }

  "extractTitle" should "extract page title" in {
    HtmlParser.extractTitle(sampleHtml) shouldBe Some("Test Page")
  }

  it should "return None for missing title" in {
    HtmlParser.extractTitle("<html><body></body></html>") shouldBe None
  }

  it should "return None for null input" in {
    HtmlParser.extractTitle(null) shouldBe None
  }

  "extractMetaDescription" should "extract meta description" in {
    HtmlParser.extractMetaDescription(sampleHtml) shouldBe Some("A test page for unit testing")
  }

  it should "return None for missing description" in {
    HtmlParser.extractMetaDescription("<html><body></body></html>") shouldBe None
  }

  "parse" should "return ParsedDocument with all fields" in {
    val doc = HtmlParser.parse(sampleHtml)
    
    doc.links should have size 3
    doc.title shouldBe Some("Test Page")
    doc.description shouldBe Some("A test page for unit testing")
    doc.linkCount shouldBe 3
  }
}
