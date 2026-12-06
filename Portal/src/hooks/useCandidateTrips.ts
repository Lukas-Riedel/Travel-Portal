import { removeTrip } from "../clients/coreClient.ts"
import { candidateTripsQuery } from "../queries/candidateTripsQuery.ts"
import type { TripIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { UseCandidateTripsResult } from "../types/UseCandidateTripsResult.ts"
import { ONE_HOUR_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

interface UseCandidateTripsProps {
    include?: TripIncludedEntity[]
    enabled?: boolean
}

export const useCandidateTrips = ({ include, enabled }: UseCandidateTripsProps = {}): UseCandidateTripsResult => {
    const { response, refetchResponse } = useQuery({
        ...candidateTripsQuery({ include }),
        staleTime: ONE_HOUR_SECONDS * 1000,
        enabled
    })

    return {
        trips: response === null ? null : response,
        removeTrip: (tripId: string) => removeTrip(tripId).then(refetchResponse)
    }
}
