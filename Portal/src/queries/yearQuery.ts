import { getYear } from "../clients/coreClient.ts"
import type { Year } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const yearQuery = (year?: number): QueryDefinition<Year> => ({
    queryKey: ["getYear", `${year}`],
    queryFn: () => getYear(year!)
})
