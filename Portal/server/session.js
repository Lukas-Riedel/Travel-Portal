import crypto from "node:crypto"

import { jwtDecode } from "jwt-decode"

import { setSessionCookie } from "./cookieUtils.js"
import {
    getIamResponseWithCredentials,
    getIamResponseWithRefresh,
    getUserRoles,
} from "./iamClient.js"
import { logger } from "./logger.js"
import { redisClient } from "./redis.js"

const SESSION_CACHE_KEY_PREFIX = "Session:"
const ACCESS_TOKEN_EXPIRY_BUFFER_SECONDS = 30

export const isAccessTokenExpired = accessToken => {
    try {
        const payload = jwtDecode(accessToken)
        if (typeof payload.exp !== "number") {
            return true
        }

        const nowInSeconds = Math.floor(Date.now() / 1000)
        return payload.exp <= nowInSeconds + ACCESS_TOKEN_EXPIRY_BUFFER_SECONDS
    }
    catch {
        return true
    }
}

export const createSessionData = async iamResponse => {
    const payload = jwtDecode(iamResponse.accessToken)
    const roles = payload.sub ? await getUserRoles(payload.sub, iamResponse.accessToken) : []

    return {
        accessToken: iamResponse.accessToken,
        refreshToken: iamResponse.refreshToken,
        roles,
        user: {
            id: payload.sub,
            username: payload.preferred_username,
            name: payload.name,
        },
    }
}

export const saveSession = async (sessionId, session, ttlSeconds) => {
    await redisClient.set(
        `${SESSION_CACHE_KEY_PREFIX}${sessionId}`,
        JSON.stringify(session),
        "EX",
        ttlSeconds
    )
}

export const getSession = async sessionId => {
    if (!sessionId) {
        return null
    }

    const rawSession = await redisClient.get(`${SESSION_CACHE_KEY_PREFIX}${sessionId}`)
    if (!rawSession) {
        return null
    }

    try {
        return JSON.parse(rawSession)
    }
    catch {
        return null
    }
}

export const deleteSession = async sessionId => {
    if (sessionId) {
        await redisClient.del(`${SESSION_CACHE_KEY_PREFIX}${sessionId}`)
    }
}

export const refreshSession = async (sessionId, session) => {
    if (!session?.refreshToken) {
        return null
    }

    try {
        const iamResponse = await getIamResponseWithRefresh(session.refreshToken)
        const refreshedSession = await createSessionData(iamResponse)
        const ttl = iamResponse.refreshExpiresIn || iamResponse.expiresIn

        await saveSession(sessionId, refreshedSession, ttl)
        return refreshedSession
    }
    catch (error) {
        logger.error("Failed to refresh session.", error)
        return null
    }
}

export const createDefaultSession = async res => {
    const sessionId = crypto.randomUUID()
    const iamResponse = await getIamResponseWithCredentials(
        process.env.VITE_DEFAULT_USERNAME || "",
        process.env.VITE_DEFAULT_PASSWORD || ""
    )
    const session = await createSessionData(iamResponse)
    const ttl = iamResponse.refreshExpiresIn || iamResponse.expiresIn

    await saveSession(sessionId, session, ttl)
    setSessionCookie(res, sessionId)

    return { sessionId, session }
}
