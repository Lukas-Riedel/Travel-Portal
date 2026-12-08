import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { labelQuery } from "../queries/labelQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity, loadOptional } from "../utils/loaderUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
    params: { labelId: string }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const label = labelQuery(params.labelId)
    const places = regularPlacesQuery({ labelId: params.labelId, include: [PlaceIncludedEntity.Highlights], sort: PlaceSortingStrategy.ValueScore })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [labelResult, placesResult] = await Promise.all([
            hasRole(roles, UserRole.LabelRead) ? loadEntity(() => label.queryFn()) : undefined,
            hasRole(roles, UserRole.PlaceRead) ? loadOptional(() => places.queryFn()) : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(label.queryKey)]: labelResult ?? null,
                [getQueryDataKey(places.queryKey)]: placesResult ?? null
            }
        }
    })
}
