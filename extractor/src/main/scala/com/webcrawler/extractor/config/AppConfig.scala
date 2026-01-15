/**
 * Application Configuration
 *
 * Type-safe configuration loading with environment variable support.
 *
 * @author Sai Santhosh V C
 * @license MIT
 */

package com.webcrawler.extractor.config

/**
 * Kafka configuration settings
 */
case class KafkaConfig(
    bootstrapServers: String,
    groupId: String,
    topic: String,
    autoOffsetReset: String
)

/**
 * RabbitMQ configuration settings
 */
case class RabbitMQConfig(
    host: String,
    port: Int,
    username: String,
    password: String,
    virtualHost: String,
    queueName: String
)

/**
 * URL processing configuration
 */
case class UrlProcessingConfig(
    preferHttps: Boolean,
    removeWww: Boolean,
    maxUrlLength: Int
)

/**
 * Flink runtime configuration
 */
case class FlinkConfig(
    parallelism: Int,
    checkpointInterval: Long
)

/**
 * Complete application configuration
 */
case class AppConfig(
    name: String,
    kafka: KafkaConfig,
    rabbitmq: RabbitMQConfig,
    urlProcessing: UrlProcessingConfig,
    flink: FlinkConfig
)

/**
 * Configuration loader with environment variable support
 */
object AppConfig {

  /**
   * Load configuration from environment variables with defaults
   */
  def load(): AppConfig = {
    val kafkaConfig = KafkaConfig(
      bootstrapServers = sys.env.getOrElse("KAFKA_BOOTSTRAP_SERVERS", "kafka:29092"),
      groupId = sys.env.getOrElse("KAFKA_GROUP_ID", "extractors"),
      topic = sys.env.getOrElse("KAFKA_TOPIC", "htmls"),
      autoOffsetReset = sys.env.getOrElse("KAFKA_AUTO_OFFSET_RESET", "earliest")
    )

    val rabbitmqConfig = RabbitMQConfig(
      host = sys.env.getOrElse("RABBITMQ_HOST", "rmq"),
      port = sys.env.getOrElse("RABBITMQ_PORT", "5672").toInt,
      username = sys.env.getOrElse("RABBITMQ_USER", "rmq"),
      password = sys.env.getOrElse("RABBITMQ_PASSWORD", "rmq123"),
      virtualHost = sys.env.getOrElse("RABBITMQ_VHOST", "/"),
      queueName = sys.env.getOrElse("RABBITMQ_QUEUE_NAME", "frontier")
    )

    val urlProcessingConfig = UrlProcessingConfig(
      preferHttps = sys.env.getOrElse("URL_PREFER_HTTPS", "true").toBoolean,
      removeWww = sys.env.getOrElse("URL_REMOVE_WWW", "true").toBoolean,
      maxUrlLength = sys.env.getOrElse("URL_MAX_LENGTH", "2048").toInt
    )

    val flinkConfig = FlinkConfig(
      parallelism = sys.env.getOrElse("FLINK_PARALLELISM", "1").toInt,
      checkpointInterval = sys.env.getOrElse("FLINK_CHECKPOINT_INTERVAL", "60000").toLong
    )

    AppConfig(
      name = sys.env.getOrElse("APP_NAME", "webcrawler-extractor"),
      kafka = kafkaConfig,
      rabbitmq = rabbitmqConfig,
      urlProcessing = urlProcessingConfig,
      flink = flinkConfig
    )
  }
}
