# 프론트와 백엔드를 한 이미지로 묶어 같은 주소에서 제공한다

FROM node:24-alpine AS frontend
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM eclipse-temurin:17-jdk AS backend
WORKDIR /app
COPY backend/gradlew backend/build.gradle backend/settings.gradle ./
COPY backend/gradle ./gradle
RUN sh gradlew --no-daemon dependencies > /dev/null
COPY backend/src ./src
COPY --from=frontend /app/dist ./src/main/resources/static
RUN sh gradlew --no-daemon bootJar -x test

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=backend /app/build/libs/*.jar app.jar
ENV JAVA_OPTS="-Xms256m -Xmx768m"
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
