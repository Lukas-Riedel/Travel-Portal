import { useEffect } from "react"

import { createPermanentPlace, removePermanentPlace } from "../clients/coreClient.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import type { PlaceIncludedEntity, PlaceSortingStrategy } from "../types/CoreSwaggerTypes.ts"
import type { UseRegularPlacesResult } from "../types/UseRegularPlacesResult.ts"
import { ONE_HOUR_SECONDS } from "../utils/timeUtils.ts"
import { useAlbumsBeingUploaded } from "./useAlbumsBeingUploaded.ts"
import { useQuery } from "./useQuery.ts"

const RESPONSE_VALIDITY_SECONDS = ONE_HOUR_SECONDS
const ALBUM_UPLOADING_REFETCH_INTERVAL_SECONDS = 5

interface UseRegularPlacesProps {
    tripId?: string
    categoryId?: string
    labelId?: string
    year?: number
    albumId?: string
    photoId?: string
    minStart?: number
    maxEnd?: number
    maxQuality?: number
    nearbyPlaces?: number
    limit?: number
    include?: PlaceIncludedEntity[]
    sort?: PlaceSortingStrategy
    enabled?: boolean
}

export const useRegularPlaces = ({ tripId, categoryId, labelId, year, albumId, photoId, minStart, maxEnd, maxQuality, nearbyPlaces, limit, include, sort, enabled }: UseRegularPlacesProps = {}): UseRegularPlacesResult => {
    const { startedUploadingsCount, isBeingUploaded } = useAlbumsBeingUploaded()

    const { response, refetchResponse } = useQuery({
        ...regularPlacesQuery({ tripId, categoryId, labelId, year, albumId, photoId, minStart, maxEnd, maxQuality, nearbyPlaces, limit, include, sort }),
        staleTime: RESPONSE_VALIDITY_SECONDS * 1000,
        enabled
    })

    useEffect(() => {
        if (response) {
            refetchResponse(response)
        }
    }, [startedUploadingsCount])

    const isAnyAlbumBeingUploaded = !!response?.flatMap(place => place.dates ?? []).some(date => (date.album?.uploadingStart && date.album?.uploadingProgress) || isBeingUploaded(date))

    useEffect(() => {
        if (!isAnyAlbumBeingUploaded) {
            return
        }

        const interval = setInterval(() => refetchResponse(response), ALBUM_UPLOADING_REFETCH_INTERVAL_SECONDS * 1000)
        return () => clearInterval(interval)
    }, [isAnyAlbumBeingUploaded])

    return {
        places: response === null ? null : response,
        createPermanentPlace: (name: string, address: string) => createPermanentPlace(name, address).then(refetchResponse),
        removePermanentPlace: (placeId: string) => removePermanentPlace(placeId).then(refetchResponse)
    }
}