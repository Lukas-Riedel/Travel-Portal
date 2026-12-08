import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { tripQuery } from "../queries/tripQuery.ts"
import { PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity, loadOptional } from "../utils/loaderUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
    params: {
        tripId: string
    }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const trip = tripQuery(params.tripId)
    const places = regularPlacesQuery({ tripId: params.tripId, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Highlights], sort: PlaceSortingStrategy.ValueOldest })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [tripResult, placesResult] = await Promise.all([
            hasRole(roles, UserRole.TripRead) ? loadEntity(() => trip.queryFn()) : undefined,
            hasRole(roles, UserRole.PlaceRead) ? loadOptional(() => places.queryFn()) : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(trip.queryKey)]: tripResult ?? null,
                [getQueryDataKey(places.queryKey)]: placesResult ?? null
            }
        }
    })
}
