import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { categoriesQuery } from "../queries/categoriesQuery.ts"
import { regionsQuery } from "../queries/regionsQuery.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
    request: Request
}

export async function loader({ context, request }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const searchParams = new URL(request.url).searchParams
    const activeKey = searchParams.get("key")

    const categories = categoriesQuery()
    const regions = regionsQuery({ name: activeKey ?? undefined })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [categoriesResult, regionsResult] = await Promise.all([
            hasRole(roles, UserRole.CategoryRead) ? categories.queryFn() : undefined,
            activeKey && hasRole(roles, UserRole.RegionRead) ? regions.queryFn() : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(categories.queryKey)]: categoriesResult ?? null,
                [getQueryDataKey(regions.queryKey)]: regionsResult ?? null
            }
        }
    })
}
