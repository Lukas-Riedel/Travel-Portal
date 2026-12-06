import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { statisticsQuery } from "../queries/statisticsQuery.ts"
import { yearsQuery } from "../queries/yearsQuery.ts"
import { PlaceSortingStrategy, TripIncludedEntity, UserRole, YearIncludedEntity } from "../types/CoreSwaggerTypes.ts"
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
    const statistics = statisticsQuery()
    const years = yearsQuery({ include: [YearIncludedEntity.Statistics] })
    const places = regularPlacesQuery({ maxEnd: hasRole(roles, UserRole.PortalFutureRead) ? Number.MAX_SAFE_INTEGER : getCurrentOrMaximumAllowedTimestamp(), sort: PlaceSortingStrategy.ValueScore })
    const trips = regularTripsQuery({ include: [TripIncludedEntity.Flights] })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [statisticsResult, yearsResult, placesResult, tripsResult] = await Promise.all([
            hasRole(roles, UserRole.StatisticsRead) ? statistics.queryFn() : undefined,
            hasRole(roles, UserRole.YearRead) ? years.queryFn() : undefined,
            hasRole(roles, UserRole.PlaceRead) ? places.queryFn() : undefined,
            hasRole(roles, UserRole.TripRead) ? trips.queryFn() : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(statistics.queryKey)]: statisticsResult ?? null,
                [getQueryDataKey(years.queryKey)]: yearsResult ?? null,
                [getQueryDataKey(places.queryKey)]: placesResult ?? null,
                [getQueryDataKey(trips.queryKey)]: tripsResult ?? null
            }
        }
    })
}
