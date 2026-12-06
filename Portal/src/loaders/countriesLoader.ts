import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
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
    const places = regularPlacesQuery({ maxEnd: hasRole(roles, UserRole.PortalFutureRead) ? Number.MAX_SAFE_INTEGER : getCurrentOrMaximumAllowedTimestamp(), sort: PlaceSortingStrategy.ValueScore })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const placesResult = hasRole(roles, UserRole.PlaceRead) ? await places.queryFn() : undefined

        return {
            queries: {
                [getQueryDataKey(places.queryKey)]: placesResult ?? null
            }
        }
    })
}
