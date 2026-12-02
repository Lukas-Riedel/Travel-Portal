import { createRequestHandler } from "@react-router/express"
import express from "express"

import { sessionAuthMiddleware } from "./server/authMiddleware.js"
import { authRouter } from "./server/authRoutes.js"
import { loadClientEnv } from "./server/env.js"
import { managementRouter } from "./server/managementRoutes.js"

loadClientEnv()

const app = express()

app.use(express.json())

app.use("/auth", authRouter)
app.use("/management", managementRouter)

app.use(express.static("build/client", {
    setHeaders: (res, path) => {
        if (path.endsWith("firebase-messaging-sw.js")) {
            res.setHeader("Service-Worker-Allowed", "/")
        }
    },
}))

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
