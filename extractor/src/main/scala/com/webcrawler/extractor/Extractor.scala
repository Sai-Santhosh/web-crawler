/**
 * Web Crawler Extractor - Main Entry Point
 *
 * Apache Flink streaming job for HTML parsing and link extraction.
 * Consumes from Kafka, extracts links, deduplicates, and publishes to RabbitMQ.
 *
 * @author Sai Santhosh V C
 * @license MIT
 */

package com.webcrawler.extractor

import java.util.Properties

import com.sksamuel.avro4s.AvroSchema
import com.webcrawler.extractor.config.AppConfig
import com.webcrawler.extractor.models.UrlResponse
import com.webcrawler.extractor.operators.UrlSeenFilter
import com.webcrawler.extractor.parsers.HtmlParser
import com.webcrawler.extractor.sinks.{UrlPublishOptions, UrlSerializationSchema}
import com.webcrawler.extractor.utils.UrlUtils
import org.apache.avro.Schema
import org.apache.avro.generic.GenericRecord
import org.apache.flink.formats.avro.AvroDeserializationSchema
import org.apache.flink.formats.avro.typeutils.GenericRecordAvroTypeInfo
import org.apache.flink.streaming.api.scala._
import org.apache.flink.streaming.connectors.kafka.FlinkKafkaConsumer
import org.apache.flink.streaming.connectors.rabbitmq.RMQSink
import org.apache.flink.streaming.connectors.rabbitmq.common.RMQConnectionConfig
import org.slf4j.LoggerFactory

/**
 * Main Flink job for URL extraction from HTML documents
 */
object Extractor extends App {

  private val logger = LoggerFactory.getLogger(getClass)

  /**
   * Application entry point
   */
  override def main(args: Array[String]): Unit = {
    logger.info("Starting Web Crawler Extractor...")

    // Validate arguments
    if (args.length < 1) {
      logger.error("Usage: Extractor <kafka-topic>")
      System.exit(1)
    }

    val kafkaTopic = args(0)
    logger.info(s"Kafka topic: $kafkaTopic")

    // Load configuration
    val config = AppConfig.load()
    logger.info(s"Configuration loaded: ${config.name}")

    // Execute the streaming job
    runJob(config, kafkaTopic)
  }

  /**
   * Configure and execute the Flink streaming job
   */
  private def runJob(config: AppConfig, kafkaTopic: String): Unit = {
    // Initialize Flink environment
    val env = StreamExecutionEnvironment.getExecutionEnvironment
    env.setParallelism(config.flink.parallelism)
    env.getConfig.enableForceAvro()

    logger.info(s"Flink parallelism: ${config.flink.parallelism}")

    // Configure Kafka consumer
    val kafkaProperties = createKafkaProperties(config)
    val schema: Schema = AvroSchema[UrlResponse]

    val kafkaConsumer = new FlinkKafkaConsumer[GenericRecord](
      kafkaTopic,
      AvroDeserializationSchema.forGeneric(schema),
      kafkaProperties
    )

    // Create source stream
    val sourceStream = env.getJavaEnv
      .addSource(
        kafkaConsumer,
        new GenericRecordAvroTypeInfo(schema)
      )

    val dataStream = new DataStream[GenericRecord](sourceStream)

    // Configure RabbitMQ connection
    val rmqConnectionConfig = createRmqConfig(config)

    // Process stream
    dataStream
      // Extract links from HTML
      .flatMap { record =>
        extractUrls(record, config)
      }
      // Key by domain for stateful deduplication
      .keyBy(_._1)
      // Filter duplicates
      .flatMap(UrlSeenFilter())
      // Publish to RabbitMQ
      .addSink(
        new RMQSink[(String, String)](
          rmqConnectionConfig,
          UrlSerializationSchema(),
          UrlPublishOptions(config.rabbitmq.queueName)
        )
      )
      .name("RabbitMQ Sink")

    // Execute job
    logger.info("Starting Flink job execution...")
    env.execute("Web Crawler URL Extractor")
  }

  /**
   * Create Kafka consumer properties
   */
  private def createKafkaProperties(config: AppConfig): Properties = {
    val props = new Properties()
    props.setProperty("bootstrap.servers", config.kafka.bootstrapServers)
    props.setProperty("group.id", config.kafka.groupId)
    props.setProperty("auto.offset.reset", config.kafka.autoOffsetReset)
    props
  }

  /**
   * Create RabbitMQ connection configuration
   */
  private def createRmqConfig(config: AppConfig): RMQConnectionConfig = {
    new RMQConnectionConfig.Builder()
      .setHost(config.rabbitmq.host)
      .setPort(config.rabbitmq.port)
      .setUserName(config.rabbitmq.username)
      .setPassword(config.rabbitmq.password)
      .setVirtualHost(config.rabbitmq.virtualHost)
      .build()
  }

  /**
   * Extract and normalize URLs from a Kafka record
   */
  private def extractUrls(
      record: GenericRecord,
      config: AppConfig
  ): Seq[(String, String)] = {
    val domain = record.get("domain").toString
    val url = record.get("url").toString
    val html = record.get("html").toString

    // Handle clear command
    if (url == "CLEAR") {
      logger.info(s"Received CLEAR command for domain: $domain")
      return Seq((domain, url))
    }

    // Parse HTML and extract links
    val parsedDoc = HtmlParser.parse(html)
    logger.debug(s"Extracted ${parsedDoc.linkCount} links from $url")

    // Normalize and filter URLs
    val validUrls = parsedDoc.links
      .flatMap { link =>
        UrlUtils.normalize(
          domain,
          link,
          preferHttps = config.urlProcessing.preferHttps,
          removeWww = config.urlProcessing.removeWww
        )
      }
      .distinct

    // Include original URL for completeness
    val allUrls = (validUrls :+ url).distinct

    logger.debug(s"Valid URLs after normalization: ${allUrls.size}")

    // Create domain-url tuples
    allUrls.map(u => (domain, u))
  }
}
