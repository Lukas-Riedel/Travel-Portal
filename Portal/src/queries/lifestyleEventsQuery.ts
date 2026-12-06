import { listLifestyleEvents } from "../clients/coreClient.ts"
import type { LifestyleEvent } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"
import { ONE_HOUR_SECONDS } from "../utils/timeUtils.ts"

const RESPONSE_VALIDITY_SECONDS = ONE_HOUR_SECONDS

export const lifestyleEventsQuery = (from: number): QueryDefinition<LifestyleEvent[]> => ({
    queryKey: ["listLifestyleEvents", `${from - (from % RESPONSE_VALIDITY_SECONDS)}`],
    queryFn: () => listLifestyleEvents({ from })
})
