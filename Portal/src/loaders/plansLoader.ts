import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { candidatePlacesQuery } from "../queries/candidatePlacesQuery.ts"
import { candidateTripsQuery } from "../queries/candidateTripsQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { PlansMenuTabName } from "../types/PlansMenuTabName.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"

interface LoaderProps {
    context: LoaderContext
    request: Request
}

export async function loader({ context, request }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const activeTab = new URL(request.url).searchParams.get("tab") ?? PlansMenuTabName.ConsideredPlaces
    const isConsideredPlacesTab = activeTab === PlansMenuTabName.ConsideredPlaces
    const isVisitedPlacesTab = activeTab === PlansMenuTabName.VisitedPlaces
    const isConsideredTripsTab = activeTab === PlansMenuTabName.ConsideredTrips
    const candidatePlaces = candidatePlacesQuery({ include: [PlaceIncludedEntity.Categories] })
    const visitedPlaces = regularPlacesQuery({ maxEnd: getCurrentOrMaximumAllowedTimestamp(), include: [PlaceIncludedEntity.Categories], sort: PlaceSortingStrategy.Quality })
    const candidateTrips = candidateTripsQuery()

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [candidatePlacesResult, visitedPlacesResult, candidateTripsResult] = await Promise.all([
            isConsideredPlacesTab && hasRole(roles, UserRole.PlaceRead) ? candidatePlaces.queryFn() : undefined,
            isVisitedPlacesTab && hasRole(roles, UserRole.PlaceRead) ? visitedPlaces.queryFn() : undefined,
            isConsideredTripsTab && hasRole(roles, UserRole.TripRead) ? candidateTrips.queryFn() : undefined
        ])

        const tripPlaceQueries = (candidateTripsResult ?? []).flatMap(trip => ([
            regularPlacesQuery({ tripId: trip.id, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates] }),
            candidatePlacesQuery({ tripId: trip.id, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates] })
        ]))

        const tripPlaceResults = isConsideredTripsTab && hasRole(roles, UserRole.PlaceRead) ? await Promise.all(tripPlaceQueries.map(query => query.queryFn())) : []

        return {
            queries: {
                [getQueryDataKey(candidatePlaces.queryKey)]: candidatePlacesResult ?? null,
                [getQueryDataKey(visitedPlaces.queryKey)]: visitedPlacesResult ?? null,
                [getQueryDataKey(candidateTrips.queryKey)]: candidateTripsResult ?? null,
                ...Object.fromEntries(tripPlaceQueries.map((query, index) => [
                    getQueryDataKey(query.queryKey),
                    tripPlaceResults[index] ?? null
                ]))
            }
        }
    })
}
