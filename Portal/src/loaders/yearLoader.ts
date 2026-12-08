import { getConfiguration, withAccessToken } from "../lib/serverRequestContext.server.ts"
import { devicesQuery } from "../queries/devicesQuery.ts"
import { publicHolidaysQuery } from "../queries/publicHolidaysQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { yearQuery } from "../queries/yearQuery.ts"
import { DeviceType, PlaceIncludedEntity, TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity, loadOptional } from "../utils/loaderUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"
import { isFutureTrip } from "../utils/tripUtils.ts"

interface LoaderProps {
    context: LoaderContext
    params: {
        year: string
    }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const year = Number(params.year)
    const yearData = yearQuery(year)
    const places = regularPlacesQuery({ year, maxEnd: hasRole(roles, UserRole.PortalFutureRead) ? Number.MAX_SAFE_INTEGER : getCurrentOrMaximumAllowedTimestamp(), include: [PlaceIncludedEntity.Dates, PlaceIncludedEntity.Categories, PlaceIncludedEntity.Notes] })
    const trips = regularTripsQuery({ year, include: [TripIncludedEntity.Expenses, TripIncludedEntity.Flights] })
    const agentDevices = devicesQuery({ type: DeviceType.Agent })
    const configuration = await getConfiguration(context)

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [yearResult, placesResult, tripsResult, agentDevicesResult] = await Promise.all([
            hasRole(roles, UserRole.YearRead) ? loadEntity(() => yearData.queryFn()) : undefined,
            hasRole(roles, UserRole.PlaceRead) ? loadOptional(() => places.queryFn()) : undefined,
            hasRole(roles, UserRole.TripRead) ? loadOptional(() => trips.queryFn()) : undefined,
            hasRole(roles, UserRole.DeviceRead) ? loadOptional(() => agentDevices.queryFn()) : undefined
        ])

        const futureTrips = tripsResult?.filter(trip => isFutureTrip(trip))
        const publicHolidays = publicHolidaysQuery({
            countryCode: configuration?.homeLocation?.countryCode,
            maxYear: futureTrips?.at(-1)?.year
        })
        const publicHolidaysResult = hasRole(roles, UserRole.PortalFutureRead) && configuration?.homeLocation?.countryCode
            ? await loadOptional(() => publicHolidays.queryFn()) : undefined

        return {
            queries: {
                [getQueryDataKey(yearData.queryKey)]: yearResult ?? null,
                [getQueryDataKey(places.queryKey)]: placesResult ?? null,
                [getQueryDataKey(trips.queryKey)]: tripsResult ?? null,
                [getQueryDataKey(agentDevices.queryKey)]: agentDevicesResult ?? null,
                [getQueryDataKey(publicHolidays.queryKey)]: publicHolidaysResult ?? null
            }
        }
    })
}
