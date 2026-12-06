import { getConfiguration, withAccessToken } from "../lib/serverRequestContext.server.ts"
import { publicHolidaysQuery } from "../queries/publicHolidaysQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { yearsQuery } from "../queries/yearsQuery.ts"
import { PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"
import { isFutureTrip } from "../utils/tripUtils.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const years = yearsQuery()
    const places = regularPlacesQuery({
        maxEnd: hasRole(roles, UserRole.PortalFutureRead) ? Number.MAX_SAFE_INTEGER : getCurrentOrMaximumAllowedTimestamp(),
        sort: PlaceSortingStrategy.ValueScore
    })
    const trips = regularTripsQuery()
    const configuration = await getConfiguration(context)

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [yearsResult, placesResult, tripsResult] = await Promise.all([
            hasRole(roles, UserRole.YearRead) ? years.queryFn() : undefined,
            hasRole(roles, UserRole.PlaceRead) ? places.queryFn() : undefined,
            hasRole(roles, UserRole.TripRead) ? trips.queryFn() : undefined
        ])

        const futureTrips = tripsResult?.filter(trip => isFutureTrip(trip))
        const publicHolidays = publicHolidaysQuery({
            countryCode: configuration?.homeLocation?.countryCode,
            maxYear: futureTrips?.at(-1)?.year
        })
        const publicHolidaysResult = hasRole(roles, UserRole.PortalFutureRead) && configuration?.homeLocation?.countryCode
            ? await publicHolidays.queryFn() : undefined

        return {
            queries: {
                [getQueryDataKey(years.queryKey)]: yearsResult ?? null,
                [getQueryDataKey(places.queryKey)]: placesResult ?? null,
                [getQueryDataKey(trips.queryKey)]: tripsResult ?? null,
                [getQueryDataKey(publicHolidays.queryKey)]: publicHolidaysResult ?? null
            }
        }
    })
}
