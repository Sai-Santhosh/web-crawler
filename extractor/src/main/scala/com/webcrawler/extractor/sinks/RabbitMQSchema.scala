/**
 * RabbitMQ Sink Schema
 *
 * Serialization and routing configuration for RabbitMQ output.
 *
 * @author Sai Santhosh V C
 * @license MIT
 */

package com.webcrawler.extractor.sinks

import com.rabbitmq.client.AMQP
import org.apache.flink.api.common.serialization.SerializationSchema
import org.apache.flink.streaming.connectors.rabbitmq.RMQSinkPublishOptions

/**
 * Serialization schema for RabbitMQ messages
 *
 * Converts (domain, url) tuples to byte arrays for publishing.
 */
class UrlSerializationSchema extends SerializationSchema[(String, String)] {

  /**
   * Serialize URL tuple to bytes
   *
   * @param element (domain, url) tuple
   * @return URL as UTF-8 bytes
   */
  override def serialize(element: (String, String)): Array[Byte] = {
    element match {
      case (_, url) => url.getBytes("UTF-8")
    }
  }
}

object UrlSerializationSchema {
  def apply(): UrlSerializationSchema = new UrlSerializationSchema()
}

/**
 * RabbitMQ publish options
 *
 * Configures routing key, exchange, and message properties.
 */
class UrlPublishOptions(queueName: String) extends RMQSinkPublishOptions[(String, String)] {

  /**
   * Compute routing key for message
   *
   * @param message (domain, url) tuple
   * @return Routing key (queue name)
   */
  override def computeRoutingKey(message: (String, String)): String = queueName

  /**
   * Compute message properties
   *
   * @param message (domain, url) tuple
   * @return AMQP properties with persistence
   */
  override def computeProperties(message: (String, String)): AMQP.BasicProperties = {
    new AMQP.BasicProperties.Builder()
      .deliveryMode(2)  // Persistent
      .contentType("text/plain")
      .build()
  }

  /**
   * Compute exchange name
   *
   * @param message (domain, url) tuple
   * @return Exchange name (default exchange)
   */
  override def computeExchange(message: (String, String)): String = ""
}

object UrlPublishOptions {
  def apply(queueName: String): UrlPublishOptions = new UrlPublishOptions(queueName)
}
