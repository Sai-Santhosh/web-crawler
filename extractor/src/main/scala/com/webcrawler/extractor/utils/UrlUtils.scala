/**
 * URL Utility Functions
 *
 * Production-grade URL parsing, normalization, and validation utilities.
 *
 * @author Sai Santhosh V C
 * @license MIT
 */

package com.webcrawler.extractor.utils

import java.net.{URI, URISyntaxException}
import scala.util.{Failure, Success, Try}

/**
 * URL processing utilities with comprehensive normalization
 */
object UrlUtils {

  // File extensions to exclude from crawling
  private val ExcludedExtensions: Set[String] = Set(
    ".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".svg", ".ico",
    ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
    ".zip", ".rar", ".tar", ".gz", ".7z",
    ".mp3", ".mp4", ".avi", ".mov", ".wmv", ".flv", ".wav",
    ".exe", ".dmg", ".pkg", ".deb", ".rpm",
    ".css", ".js", ".json", ".xml", ".rss", ".atom"
  )

  // Protocols to exclude
  private val ExcludedProtocols: Set[String] = Set(
    "mailto:", "tel:", "javascript:", "data:", "ftp:", "file:"
  )

  /**
   * Convert a relative URL to absolute
   *
   * @param domain Base domain
   * @param url    URL to convert (may be relative or absolute)
   * @return Absolute URL
   */
  def toAbsoluteUrl(domain: String, url: String): String = {
    Try(new URI(url)) match {
      case Success(uri) if uri.isAbsolute => url
      case _ =>
        val cleanUrl = url.stripPrefix("./")
        if (cleanUrl.startsWith("/")) {
          s"$domain$cleanUrl"
        } else {
          s"$domain/$cleanUrl"
        }
    }
  }

  /**
   * Check if URL belongs to the specified domain
   *
   * @param domain Domain to check against
   * @param url    URL to verify
   * @return true if URL is from the same domain
   */
  def isFromDomain(domain: String, url: String): Boolean = {
    if (url == null || url.isEmpty) return false

    val normalizedDomain = domain.toLowerCase.stripPrefix("www.")
    val normalizedUrl = url.toLowerCase

    normalizedUrl.startsWith(normalizedDomain) ||
    normalizedUrl.contains(s"://$normalizedDomain") ||
    normalizedUrl.contains(s"://www.$normalizedDomain") ||
    normalizedUrl.contains(s".$normalizedDomain")
  }

  /**
   * Remove URL fragment (anchor)
   *
   * @param url URL to process
   * @return URL without fragment
   */
  def removeFragment(url: String): String = {
    val fragmentIndex = url.indexOf('#')
    if (fragmentIndex > 0) url.substring(0, fragmentIndex)
    else url
  }

  /**
   * Normalize URL scheme (HTTP/HTTPS)
   *
   * @param url         URL to normalize
   * @param preferHttps Whether to prefer HTTPS
   * @return Normalized URL
   */
  def normalizeScheme(url: String, preferHttps: Boolean = true): String = {
    val (toScheme, fromScheme) =
      if (preferHttps) ("https://", "http://")
      else ("http://", "https://")

    if (url.startsWith("http://") || url.startsWith("https://")) {
      url.replace(fromScheme, toScheme)
    } else {
      s"$toScheme$url"
    }
  }

  /**
   * Remove or add www prefix based on preference
   *
   * @param domain    Base domain
   * @param url       URL to process
   * @param keepWww   Whether to keep www prefix
   * @return Processed URL
   */
  def normalizeWwwPrefix(domain: String, url: String, keepWww: Boolean = false): String = {
    if (keepWww) {
      if (url.contains(s"//$domain") && !url.contains("://www.")) {
        url.replace("://", "://www.")
      } else {
        url
      }
    } else {
      url.replace("://www.", "://")
    }
  }

  /**
   * Remove or normalize trailing slash
   *
   * @param url           URL to process
   * @param keepSlash     Whether to keep trailing slash
   * @return Processed URL
   */
  def normalizeTrailingSlash(url: String, keepSlash: Boolean = false): String = {
    if (keepSlash) {
      if (url.endsWith("/")) url else s"$url/"
    } else {
      url.stripSuffix("/")
    }
  }

  /**
   * Check if URL contains only ASCII characters
   *
   * @param url URL to check
   * @return true if URL is ASCII-only
   */
  def isAscii(url: String): Boolean = {
    url.forall(c => c.toInt <= 127)
  }

  /**
   * Check if URL should be excluded from crawling
   *
   * @param url URL to check
   * @return true if URL should be excluded
   */
  def shouldExclude(url: String): Boolean = {
    val lowerUrl = url.toLowerCase

    // Check for excluded protocols
    if (ExcludedProtocols.exists(p => lowerUrl.startsWith(p))) {
      return true
    }

    // Check for anchor-only links
    if (url.startsWith("#")) {
      return true
    }

    // Check for excluded file extensions
    ExcludedExtensions.exists(ext => lowerUrl.endsWith(ext))
  }

  /**
   * Validate URL format
   *
   * @param url URL to validate
   * @return true if URL is valid
   */
  def isValidUrl(url: String): Boolean = {
    if (url == null || url.isEmpty || url.length > 2048) {
      return false
    }

    Try(new URI(url)) match {
      case Success(uri) =>
        val scheme = Option(uri.getScheme).map(_.toLowerCase)
        scheme.exists(s => s == "http" || s == "https")
      case Failure(_) => false
    }
  }

  /**
   * Fully normalize a URL with all processing steps
   *
   * @param domain      Base domain
   * @param url         URL to normalize
   * @param preferHttps Whether to prefer HTTPS
   * @param removeWww   Whether to remove www prefix
   * @return Normalized URL or None if invalid
   */
  def normalize(
      domain: String,
      url: String,
      preferHttps: Boolean = true,
      removeWww: Boolean = true
  ): Option[String] = {
    if (url == null || url.isEmpty || shouldExclude(url)) {
      return None
    }

    if (!isAscii(url)) {
      return None
    }

    try {
      val absolute = toAbsoluteUrl(domain, url)
      val noFragment = removeFragment(absolute)
      val normalized = normalizeScheme(noFragment, preferHttps)
      val noWww = normalizeWwwPrefix(domain, normalized, !removeWww)
      val clean = normalizeTrailingSlash(noWww)

      if (isFromDomain(domain, clean) && isValidUrl(clean)) {
        Some(clean)
      } else {
        None
      }
    } catch {
      case _: Exception => None
    }
  }
}
