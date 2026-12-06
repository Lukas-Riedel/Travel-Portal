import { listAirports } from "../clients/coreClient.ts"
import type { Airport } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const airportsQuery = (): QueryDefinition<Airport[]> => ({
    queryKey: ["listAirports"],
    queryFn: listAirports
})
