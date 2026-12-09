import type { AuthenticatedSession } from "./AuthenticatedSession.ts"

export interface LoaderContext {
    authSession?: AuthenticatedSession | null
    deviceId: string
    timezone: string
    language: string
}
