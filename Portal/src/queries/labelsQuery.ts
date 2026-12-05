import { listLabels } from "../clients/coreClient.ts"
import type { Label } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const labelsQuery = (): QueryDefinition<Label[]> => ({
    queryKey: ["listLabels"],
    queryFn: () => listLabels()
})
