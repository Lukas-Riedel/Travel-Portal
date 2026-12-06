import crypto from "node:crypto"
import express from "express"

import { parseCookies, SESSION_COOKIE_NAME, setSessionCookie } from "./cookieUtils.js"
import { getIamResponseWithCredentials } from "./iamClient.js"
import { logger } from "./logger.js"
import {
    createSessionData,
    deleteSession,
    getSession,
    refreshSession,
    saveSession,
    createDefaultSession,
} from "./session.js"

export const authRouter = express.Router()

authRouter.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body || {}
        const iamResponse = await getIamResponseWithCredentials(username, password)
        const session = await createSessionData(iamResponse)
        const previousSessionId = parseCookies(req.headers.cookie)[SESSION_COOKIE_NAME]
        const sessionId = crypto.randomUUID()
        const ttl = iamResponse.refreshExpiresIn || iamResponse.expiresIn

        await saveSession(sessionId, session, ttl)
        await deleteSession(previousSessionId)
        setSessionCookie(res, sessionId)

        res.json({
            accessToken: session.accessToken,
            roles: session.roles,
            user: session.user,
        })
    }
    catch (error) {
        logger.error("An error occurred when trying to log in.", error)
        res.status(401).json({
            error: "Unable to log in with the provided credentials.",
            details: error?.response?.data || error?.message || undefined,
        })
    }
})

authRouter.post("/refresh", async (req, res) => {
    const cookies = parseCookies(req.headers.cookie)
    const sessionId = cookies[SESSION_COOKIE_NAME]
    if (!sessionId) {
        res.status(401).json({ error: "Session cookie was not found in the request." })
        return
    }

    const currentSession = await getSession(sessionId)
    if (!currentSession) {
        res.status(401).json({ error: "Session has expired or does not exist in the session store." })
        return
    }

    const refreshedSession = await refreshSession(sessionId, currentSession)
    if (!refreshedSession) {
        res.status(401).json({ error: "Failed to refresh token with the identity provider." })
        return
    }

    res.json({
        accessToken: refreshedSession.accessToken,
        roles: refreshedSession.roles,
        user: refreshedSession.user,
    })
})

authRouter.post("/logout", async (req, res) => {
    const previousSessionId = parseCookies(req.headers.cookie)[SESSION_COOKIE_NAME]
    await deleteSession(previousSessionId)

    try {
        const { session } = await createDefaultSession(res)
        res.json({
            accessToken: session.accessToken,
            roles: session.roles,
            user: session.user,
        })
    }
    catch (error) {
        logger.error("An error occurred when trying to log out.", error)
        res.status(500).json({ error: "Unable to create the default session." })
    }
})
