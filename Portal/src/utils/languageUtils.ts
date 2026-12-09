import { ONE_DAY_SECONDS } from "./timeUtils.ts"

const LANGUAGE_COOKIE_NAME = "portalLanguage"
const LANGUAGE_COOKIE_MAX_AGE_SECONDS = 365 * ONE_DAY_SECONDS

export function storeLanguageCookie(language: string): void {
    document.cookie = `${LANGUAGE_COOKIE_NAME}=${encodeURIComponent(language)}; Path=/; SameSite=Lax; Secure; Max-Age=${LANGUAGE_COOKIE_MAX_AGE_SECONDS}`
}
