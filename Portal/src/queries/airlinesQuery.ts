import { listAirlines } from "../clients/coreClient.ts"
import type { Airline } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const airlinesQuery = (): QueryDefinition<Airline[]> => ({
    queryKey: ["listAirlines"],
    queryFn: listAirlines
})
