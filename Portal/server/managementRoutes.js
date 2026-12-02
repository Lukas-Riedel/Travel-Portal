import express from "express"

export const managementRouter = express.Router()

managementRouter.get("/liveness", (req, res) => {
    res.json({
        status: "UP",
    })
})

managementRouter.get("/readiness", (req, res) => {
    res.json({
        status: "UP",
    })
})
