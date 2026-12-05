import { getPlace } from "../clients/coreClient.ts"
import type { Place } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const placeQuery = (placeId?: string, nearbyPlaces?: number): QueryDefinition<Place> => ({
    queryKey: ["getPlace", placeId, `${nearbyPlaces}`],
    queryFn: () => getPlace(placeId!, nearbyPlaces)
})
