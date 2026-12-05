import { listCandidatePlaces } from "../clients/coreClient.ts"
import type { Place, PlaceIncludedEntity, PlaceSortingStrategy } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

interface CandidatePlacesQueryProps {
    tripId?: string
    categoryId?: string
    labelId?: string
    nearbyPlaces?: number
    include?: PlaceIncludedEntity[]
    sort?: PlaceSortingStrategy
}

export const candidatePlacesQuery = ({ tripId, categoryId, labelId, nearbyPlaces, include, sort }: CandidatePlacesQueryProps = {}): QueryDefinition<Place[]> => ({
    queryKey: ["listCandidatePlaces", tripId, categoryId, labelId, `${nearbyPlaces}`, ...(include ?? []), sort],
    queryFn: () => listCandidatePlaces({ tripId, categoryId, labelId, nearbyPlaces, include, sort })
})
