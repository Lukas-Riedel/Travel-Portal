import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { airlinesQuery } from "../queries/airlinesQuery.ts"
import { airportQuery } from "../queries/airportQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
    params: {
        airportId?: string
    }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const airport = airportQuery(params.airportId)
    const regularTrips = regularTripsQuery({ include: [TripIncludedEntity.Flights] })
    const airlines = airlinesQuery()

    const [airportResult, tripsResult, airlinesResult] = await withAccessToken(context.authSession?.accessToken, () => Promise.all([
        hasRole(roles, UserRole.AirportRead) ? airport.queryFn() : undefined,
        hasRole(roles, UserRole.TripRead) && hasRole(roles, UserRole.TripFlightRead) ? regularTrips.queryFn() : undefined,
        hasRole(roles, UserRole.AirlineRead) ? airlines.queryFn() : undefined
    ]))

    return {
        queries: {
            ...(airportResult !== undefined && { [getQueryDataKey(airport.queryKey)]: airportResult }),
            ...(tripsResult !== undefined && { [getQueryDataKey(regularTrips.queryKey)]: tripsResult }),
            ...(airlinesResult !== undefined && { [getQueryDataKey(airlines.queryKey)]: airlinesResult })
        }
    }
}
