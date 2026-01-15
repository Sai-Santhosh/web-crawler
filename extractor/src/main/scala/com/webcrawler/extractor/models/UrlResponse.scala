/**
 * URL Response Model
 *
 * Avro-serializable data model for crawled page responses.
 *
 * @author Sai Santhosh V C
 * @license MIT
 */

package com.webcrawler.extractor.models

import com.sksamuel.avro4s.AvroSchema
import org.apache.avro.Schema

/**
 * Represents a response from the fetcher service
 *
 * @param status  HTTP status code
 * @param domain  Domain of the crawled URL
 * @param url     Full URL that was crawled
 * @param queue   Queue name for routing
 * @param html    HTML content of the page
 */
case class UrlResponse(
    status: Int,
    domain: String,
    url: String,
    queue: String,
    html: String
)

object UrlResponse {

  /**
   * Avro schema for serialization/deserialization
   */
  val schema: Schema = AvroSchema[UrlResponse]

  /**
   * Create an empty response (for error cases)
   */
  def empty(domain: String, url: String): UrlResponse =
    UrlResponse(
      status = 0,
      domain = domain,
      url = url,
      queue = "frontier",
      html = ""
    )

  /**
   * Check if response represents a successful fetch
   */
  def isSuccessful(response: UrlResponse): Boolean =
    response.status >= 200 && response.status < 300 && response.html.nonEmpty
}
