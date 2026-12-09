import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"

import { createRequestHandler } from "@react-router/express"
import express from "express"
import pinoHttp from "pino-http"

import { sessionAuthMiddleware } from "./server/authMiddleware.js"
import { authRouter } from "./server/authRoutes.js"
import { getLanguage, getTimezone } from "./server/cookieUtils.js"
import { deviceIdMiddleware } from "./server/deviceMiddleware.js"
import { logger, pinoLogger } from "./server/logger.js"
import { managementRouter } from "./server/managementRoutes.js"
import { runWithRequestContext } from "./server/requestContext.js"

const SERVICE_WORKER_ENV_KEYS = [
    "PORTAL_BASE_URL",
    "FIREBASE_API_KEY",
    "FIREBASE_AUTH_DOMAIN",
    "FIREBASE_PROJECT_ID",
    "FIREBASE_STORAGE_BUCKET",
    "FIREBASE_MESSAGING_SENDER_ID",
    "FIREBASE_APP_ID",
    "FIREBASE_MEASUREMENT_ID",
    "DEFAULT_LANGUAGE",
    "SUPPORTED_LANGUAGES",
]

const app = express()

app.disable("x-powered-by")

const isValidTransactionId = transactionId => typeof transactionId === "string" && transactionId.length > 0
const isHealthCheckRequest = req => ["/management/liveness", "/management/readiness"].includes(req.path)

app.use(pinoHttp({
    logger: pinoLogger,
    autoLogging: false,
    genReqId: req => {
        const transactionId = req.get("Transaction-Id")
        return isValidTransactionId(transactionId) ? transactionId : randomUUID()
    },
    customProps: req => ({
        transaction_id: req.id,
        request_origin: req.get("Request-Origin") || process.env.APP_NAME,
    }),
}))

app.use((req, res, next) => {
    const start = process.hrtime.bigint()
    const isHealthCheck = isHealthCheckRequest(req)
    const requestContext = {
        transactionId: req.id,
        requestOrigin: req.get("Request-Origin") || process.env.APP_NAME,
        language: getLanguage(req.headers.cookie, req.headers["accept-language"]),
    }

    res.setHeader("Transaction-Id", requestContext.transactionId)
    runWithRequestContext(requestContext, () => {
        if (!isHealthCheck) {
            logger.debug(`Received the '${req.method} ${req.originalUrl}' request...`)
        }

        res.on("finish", () => {
            if (!isHealthCheck) {
                const durationMilliseconds = Number(process.hrtime.bigint() - start) / 1000000
                logger.info(`The '${req.method} ${req.originalUrl}' request was processed in ${Math.round(durationMilliseconds)} milliseconds.`)
            }
        })

        next()
    })
})

app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff")
    res.setHeader("X-Frame-Options", "SAMEORIGIN")
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin")
    res.setHeader("Strict-Transport-Security", "max-age=31536000")
    next()
})

app.use(express.json())

app.use("/auth", authRouter)
app.use("/management", managementRouter)

app.get("/firebase-messaging-sw.js", async (req, res) => {
    const serviceWorker = await readFile("build/client/firebase-messaging-sw.js", "utf8")

    const env = {
        ...Object.fromEntries(SERVICE_WORKER_ENV_KEYS.map(key => [key, process.env[key]])),
        LANGUAGE: getLanguage(req.headers.cookie, req.headers["accept-language"]),
    }

    res.setHeader("Content-Type", "text/javascript; charset=utf-8")
    res.setHeader("Service-Worker-Allowed", "/")
    res.setHeader("Cache-Control", "no-cache")
    res.setHeader("Vary", "Accept-Language, Cookie")
    res.send(`self.env = ${JSON.stringify(env)}\n${serviceWorker}`)
})

app.use("/assets", express.static("build/client/assets", { maxAge: "1y", immutable: true }))
app.use(express.static("build/client"))

app.use(sessionAuthMiddleware)
app.use(deviceIdMiddleware)

app.all(
    "*any",
    createRequestHandler({
        build: () => import("./build/server/index.js"),
        getLoadContext: req => ({
            authSession: req.authSession,
            sessionId: req.sessionId,
            deviceId: req.deviceId,
            timezone: getTimezone(req.headers.cookie),
            language: getLanguage(req.headers.cookie, req.headers["accept-language"]),
        }),
    })
)

app.listen(process.env.PORT, () => {
    logger.info(`Node.js SSR server listening on port ${process.env.PORT}...`)
})
