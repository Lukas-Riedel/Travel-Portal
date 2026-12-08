import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { airlinesQuery } from "../queries/airlinesQuery.ts"
import { airportQuery } from "../queries/airportQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity, loadOptional } from "../utils/loaderUtils.ts"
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
        hasRole(roles, UserRole.AirportRead) ? loadEntity(() => airport.queryFn()) : undefined,
        hasRole(roles, UserRole.TripRead) && hasRole(roles, UserRole.TripFlightRead) ? loadOptional(() => regularTrips.queryFn()) : undefined,
        hasRole(roles, UserRole.AirlineRead) ? loadOptional(() => airlines.queryFn()) : undefined
    ]))

    return {
        queries: {
            [getQueryDataKey(airport.queryKey)]: airportResult ?? null,
            [getQueryDataKey(regularTrips.queryKey)]: tripsResult ?? null,
            [getQueryDataKey(airlines.queryKey)]: airlinesResult ?? null
        }
    }
}
