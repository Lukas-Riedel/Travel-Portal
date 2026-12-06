import { useMemo } from "react"
import { useMatches } from "react-router"

import { candidatePlacesQuery } from "../queries/candidatePlacesQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { type Place, PlaceIncludedEntity, type Trip } from "../types/CoreSwaggerTypes.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import type { UseTripsPlacesResult } from "../types/UseTripsPlacesResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"

export const useTripsPlaces = (trips: Trip[] | null): UseTripsPlacesResult => {
    const matches = useMatches()

    return useMemo(() => {
        const getPlaces = (queryKey: (string | undefined)[]): Place[] | null => {
            const dataKey = getQueryDataKey(queryKey)
            const queries = matches
                .map(match => (match.loaderData as Partial<PageLoaderResult> | undefined)?.queries)
                .find(loaderQueries => loaderQueries != null && dataKey in loaderQueries)
            return (queries?.[dataKey] as Place[] | null | undefined) ?? null
        }

        return (trips ?? []).reduce<Record<string, Place[] | null>>((placesByTripId, trip) => {
            const places = getPlaces(regularPlacesQuery({ tripId: trip.id, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates] }).queryKey)
            const candidatePlaces = getPlaces(candidatePlacesQuery({ tripId: trip.id, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates] }).queryKey)
            placesByTripId[trip.id] = trip && (places?.length ? places : candidatePlaces)
            return placesByTripId
        }, {})
    }, [matches, trips])
}
