/**
 * URL Utilities Unit Tests
 *
 * @author Sai Santhosh V C
 * @license MIT
 */

package com.webcrawler.extractor.utils

import org.scalatest.flatspec.AnyFlatSpec
import org.scalatest.matchers.should.Matchers

class UrlUtilsSpec extends AnyFlatSpec with Matchers {

  "toAbsoluteUrl" should "return absolute URL unchanged" in {
    val url = "https://example.com/page"
    UrlUtils.toAbsoluteUrl("example.com", url) shouldBe url
  }

  it should "convert relative URL starting with /" in {
    UrlUtils.toAbsoluteUrl("example.com", "/page") shouldBe "example.com/page"
  }

  it should "convert relative URL not starting with /" in {
    UrlUtils.toAbsoluteUrl("example.com", "page") shouldBe "example.com/page"
  }

  "isFromDomain" should "return true for same domain" in {
    UrlUtils.isFromDomain("example.com", "https://example.com/page") shouldBe true
  }

  it should "return true for www subdomain" in {
    UrlUtils.isFromDomain("example.com", "https://www.example.com/page") shouldBe true
  }

  it should "return false for different domain" in {
    UrlUtils.isFromDomain("example.com", "https://other.com/page") shouldBe false
  }

  it should "return false for null URL" in {
    UrlUtils.isFromDomain("example.com", null) shouldBe false
  }

  "removeFragment" should "remove URL fragment" in {
    UrlUtils.removeFragment("https://example.com/page#section") shouldBe "https://example.com/page"
  }

  it should "handle URL without fragment" in {
    UrlUtils.removeFragment("https://example.com/page") shouldBe "https://example.com/page"
  }

  "normalizeScheme" should "convert http to https" in {
    UrlUtils.normalizeScheme("http://example.com", preferHttps = true) shouldBe "https://example.com"
  }

  it should "convert https to http when preferHttps is false" in {
    UrlUtils.normalizeScheme("https://example.com", preferHttps = false) shouldBe "http://example.com"
  }

  it should "add https to URL without scheme" in {
    UrlUtils.normalizeScheme("example.com", preferHttps = true) shouldBe "https://example.com"
  }

  "isAscii" should "return true for ASCII-only URL" in {
    UrlUtils.isAscii("https://example.com/page") shouldBe true
  }

  it should "return false for URL with non-ASCII characters" in {
    UrlUtils.isAscii("https://example.com/страница") shouldBe false
  }

  "shouldExclude" should "exclude mailto links" in {
    UrlUtils.shouldExclude("mailto:test@example.com") shouldBe true
  }

  it should "exclude javascript links" in {
    UrlUtils.shouldExclude("javascript:void(0)") shouldBe true
  }

  it should "exclude image files" in {
    UrlUtils.shouldExclude("https://example.com/image.jpg") shouldBe true
    UrlUtils.shouldExclude("https://example.com/image.PNG") shouldBe true
  }

  it should "exclude anchor-only links" in {
    UrlUtils.shouldExclude("#section") shouldBe true
  }

  it should "not exclude regular URLs" in {
    UrlUtils.shouldExclude("https://example.com/page") shouldBe false
  }

  "normalize" should "return normalized URL" in {
    val result = UrlUtils.normalize("example.com", "http://www.example.com/page#section")
    result shouldBe Some("https://example.com/page")
  }

  it should "return None for excluded URLs" in {
    UrlUtils.normalize("example.com", "mailto:test@example.com") shouldBe None
  }

  it should "return None for external domains" in {
    UrlUtils.normalize("example.com", "https://other.com/page") shouldBe None
  }

  it should "return None for non-ASCII URLs" in {
    UrlUtils.normalize("example.com", "/страница") shouldBe None
  }
}
