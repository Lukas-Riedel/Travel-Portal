import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { airlinesQuery } from "../queries/airlinesQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const airlines = airlinesQuery()
    const trips = regularTripsQuery({ include: [TripIncludedEntity.WatchedFlights] })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [airlinesResult, tripsResult] = await Promise.all([
            hasRole(roles, UserRole.AirlineRead) ? airlines.queryFn() : undefined,
            hasRole(roles, UserRole.TripRead) ? trips.queryFn() : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(airlines.queryKey)]: airlinesResult ?? null,
                [getQueryDataKey(trips.queryKey)]: tripsResult ?? null
            }
        }
    })
}
