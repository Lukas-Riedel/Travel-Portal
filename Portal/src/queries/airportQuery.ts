import { getAirport } from "../clients/coreClient.ts"
import type { Airport } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const airportQuery = (airportId?: string): QueryDefinition<Airport> => ({
    queryKey: ["getAirport", airportId],
    queryFn: () => getAirport(airportId!)
})
