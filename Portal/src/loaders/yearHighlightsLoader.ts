import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { yearQuery } from "../queries/yearQuery.ts"
import { PlaceIncludedEntity, PlaceSortingStrategy, TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity, loadOptional } from "../utils/loaderUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
    params: { year: string }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const year = Number(params.year)
    const yearData = yearQuery(year)
    const trips = regularTripsQuery({ year, include: [TripIncludedEntity.Highlights] })
    const places = regularPlacesQuery({ year, include: [PlaceIncludedEntity.Dates], sort: PlaceSortingStrategy.ValueOldest })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [yearResult, tripsResult, placesResult] = await Promise.all([
            hasRole(roles, UserRole.YearRead) ? loadEntity(() => yearData.queryFn()) : undefined,
            hasRole(roles, UserRole.TripRead) ? loadOptional(() => trips.queryFn()) : undefined,
            hasRole(roles, UserRole.PlaceRead) ? loadOptional(() => places.queryFn()) : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(yearData.queryKey)]: yearResult ?? null,
                [getQueryDataKey(trips.queryKey)]: tripsResult ?? null,
                [getQueryDataKey(places.queryKey)]: placesResult ?? null
            }
        }
    })
}
