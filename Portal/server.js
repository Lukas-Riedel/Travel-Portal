import fs from "node:fs"
import path from "node:path"

import { createRequestHandler } from "@react-router/express"
import express from "express"

// Load env.js from the client build and inject into process.env for server-side runtime use
try {
  const envPath = path.join(process.cwd(), "build/client/env.js")
  if (fs.existsSync(envPath)) {
    const fileContent = fs.readFileSync(envPath, "utf8")
    const match = fileContent.match(/window\.env\s*=\s*({[\s\S]*?});?/)
    if (match) {
      const envObj = JSON.parse(match[1])
      for (const [key, value] of Object.entries(envObj)) {
        process.env[key] = value
      }
      console.log("Successfully loaded env.js into process.env")
    }
  }
} catch (err) {
  console.error("Failed to load env.js into process.env:", err)
}
import Redis from "ioredis"

const app = express()

const redisConfig = {
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT, 10),
  maxRetriesPerRequest: 1,
  connectTimeout: 5000,
}

if (process.env.REDIS_PASSWORD) {
  redisConfig.password = process.env.REDIS_PASSWORD
}

const redisClient = new Redis(redisConfig)

app.use(express.static("build/client", {
  setHeaders: (res, path) => {
    if (path.endsWith("firebase-messaging-sw.js")) {
      res.setHeader("Service-Worker-Allowed", "/")
    }
  }
}))

app.get("/management/liveness", (req, res) => {
  res.json({ status: "UP" })
})

app.get("/management/readiness", (req, res) => {
  res.json({ status: "UP" })
})

app.all(
  "*any",
  createRequestHandler({
    build: () => import("./build/server/index.js"),
  })
)

app.listen(process.env.PORT, () => {
  console.log(`Node.js SSR server listening on port ${process.env.PORT}...`)
})
