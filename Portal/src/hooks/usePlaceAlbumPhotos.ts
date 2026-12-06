import { useEffect, useState } from "react"

import { listPlaceAlbumPhotos } from "../clients/coreClient.ts"
import type { UsePlaceAlbumPhotosResult } from "../types/UsePlaceAlbumPhotosResult.ts"

export const usePlaceAlbumPhotos = (placeId?: string, albumId?: string): UsePlaceAlbumPhotosResult => {
    const [response, setResponse] = useState<UsePlaceAlbumPhotosResult>(null)

    useEffect(() => {
        if (!placeId || !albumId) {
            setResponse(null)
            return
        }

        let cancelled = false
        listPlaceAlbumPhotos(placeId, albumId)
            .then(photos => {
                if (!cancelled) {
                    setResponse(photos)
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setResponse(null)
                }
            })

        return () => {
            cancelled = true
        }
    }, [placeId, albumId])

    return response
}
