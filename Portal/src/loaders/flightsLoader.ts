import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { airlinesQuery } from "../queries/airlinesQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import type { AuthenticatedSession } from "../types/AuthenticatedSession.ts"
import { TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

export async function loader({ context }: { context: { authSession?: AuthenticatedSession | null } }): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const regularTrips = regularTripsQuery({ include: [TripIncludedEntity.Flights] })
    const airlines = airlinesQuery()

    const [tripsResult, airlinesResult] = await withAccessToken(context.authSession?.accessToken, () => Promise.all([
        hasRole(roles, UserRole.TripRead) && hasRole(roles, UserRole.TripFlightRead) ? regularTrips.queryFn() : undefined,
        hasRole(roles, UserRole.AirlineRead) ? airlines.queryFn() : undefined
    ]))

    return {
        queries: {
            ...(tripsResult !== undefined && { [getQueryDataKey(regularTrips.queryKey)]: tripsResult }),
            ...(airlinesResult !== undefined && { [getQueryDataKey(airlines.queryKey)]: airlinesResult })
        }
    }
}
