/**
 * URL Seen Filter Operator
 *
 * Flink stateful operator for URL deduplication using MapState.
 *
 * @author Sai Santhosh V C
 * @license MIT
 */

package com.webcrawler.extractor.operators

import java.security.MessageDigest
import org.apache.flink.api.common.functions.RichFlatMapFunction
import org.apache.flink.api.common.state.{MapState, MapStateDescriptor}
import org.apache.flink.configuration.Configuration
import org.apache.flink.util.Collector
import org.slf4j.LoggerFactory

/**
 * Stateful URL deduplication filter
 *
 * Uses Flink's MapState to track seen URLs per domain.
 * Supports clearing state for re-crawling.
 */
class UrlSeenFilter extends RichFlatMapFunction[(String, String), (String, String)] {

  private val logger = LoggerFactory.getLogger(classOf[UrlSeenFilter])

  // State for tracking seen URLs (domain -> Set[urlHash])
  @transient
  private var seenUrls: MapState[String, Boolean] = _

  // Special command to clear state
  private val ClearCommand = "CLEAR"

  /**
   * Initialize state on operator open
   */
  override def open(parameters: Configuration): Unit = {
    val descriptor = new MapStateDescriptor[String, Boolean](
      "url-seen-state",
      classOf[String],
      classOf[Boolean]
    )
    seenUrls = getRuntimeContext.getMapState(descriptor)
    logger.info("URL seen filter initialized")
  }

  /**
   * Process each URL tuple
   *
   * @param item (domain, url) tuple
   * @param out  Collector for output
   */
  override def flatMap(
      item: (String, String),
      out: Collector[(String, String)]
  ): Unit = {
    val (domain, url) = item

    // Handle clear command
    if (url == ClearCommand) {
      seenUrls.clear()
      logger.info(s"Cleared URL state for domain: $domain")
      return
    }

    // Check if URL already seen
    val urlHash = hashUrl(url)

    if (!seenUrls.contains(urlHash)) {
      // New URL - mark as seen and emit
      seenUrls.put(urlHash, true)
      out.collect(item)
      logger.debug(s"New URL discovered: $url")
    } else {
      logger.trace(s"Duplicate URL filtered: $url")
    }
  }

  /**
   * Normalize URL for consistent hashing
   *
   * Removes common variations to detect duplicates:
   * - Protocol (http/https)
   * - www prefix
   * - Trailing slash
   */
  private def normalizeForHash(url: String): String = {
    var normalized = url.toLowerCase

    // Remove protocol
    Seq("https://www.", "https://", "http://www.", "http://")
      .foreach { prefix =>
        if (normalized.startsWith(prefix)) {
          normalized = normalized.drop(prefix.length)
        }
      }

    // Remove trailing slash
    normalized.stripSuffix("/")
  }

  /**
   * Generate MD5 hash of normalized URL
   */
  private def hashUrl(url: String): String = {
    val normalized = normalizeForHash(url)
    val bytes = MessageDigest.getInstance("MD5").digest(normalized.getBytes("UTF-8"))
    bytes.map("%02x".format(_)).mkString
  }
}

object UrlSeenFilter {

  /**
   * Factory method for creating filter instance
   */
  def apply(): UrlSeenFilter = new UrlSeenFilter()
}
