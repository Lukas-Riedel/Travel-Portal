import { listSubscriptions } from "../clients/coreClient.ts"
import type { Subscription } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const subscriptionsQuery = (): QueryDefinition<Subscription[]> => ({
    queryKey: ["listSubscriptions"],
    queryFn: listSubscriptions
})
