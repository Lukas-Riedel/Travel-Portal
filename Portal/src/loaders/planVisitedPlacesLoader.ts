import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const visitedPlaces = regularPlacesQuery({ maxEnd: getCurrentOrMaximumAllowedTimestamp(), include: [PlaceIncludedEntity.Categories], sort: PlaceSortingStrategy.Quality })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const visitedPlacesResult = hasRole(roles, UserRole.PlaceRead) && hasRole(roles, UserRole.PortalFutureRead) ? await visitedPlaces.queryFn() : undefined

        return {
            queries: {
                [getQueryDataKey(visitedPlaces.queryKey)]: visitedPlacesResult ?? null
            }
        }
    })
}
