import { listPlaceAlbumPhotos } from "../clients/coreClient.ts"
import type { Photo } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const placeAlbumPhotosQuery = (placeId?: string, albumId?: string): QueryDefinition<Photo[]> => ({
    queryKey: ["listPlaceAlbumPhotos", placeId, albumId],
    queryFn: () => listPlaceAlbumPhotos(placeId!, albumId!)
})
