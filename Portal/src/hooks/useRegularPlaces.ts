import { useEffect } from "react"

import { createPermanentPlace, removePermanentPlace } from "../clients/coreClient.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import type { PlaceIncludedEntity, PlaceSortingStrategy } from "../types/CoreSwaggerTypes.ts"
import type { UseRegularPlacesResult } from "../types/UseRegularPlacesResult.ts"
import { useAlbumsBeingUploaded } from "./useAlbumsBeingUploaded.ts"
import { useQuery } from "./useQuery.ts"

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
}

export const useRegularPlaces = ({ tripId, categoryId, labelId, year, albumId, photoId, minStart, maxEnd, maxQuality, nearbyPlaces, limit, include, sort }: UseRegularPlacesProps = {}): UseRegularPlacesResult => {
    const { startedUploadingsCount, isBeingUploaded } = useAlbumsBeingUploaded()

    const { response, revalidateResponse } = useQuery({
        ...regularPlacesQuery({ tripId, categoryId, labelId, year, albumId, photoId, minStart, maxEnd, maxQuality, nearbyPlaces, limit, include, sort }),
    })

    useEffect(() => {
        if (response) {
            revalidateResponse(response)
        }
    }, [startedUploadingsCount])

    const isAnyAlbumBeingUploaded = !!response?.flatMap(place => place.dates ?? []).some(date => (date.album?.uploadingStart && date.album?.uploadingProgress) || isBeingUploaded(date))

    useEffect(() => {
        if (!isAnyAlbumBeingUploaded) {
            return
        }

        const interval = setInterval(() => revalidateResponse(response), ALBUM_UPLOADING_REFETCH_INTERVAL_SECONDS * 1000)
        return () => clearInterval(interval)
    }, [isAnyAlbumBeingUploaded])

    return {
        places: response === null ? null : response,
        createPermanentPlace: (name: string, address: string) => createPermanentPlace(name, address).then(revalidateResponse),
        removePermanentPlace: (placeId: string) => removePermanentPlace(placeId).then(revalidateResponse)
    }
}
