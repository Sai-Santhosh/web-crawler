# =============================================================================
# Web Crawler Extractor - Production Dockerfile
#
# Multi-stage build for creating the Flink job JAR
# Author: Sai Santhosh V C
# License: MIT
# =============================================================================

# Stage 1: Build
FROM hseeberger/scala-sbt:17.0.2_1.6.2_2.12.18 AS builder

WORKDIR /build

# Copy build configuration
COPY build.sbt .
COPY project/build.properties project/
COPY project/plugins.sbt project/

# Download dependencies (cached layer)
RUN sbt update

# Copy source code
COPY src/ src/

# Build fat JAR
RUN sbt clean assembly

# Stage 2: Output
FROM alpine:3.19 AS output

WORKDIR /extractor

# Copy JAR from builder
COPY --from=builder /build/target/scala-2.12/extractor-assembly-*.jar ./

# Rename to consistent name
RUN mv extractor-assembly-*.jar extractor-assembly-1.0.0.jar

# The JAR will be copied to a volume for Flink to access
VOLUME /extractor/target/scala-2.12

CMD ["cp", "-v", "extractor-assembly-1.0.0.jar", "target/scala-2.12/"]
