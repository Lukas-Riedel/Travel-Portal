import crypto from "node:crypto"

import { DEVICE_COOKIE_NAME, parseCookies, setDeviceCookie } from "./cookieUtils.js"

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const deviceIdMiddleware = (req, res, next) => {
    const cookieValue = parseCookies(req.headers.cookie)[DEVICE_COOKIE_NAME]
    const deviceId = UUID_PATTERN.test(cookieValue ?? "") ? cookieValue : crypto.randomUUID()

    setDeviceCookie(res, deviceId)
    req.deviceId = deviceId
    next()
}
