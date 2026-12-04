import { listRegularTrips } from "../clients/coreClient.ts"
import type { Trip, TripIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

interface RegularTripsQueryProps {
    year?: number
    include?: TripIncludedEntity[]
}

export const regularTripsQuery = ({ year, include }: RegularTripsQueryProps = {}): QueryDefinition<Trip[]> => ({
    queryKey: ["listRegularTrips", `${year}`, ...(include ?? [])],
    queryFn: () => listRegularTrips({ year, include })
})
