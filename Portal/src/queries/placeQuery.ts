import { getPlace } from "../clients/coreClient.ts"
import type { Place } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const placeQuery = (placeId?: string, nearbyPlaces?: number): QueryDefinition<Place> => ({
    queryKey: nearbyPlaces !== undefined ? ["getPlace", placeId, `${nearbyPlaces}`] : ["getPlace", placeId],
    queryFn: () => getPlace(placeId!, nearbyPlaces)
})
