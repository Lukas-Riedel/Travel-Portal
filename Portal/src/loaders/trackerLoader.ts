import { getConfiguration, withAccessToken } from "../lib/serverRequestContext.server.ts"
import { publicHolidaysQuery } from "../queries/publicHolidaysQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { timeTrackingEventsQuery } from "../queries/timeTrackingEventsQuery.ts"
import { TimeTrackingEventType, TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"
import { isFutureTrip } from "../utils/tripUtils.ts"

const TRACKED_EVENT_TYPES = [TimeTrackingEventType.Overtime, TimeTrackingEventType.Vacation, TimeTrackingEventType.Selfcare, TimeTrackingEventType.Bonus, TimeTrackingEventType.PlannedWork]

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const configuration = await getConfiguration(context)
    const trips = regularTripsQuery({ include: [TripIncludedEntity.Flights] })
    const timeTrackingEvents = TRACKED_EVENT_TYPES.map(type => timeTrackingEventsQuery(type))

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [tripsResult, ...timeTrackingEventsResults] = await Promise.all([
            hasRole(roles, UserRole.TripRead) ? trips.queryFn() : undefined,
            ...timeTrackingEvents.map(query => hasRole(roles, UserRole.TrackerRead) ? query.queryFn() : undefined)
        ])

        const futureTrips = tripsResult?.filter(trip => isFutureTrip(trip))
        const publicHolidaysQueries = [tripsResult?.at(-1)?.year, futureTrips?.at(-1)?.year]
            .filter((maxYear, index, values) => values.indexOf(maxYear) === index)
            .map(maxYear => publicHolidaysQuery({ countryCode: configuration?.homeLocation?.countryCode, maxYear }))
        const publicHolidaysResults = configuration?.homeLocation?.countryCode ? await Promise.all(publicHolidaysQueries.map(query => query.queryFn().catch(() => []))) : []

        return {
            queries: {
                [getQueryDataKey(trips.queryKey)]: tripsResult ?? null,
                ...Object.fromEntries(timeTrackingEvents.map((query, index) => [
                    getQueryDataKey(query.queryKey),
                    timeTrackingEventsResults[index] ?? null
                ])),
                ...Object.fromEntries(publicHolidaysQueries.map((query, index) => [
                    getQueryDataKey(query.queryKey),
                    publicHolidaysResults[index] ?? null
                ]))
            }
        }
    })
}
