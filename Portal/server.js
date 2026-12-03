import { readFile } from "node:fs/promises"

import { createRequestHandler } from "@react-router/express"
import express from "express"

import { sessionAuthMiddleware } from "./server/authMiddleware.js"
import { authRouter } from "./server/authRoutes.js"
import { loadClientEnv } from "./server/env.js"
import { managementRouter } from "./server/managementRoutes.js"

const SERVICE_WORKER_ENV_KEYS = [
    "VITE_PORTAL_BASE_URL",
    "VITE_FIREBASE_API_KEY",
    "VITE_FIREBASE_AUTH_DOMAIN",
    "VITE_FIREBASE_PROJECT_ID",
    "VITE_FIREBASE_STORAGE_BUCKET",
    "VITE_FIREBASE_MESSAGING_SENDER_ID",
    "VITE_FIREBASE_APP_ID",
    "VITE_FIREBASE_MEASUREMENT_ID",
]

loadClientEnv()

const app = express()

app.use(express.json())

app.use("/auth", authRouter)
app.use("/management", managementRouter)

app.get("/firebase-messaging-sw.js", async (_req, res) => {
    const serviceWorker = await readFile("build/client/firebase-messaging-sw.js", "utf8")

    const env = Object.fromEntries(
        SERVICE_WORKER_ENV_KEYS.map(key => [key, process.env[key]])
    )

    res.setHeader("Content-Type", "text/javascript; charset=utf-8")
    res.setHeader("Service-Worker-Allowed", "/")
    res.setHeader("Cache-Control", "no-cache")
    res.send(`self.env = ${JSON.stringify(env)}\n${serviceWorker}`)
})

app.use(express.static("build/client"))

app.use(sessionAuthMiddleware)

app.all(
    "*any",
    createRequestHandler({
        build: () => import("./build/server/index.js"),
        getLoadContext: req => ({
            authSession: req.authSession,
            sessionId: req.sessionId,
        }),
    })
)

const port = process.env.PORT || 8080
app.listen(port, () => {
    console.log(`Node.js SSR server listening on port ${port}...`)
})
