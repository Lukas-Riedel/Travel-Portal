import { getTrip } from "../clients/coreClient.ts"
import type { Trip } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const tripQuery = (tripId?: string): QueryDefinition<Trip> => ({
    queryKey: ["getTrip", tripId ?? ""],
    queryFn: () => getTrip(tripId!)
})
