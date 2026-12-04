import { getAirline } from "../clients/coreClient.ts"
import type { Airline } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const airlineQuery = (airlineId?: string): QueryDefinition<Airline> => ({
    queryKey: ["getAirline", airlineId],
    queryFn: () => getAirline(airlineId!)
})
