FROM node:20-alpine AS build-stage
WORKDIR /app
COPY Portal/package*.json ./
RUN npm install --legacy-peer-deps
COPY Portal/ ./
RUN npm run build

FROM node:20-alpine AS runtime-stage
WORKDIR /app
COPY Portal/package*.json ./
RUN npm install --omit=dev --legacy-peer-deps
COPY --from=build-stage /app/build ./build
COPY --from=build-stage /app/server.js ./server.js
COPY --from=build-stage /app/server ./server
EXPOSE 8080
USER node
CMD ["node", "server.js"]
