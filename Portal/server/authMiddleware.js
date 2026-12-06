import { parseCookies, SESSION_COOKIE_NAME } from "./cookieUtils.js"
import {
    createDefaultSession,
    getSession,
    isAccessTokenExpired,
    refreshSession,
} from "./session.js"
import { logger } from "./logger.js"

export const sessionAuthMiddleware = async (req, res, next) => {
    try {
        const cookies = parseCookies(req.headers.cookie)
        let sessionId = cookies[SESSION_COOKIE_NAME]
        let session = null

        if (sessionId) {
            session = await getSession(sessionId)
            if (session && isAccessTokenExpired(session.accessToken)) {
                session = await refreshSession(sessionId, session)
            }
        }

        if (!session) {
            const guest = await createDefaultSession(res)
            sessionId = guest.sessionId
            session = guest.session
        }

        req.authSession = session
        req.sessionId = sessionId
        next()
    }
    catch (error) {
        logger.error("Failed to initialize session.", error)
        req.authSession = null
        next()
    }
}
