FROM maven:3-eclipse-temurin-25-alpine AS builder
WORKDIR /build
COPY Agent/pom.xml .
RUN mvn dependency:go-offline -B
COPY Agent/src ./src
RUN mvn clean package -DskipTests
FROM eclipse-temurin:25-jre-jammy
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
    libjpeg-turbo-progs \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 10001 agent \
    && useradd --system --uid 10001 --gid 10001 --home-dir /app --no-create-home agent
COPY --from=builder --chown=agent:agent /build/target/*.jar agent.jar
USER agent
ENTRYPOINT ["java", "-jar", "agent.jar"]
