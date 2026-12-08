import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { airlineQuery } from "../queries/airlineQuery.ts"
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
        airlineId?: string
    }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const airline = airlineQuery(params.airlineId)
    const regularTrips = regularTripsQuery({ include: [TripIncludedEntity.Flights] })

    const [airlineResult, tripsResult] = await withAccessToken(context.authSession?.accessToken, () => Promise.all([
        hasRole(roles, UserRole.AirlineRead) ? loadEntity(() => airline.queryFn()) : undefined,
        hasRole(roles, UserRole.TripRead) && hasRole(roles, UserRole.TripFlightRead) ? loadOptional(() => regularTrips.queryFn()) : undefined
    ]))

    return {
        queries: {
            [getQueryDataKey(airline.queryKey)]: airlineResult ?? null,
            [getQueryDataKey(regularTrips.queryKey)]: tripsResult ?? null
        }
    }
}
