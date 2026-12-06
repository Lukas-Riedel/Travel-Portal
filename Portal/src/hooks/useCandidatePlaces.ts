import { useEffect, useState } from "react"

import { createCandidatePlace, removeCandidatePlace } from "../clients/coreClient.ts"
import { useLocation } from "../contexts/LocationContext.jsx"
import { candidatePlacesQuery } from "../queries/candidatePlacesQuery.ts"
import type { PlaceIncludedEntity, PlaceSortingStrategy } from "../types/CoreSwaggerTypes.ts"
import type { UseCandidatePlacesResult } from "../types/UseCandidatePlacesResult.ts"
import { getHaversineDistance } from "../utils/geocodingUtils.ts"
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

interface UseCandidatePlacesProps {
    tripId?: string
    categoryId?: string
    labelId?: string
    nearbyPlaces?: number
    include?: PlaceIncludedEntity[]
    sort?: PlaceSortingStrategy
    enabled?: boolean
}

export const useCandidatePlaces = ({ tripId, categoryId, labelId, nearbyPlaces, include, sort, enabled }: UseCandidatePlacesProps = {}): UseCandidatePlacesResult => {
    const resolvedLocation = useLocation()

    const [currentLocation, setCurrentLocation] = useState(resolvedLocation)

    useEffect(() => {
        if (!currentLocation) {
            setCurrentLocation(resolvedLocation)
        }
    }, [resolvedLocation])

    const { response, refetchResponse } = useQuery({
        ...candidatePlacesQuery({ tripId, categoryId, labelId, nearbyPlaces, include, sort }),
        staleTime: ONE_DAY_SECONDS * 1000,
        enabled
    })

    return {
        candidatePlaces: response === null ? null : response.map(place => ({ ...place, distance: currentLocation ? getHaversineDistance(place, currentLocation) : undefined })),
        changeCurrentLocation: setCurrentLocation,
        createCandidatePlace: (name: string, address: string) => createCandidatePlace(name, address).then(refetchResponse),
        removeCandidatePlace: (placeId: string) => removeCandidatePlace(placeId).then(refetchResponse)
    }
}
