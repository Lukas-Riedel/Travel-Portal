import { listStatistics } from "../clients/coreClient.ts"
import type { Statistics } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const statisticsQuery = (): QueryDefinition<Statistics[]> => ({
    queryKey: ["listStatistics"],
    queryFn: listStatistics
})
