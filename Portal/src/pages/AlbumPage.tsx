import { useParams } from "react-router-dom"

import AlbumPhotoTileGrid from "../components/AlbumPhotoTileGrid.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useEvents } from "../hooks/useEvents.ts"
import { usePlace } from "../hooks/usePlace.ts"
import { usePlaceAlbumPhotos } from "../hooks/usePlaceAlbumPhotos.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getPlaceDateByAlbumId } from "../utils/placeUtils.ts"

export { loader } from "../loaders/albumLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Entity, queryKey: ["getPlace", "$placeId"], nameField: "name" } as const }

export default function AlbumPage() {
    const { placeId, albumId } = useParams()
    const { hasRole } = useAuth()
    const { publishPhotoReplacingTriggeredEvent } = useEvents()

    const { place, refreshPlaceAlbum } = usePlace(placeId)
    const photos = usePlaceAlbumPhotos(placeId, albumId)

    const date = albumId && place ? getPlaceDateByAlbumId(place, albumId) : undefined

    return hasRole(UserRole.PlaceAlbumRead) && (
        <AlbumPhotoTileGrid
            place={place}
            album={date?.album ?? null}
            photos={photos}
            onPhotoReplaced={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotoReplacingTriggeredEvent : undefined}
            onMainPhotoUpdated={hasRole(UserRole.PlaceAlbumEdit) ? refreshPlaceAlbum : undefined} />
    )
}
