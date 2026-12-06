import { useEffect } from "react"

import {
    createPlaceHighlight,
    createPlaceLabel,
    createPlaceNote,
    getCoordinates,
    refreshPlaceAlbum,
    refreshPlaceHighlights,
    removePlaceHighlight,
    removePlaceLabel,
    removePlaceNote,
    removeRegularPlace,
    updateHighlightTier,
    updatePlaceAlbumsReviewed,
    updatePlaceCountry,
    updatePlaceExcerpt,
    updatePlaceLocation,
    updatePlaceMainHighlight,
    updatePlaceName,
    updatePlaceNoteContent
} from "../clients/coreClient.ts"
import { placeQuery } from "../queries/placeQuery.ts"
import type { HighlightTier } from "../types/CoreSwaggerTypes.ts"
import type { UsePlaceResult } from "../types/UsePlaceResult.ts"
import { useAlbumsBeingUploaded } from "./useAlbumsBeingUploaded.ts"
import { useQuery } from "./useQuery.ts"

const ALBUM_UPLOADING_REFETCH_INTERVAL_SECONDS = 5

export const usePlace = (placeId?: string, nearbyPlaces?: number): UsePlaceResult => {
    const { startedUploadingsCount, isBeingUploaded } = useAlbumsBeingUploaded()

    const { response, revalidateResponse } = useQuery({
        ...placeQuery(placeId, nearbyPlaces),
    })

    useEffect(() => {
        if (response) {
            revalidateResponse(response)
        }
    }, [startedUploadingsCount])

    const isAnyAlbumBeingUploaded = !!response?.dates?.some(date => (date.album?.uploadingStart && date.album?.uploadingProgress) || isBeingUploaded(date))

    useEffect(() => {
        if (!isAnyAlbumBeingUploaded) {
            return
        }

        const interval = setInterval(() => revalidateResponse(response), ALBUM_UPLOADING_REFETCH_INTERVAL_SECONDS * 1000)
        return () => clearInterval(interval)
    }, [isAnyAlbumBeingUploaded])

    return {
        place: response ?? null,
        updatePlaceName: (name: string) => updatePlaceName(placeId!, name).then(revalidateResponse),
        updatePlaceAddress: (address: string) => getCoordinates(address).then(coordinates => updatePlaceLocation(placeId!, coordinates.latitude, coordinates.longitude)).then(revalidateResponse),
        createPlaceHighlight: (photoId: string, tier?: HighlightTier) => createPlaceHighlight(placeId!, photoId, tier).then(revalidateResponse),
        removePlaceHighlight: (highlightId: string) => removePlaceHighlight(placeId!, highlightId).then(revalidateResponse),
        updatePlaceMainHighlight: (highlightId: string) => updatePlaceMainHighlight(placeId!, highlightId).then(revalidateResponse),
        updatePlaceHighlightTier: (highlightId: string, tier: HighlightTier) =>
            updateHighlightTier(highlightId, tier).then(revalidateResponse),
        createPlaceLabel: (name: string) => createPlaceLabel(placeId!, name).then(revalidateResponse),
        removePlaceLabel: (labelId: string) => removePlaceLabel(placeId!, labelId).then(revalidateResponse),
        updatePlaceExcerpt: (excerpt: string) => updatePlaceExcerpt(placeId!, excerpt).then(revalidateResponse),
        refreshPlaceExcerpt: () => updatePlaceExcerpt(placeId!, null).then(revalidateResponse),
        updatePlaceLocation: (latitude: number, longitude: number) => updatePlaceLocation(placeId!, latitude, longitude).then(revalidateResponse),
        updatePlaceAlbumsReviewed: () => Promise.all((response?.dates?.map(date => date.album)?.filter((album): album is NonNullable<typeof album> => album != null && !album.reviewed) ?? []).map(album => updatePlaceAlbumsReviewed(placeId!, album.id))).then(revalidateResponse),
        refreshPlaceAlbum: (albumId: string, mainPhotoPosition?: number, batchId?: string) => refreshPlaceAlbum(placeId!, albumId, { mainPhotoPosition, batchId }).then(revalidateResponse),
        createPlaceNote: (name: string) => createPlaceNote(placeId!, name).then(revalidateResponse),
        updatePlaceNoteContent: (noteId: string, content: string) => updatePlaceNoteContent(placeId!, noteId, content).then(revalidateResponse),
        removePlaceNote: (noteId: string) => removePlaceNote(placeId!, noteId).then(revalidateResponse),
        updatePlaceCountry: (country: string) => updatePlaceCountry(placeId!, country).then(revalidateResponse),
        refreshPlaceHighlights: (count: number) => refreshPlaceHighlights(placeId!, count).then(revalidateResponse),
        removePlace: () => removeRegularPlace(placeId!)
    }
}
