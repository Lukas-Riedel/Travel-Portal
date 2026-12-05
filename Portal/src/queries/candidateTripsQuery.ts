import { listCandidateTrips } from "../clients/coreClient.ts"
import type { Trip, TripIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

interface CandidateTripsQueryProps {
    include?: TripIncludedEntity[]
}

export const candidateTripsQuery = ({ include }: CandidateTripsQueryProps = {}): QueryDefinition<Trip[]> => ({
    queryKey: ["listCandidateTrips", ...(include ?? [])],
    queryFn: () => listCandidateTrips({ include })
})
