import { removeTrip } from "../clients/coreClient.ts"
import { candidateTripsQuery } from "../queries/candidateTripsQuery.ts"
import type { TripIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { UseCandidateTripsResult } from "../types/UseCandidateTripsResult.ts"
import { useQuery } from "./useQuery.ts"

interface UseCandidateTripsProps {
    include?: TripIncludedEntity[]
}

export const useCandidateTrips = ({ include }: UseCandidateTripsProps = {}): UseCandidateTripsResult => {
    const { response, revalidateResponse } = useQuery({
        ...candidateTripsQuery({ include }),
    })

    return {
        trips: response === null ? null : response,
        removeTrip: (tripId: string) => removeTrip(tripId).then(revalidateResponse)
    }
}
