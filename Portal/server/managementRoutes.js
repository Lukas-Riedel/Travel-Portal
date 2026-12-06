import express from "express"

import { redisClient } from "./redis.js"

export const managementRouter = express.Router()

managementRouter.get("/liveness", (_req, res) => {
    res.json({
        name: process.env.APP_NAME,
        version: process.env.PORTAL_VERSION,
        status: "up",
    })
})

managementRouter.get("/readiness", async (_req, res) => {
    let redisStatus = "up"
    try {
        await redisClient.ping()
    }
    catch {
        redisStatus = "down"
    }

    const isReady = redisStatus === "up"

    res.status(isReady ? 200 : 503).json({
        name: process.env.APP_NAME,
        version: process.env.PORTAL_VERSION,
        status: "up",
        dependencies: {
            redis: {
                status: redisStatus,
            },
        },
    })
})
