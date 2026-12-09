import { getLanguageConfiguration, resolveLanguage } from "./languageUtils.js"

export const SESSION_COOKIE_NAME = "portalSessionId"
export const DEVICE_COOKIE_NAME = "portalDeviceId"
export const TIMEZONE_COOKIE_NAME = "portalTimezone"
export const LANGUAGE_COOKIE_NAME = "portalLanguage"

const FALLBACK_TIMEZONE = "UTC"

export const parseCookies = (header) => {
    const cookies = {}
    if (!header) {
        return cookies
    }

    for (const part of header.split(";")) {
        const separator = part.indexOf("=")
        if (separator < 0) {
            continue
        }
        const name = part.slice(0, separator).trim()
        const value = part.slice(separator + 1).trim()
        try {
            cookies[name] = decodeURIComponent(value)
        }
        catch {
            // Ignore malformed cookie values, treat them as absent.
        }
    }

    return cookies
}

export const getTimezone = (header) => {
    const timezone = parseCookies(header)[TIMEZONE_COOKIE_NAME]
    if (!timezone) {
        return FALLBACK_TIMEZONE
    }

    try {
        new Intl.DateTimeFormat(undefined, { timeZone: timezone })
        return timezone
    }
    catch {
        return FALLBACK_TIMEZONE
    }
}

export const getLanguage = (cookieHeader, acceptLanguageHeader) => {
    const { supportedLanguages, defaultLanguage } = getLanguageConfiguration(process.env.SUPPORTED_LANGUAGES, process.env.DEFAULT_LANGUAGE)

    return resolveLanguage({
        cookieLanguage: parseCookies(cookieHeader)[LANGUAGE_COOKIE_NAME],
        acceptLanguage: acceptLanguageHeader,
        supportedLanguages,
        defaultLanguage
    })
}

export const setSessionCookie = (res, sessionId) => {
    res.append(
        "Set-Cookie",
        `${SESSION_COOKIE_NAME}=${encodeURIComponent(sessionId)}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=2592000`
    )
}

export const setDeviceCookie = (res, deviceId) => {
    res.append(
        "Set-Cookie",
        `${DEVICE_COOKIE_NAME}=${encodeURIComponent(deviceId)}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=7776000`
    )
}
