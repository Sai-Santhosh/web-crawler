/**
 * HTML Parser
 *
 * Production-grade HTML parsing for link extraction using JSoup.
 *
 * @author Sai Santhosh V C
 * @license MIT
 */

package com.webcrawler.extractor.parsers

import org.jsoup.Jsoup
import org.jsoup.nodes.Document
import org.slf4j.LoggerFactory

import scala.collection.JavaConverters._
import scala.util.{Failure, Success, Try}

/**
 * HTML document parser for extracting links
 */
object HtmlParser {

  private val logger = LoggerFactory.getLogger(getClass)

  // CSS selector for anchor elements
  private val LinkSelector = "a[href]"

  /**
   * Parse HTML content and extract all href values
   *
   * @param html HTML content as string
   * @return Sequence of extracted URLs
   */
  def extractLinks(html: String): Seq[String] = {
    if (html == null || html.isEmpty) {
      return Seq.empty
    }

    Try(Jsoup.parse(html)) match {
      case Success(document) =>
        extractLinksFromDocument(document)
      case Failure(exception) =>
        logger.warn(s"Failed to parse HTML: ${exception.getMessage}")
        Seq.empty
    }
  }

  /**
   * Extract links from parsed JSoup document
   *
   * @param document Parsed JSoup document
   * @return Sequence of extracted URLs
   */
  private def extractLinksFromDocument(document: Document): Seq[String] = {
    Try {
      document
        .select(LinkSelector)
        .asScala
        .map(_.attr("href"))
        .filter(_.nonEmpty)
        .toSeq
    } match {
      case Success(links) =>
        logger.debug(s"Extracted ${links.size} links from document")
        links
      case Failure(exception) =>
        logger.warn(s"Failed to extract links: ${exception.getMessage}")
        Seq.empty
    }
  }

  /**
   * Extract page title from HTML
   *
   * @param html HTML content
   * @return Optional page title
   */
  def extractTitle(html: String): Option[String] = {
    if (html == null || html.isEmpty) {
      return None
    }

    Try(Jsoup.parse(html).title()) match {
      case Success(title) if title.nonEmpty => Some(title)
      case _ => None
    }
  }

  /**
   * Extract meta description from HTML
   *
   * @param html HTML content
   * @return Optional meta description
   */
  def extractMetaDescription(html: String): Option[String] = {
    if (html == null || html.isEmpty) {
      return None
    }

    Try {
      val document = Jsoup.parse(html)
      val metaDesc = document.select("meta[name=description]").first()
      Option(metaDesc).map(_.attr("content")).filter(_.nonEmpty)
    } match {
      case Success(description) => description
      case Failure(_) => None
    }
  }

  /**
   * Parse HTML and return document with extracted data
   *
   * @param html HTML content
   * @return ParsedDocument with all extracted information
   */
  def parse(html: String): ParsedDocument = {
    val links = extractLinks(html)
    val title = extractTitle(html)
    val description = extractMetaDescription(html)

    ParsedDocument(
      links = links,
      title = title,
      description = description,
      linkCount = links.size
    )
  }
}

/**
 * Parsed HTML document with extracted data
 */
case class ParsedDocument(
    links: Seq[String],
    title: Option[String],
    description: Option[String],
    linkCount: Int
)
