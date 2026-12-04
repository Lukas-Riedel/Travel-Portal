import type { AuthenticatedSession } from "./AuthenticatedSession.ts"
import type { AppConfiguration } from "./CoreSwaggerTypes.ts"

export interface RootLoaderResult {
    authSession: AuthenticatedSession | null
    configuration: AppConfiguration | null
}
