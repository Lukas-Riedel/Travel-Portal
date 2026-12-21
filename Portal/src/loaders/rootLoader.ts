import { getConfiguration } from "../lib/serverRequestContext.server.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { RootLoaderResult } from "../types/RootLoaderResult.ts"

const ENV_KEYS = [
    "VERSION_TAG",
    "APP_NAME",
    "PORTAL_BASE_URL",
    "CORE_BASE_URL",
    "IAM_BASE_URL",
    "FRONTEND_GOOGLE_MAPS_API_KEY",
    "FIREBASE_API_KEY",
    "FIREBASE_VAPID_KEY",
    "FIREBASE_AUTH_DOMAIN",
    "FIREBASE_PROJECT_ID",
    "FIREBASE_STORAGE_BUCKET",
    "FIREBASE_MESSAGING_SENDER_ID",
    "FIREBASE_APP_ID",
    "FIREBASE_MEASUREMENT_ID",
    "MAXIMUM_ALLOWED_TIMESTAMP",
    "DEFAULT_LANGUAGE",
    "DATA_LANGUAGE",
    "SUPPORTED_LANGUAGES"
]

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<RootLoaderResult> {
    const authSession = context.authSession ?? null
    const env = Object.fromEntries(ENV_KEYS.map(key => [key, process.env[key] ?? ""]))

    return {
        // The session stored on the server contains more than the browser may see (e.g. the refresh token), so only the declared fields are passed on.
        authSession: authSession && {
            accessToken: authSession.accessToken,
            roles: authSession.roles,
            user: authSession.user && {
                id: authSession.user.id,
                username: authSession.user.username,
                name: authSession.user.name
            }
        },
        configuration: await getConfiguration(context),
        deviceId: context.deviceId,
        timezone: context.timezone,
        language: context.language,
        defaultUsername: process.env.DEFAULT_USERNAME!,
        env
    }
}
