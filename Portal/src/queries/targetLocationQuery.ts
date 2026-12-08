import { getCoordinates } from "../clients/coreClient.ts"
import type { Location } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

// The query key is intentionally independent of the address: the loader resolves the address on the server
// and the browser must not have to recompute it (it depends on the current time) to find the data.
export const targetLocationQuery = (address?: string): QueryDefinition<Location> => ({
    queryKey: ["getTargetLocation"],
    queryFn: () => getCoordinates(address!)
})
