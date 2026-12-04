import { listRegularPlaces } from "../clients/coreClient.ts"
import type { Place, PlaceIncludedEntity, PlaceSortingStrategy } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"
import { ONE_HOUR_SECONDS } from "../utils/timeUtils.ts"

const RESPONSE_VALIDITY_SECONDS = ONE_HOUR_SECONDS

interface RegularPlacesQueryProps {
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

export const regularPlacesQuery = ({ tripId, categoryId, labelId, year, albumId, photoId, minStart, maxEnd, maxQuality, nearbyPlaces, limit, include, sort }: RegularPlacesQueryProps = {}): QueryDefinition<Place[]> => ({
    queryKey: ["listRegularPlaces", tripId, categoryId, labelId, `${year}`, albumId, photoId, `${minStart != null ? minStart - (minStart % RESPONSE_VALIDITY_SECONDS) : ""}`, `${maxEnd != null ? maxEnd - (maxEnd % RESPONSE_VALIDITY_SECONDS) : ""}`, `${maxQuality ?? ""}`, `${nearbyPlaces}`, `${limit}`, ...(include ?? []), sort ?? ""],
    queryFn: () => listRegularPlaces({ tripId, categoryId, labelId, year, albumId, photoId, minStart, maxEnd, maxQuality, nearbyPlaces, limit, include, sort })
})
