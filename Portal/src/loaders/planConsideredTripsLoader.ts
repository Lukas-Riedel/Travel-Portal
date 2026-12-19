import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { candidatePlacesQuery } from "../queries/candidatePlacesQuery.ts"
import { candidateTripsQuery } from "../queries/candidateTripsQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { PlaceIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const candidateTrips = candidateTripsQuery()

    return withAccessToken(context.authSession?.accessToken, async () => {
        const candidateTripsResult = hasRole(roles, UserRole.TripRead) && hasRole(roles, UserRole.PortalFutureRead) ? await candidateTrips.queryFn() : undefined

        const tripPlaceQueries = (candidateTripsResult ?? []).flatMap(trip => ([
            regularPlacesQuery({ tripId: trip.id, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates] }),
            candidatePlacesQuery({ tripId: trip.id, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates] })
        ]))

        const tripPlaceResults = hasRole(roles, UserRole.PlaceRead) ? await Promise.all(tripPlaceQueries.map(query => query.queryFn())) : []

        return {
            queries: {
                [getQueryDataKey(candidateTrips.queryKey)]: candidateTripsResult ?? null,
                ...Object.fromEntries(tripPlaceQueries.map((query, index) => [
                    getQueryDataKey(query.queryKey),
                    tripPlaceResults[index] ?? null
                ]))
            }
        }
    })
}
