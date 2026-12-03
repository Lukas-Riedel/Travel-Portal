import type { AuthenticatedSession } from "./AuthenticatedSession.ts"
import type { AppConfiguration, Category } from "./CoreSwaggerTypes.ts"

export interface RootLoaderResult {
    authSession: AuthenticatedSession | null
    configuration: AppConfiguration
    countryCategories: Category[]
}
