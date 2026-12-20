FROM node:26-alpine AS build-stage
WORKDIR /app
COPY Portal/package*.json ./
RUN npm ci --ignore-scripts
COPY Portal/ ./
RUN npm run build
FROM node:26-alpine AS runtime-stage
ENV NODE_ENV=production
WORKDIR /app
COPY Portal/package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --from=build-stage /app/build ./build
COPY --from=build-stage /app/server.js ./server.js
COPY --from=build-stage /app/server ./server
EXPOSE 8080
USER node
CMD ["node", "server.js"]
