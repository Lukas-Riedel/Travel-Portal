import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { categoriesQuery } from "../queries/categoriesQuery.ts"
import type { AuthenticatedSession } from "../types/AuthenticatedSession.ts"
import { CategoryCategory, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

export async function loader({ context }: { context: { authSession?: AuthenticatedSession | null } }): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const countryCategories = categoriesQuery({ categories: [CategoryCategory.Country] })

    const [countryCategoriesResult] = await withAccessToken(context.authSession?.accessToken, () => Promise.all([
        hasRole(roles, UserRole.CategoryRead) ? countryCategories.queryFn() : undefined
    ]))

    return {
        queries: {
            ...(countryCategoriesResult !== undefined && { [getQueryDataKey(countryCategories.queryKey)]: countryCategoriesResult })
        }
    }
}
