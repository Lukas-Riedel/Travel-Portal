import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { categoryQuery } from "../queries/categoryQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity, loadOptional } from "../utils/loaderUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
    params: { categoryId: string }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const category = categoryQuery(params.categoryId)
    const places = regularPlacesQuery({ categoryId: params.categoryId, include: [PlaceIncludedEntity.Highlights], sort: PlaceSortingStrategy.ValueScore })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [categoryResult, placesResult] = await Promise.all([
            hasRole(roles, UserRole.CategoryRead) ? loadEntity(() => category.queryFn()) : undefined,
            hasRole(roles, UserRole.PlaceRead) ? loadOptional(() => places.queryFn()) : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(category.queryKey)]: categoryResult ?? null,
                [getQueryDataKey(places.queryKey)]: placesResult ?? null
            }
        }
    })
}
