/**
 * Web Crawler Extractor - SBT Build Configuration
 *
 * Production-grade Flink streaming job for HTML parsing and link extraction.
 *
 * Author: Sai Santhosh V C
 * License: MIT
 */

name := "extractor"
version := "1.0.0"
organization := "com.webcrawler"

scalaVersion := "2.12.18"

// Scala compiler options for production code
scalacOptions ++= Seq(
  "-encoding", "UTF-8",
  "-deprecation",
  "-feature",
  "-unchecked",
  "-Xlint:_",
  "-Ywarn-dead-code",
  "-Ywarn-numeric-widen",
  "-Ywarn-value-discard",
  "-Xfatal-warnings"
)

// Flink version
val flinkVersion = "1.17.1"
val slf4jVersion = "2.0.9"
val log4jVersion = "2.21.1"

// Dependency resolution settings
resolvers ++= Seq(
  "Apache Development Snapshot Repository" at "https://repository.apache.org/content/repositories/snapshots/",
  Resolver.mavenCentral
)

// Core dependencies
libraryDependencies ++= Seq(
  // Flink Core (provided in cluster)
  "org.apache.flink" %% "flink-scala" % flinkVersion % Provided,
  "org.apache.flink" %% "flink-streaming-scala" % flinkVersion % Provided,
  "org.apache.flink" %% "flink-clients" % flinkVersion % Provided,

  // Flink Connectors (bundled in JAR)
  "org.apache.flink" %% "flink-connector-kafka" % flinkVersion,
  "org.apache.flink" % "flink-connector-rabbitmq" % "3.0.1-1.17",
  "org.apache.flink" % "flink-avro" % flinkVersion,

  // Avro serialization
  "com.sksamuel.avro4s" %% "avro4s-core" % "4.1.1",

  // HTML parsing
  "org.jsoup" % "jsoup" % "1.16.2",

  // Logging
  "org.slf4j" % "slf4j-api" % slf4jVersion,
  "org.apache.logging.log4j" % "log4j-slf4j2-impl" % log4jVersion % Runtime,
  "org.apache.logging.log4j" % "log4j-api" % log4jVersion % Runtime,
  "org.apache.logging.log4j" % "log4j-core" % log4jVersion % Runtime,

  // Testing
  "org.scalatest" %% "scalatest" % "3.2.17" % Test,
  "org.scalatestplus" %% "mockito-4-11" % "3.2.17.0" % Test,
  "org.apache.flink" %% "flink-test-utils" % flinkVersion % Test
)

// Assembly settings for fat JAR
assembly / assemblyMergeStrategy := {
  case PathList("META-INF", "services", _*) => MergeStrategy.concat
  case PathList("META-INF", _*) => MergeStrategy.discard
  case "reference.conf" => MergeStrategy.concat
  case "application.conf" => MergeStrategy.concat
  case x if x.endsWith(".proto") => MergeStrategy.first
  case x if x.contains("hadoop") => MergeStrategy.first
  case _ => MergeStrategy.first
}

assembly / assemblyJarName := s"${name.value}-assembly-${version.value}.jar"

// Test settings
Test / fork := true
Test / parallelExecution := false

// Java options
javaOptions ++= Seq(
  "-Xms512M",
  "-Xmx2G",
  "-XX:+UseG1GC"
)
