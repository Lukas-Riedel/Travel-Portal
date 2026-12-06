import { listTimeTrackingEvents } from "../clients/coreClient.ts"
import type { TimeTrackingEvent, TimeTrackingEventType } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const timeTrackingEventsQuery = (type: TimeTrackingEventType): QueryDefinition<TimeTrackingEvent[]> => ({
    queryKey: ["listTimeTrackingEvents", type],
    queryFn: () => listTimeTrackingEvents({ type })
})
