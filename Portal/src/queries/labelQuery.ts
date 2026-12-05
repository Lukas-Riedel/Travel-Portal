import { getLabel } from "../clients/coreClient.ts"
import type { Label } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const labelQuery = (labelId?: string): QueryDefinition<Label> => ({
    queryKey: ["getLabel", labelId],
    queryFn: () => getLabel(labelId!)
})
