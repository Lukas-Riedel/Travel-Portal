import type { AuthenticatedSession } from "./AuthenticatedSession.ts"
import type { AppConfiguration } from "./CoreSwaggerTypes.ts"

export interface RootLoaderResult {
    authSession: AuthenticatedSession | null
    configuration: AppConfiguration | null
    deviceId: string
    timezone: string
    language: string
    defaultUsername: string
    env: Record<string, string>
}
