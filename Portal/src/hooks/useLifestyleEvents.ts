import {
    createLifestyleEvent,
    removeLifestyleEvent,
    updateLifestyleEventContent
} from "../clients/coreClient.ts"
import { lifestyleEventsQuery } from "../queries/lifestyleEventsQuery.ts"
import type { LifestyleEventType } from "../types/CoreSwaggerTypes.ts"
import type { UseLifestyleEventsResult } from "../types/UseLifestyleEventsResult.ts"
import { useQuery } from "./useQuery.ts"

export const useLifestyleEvents = (from: number): UseLifestyleEventsResult => {
    const { response: events, revalidateResponse } = useQuery({
        ...lifestyleEventsQuery(from),
    })

    return {
        events,
        createLifestyleEvent: (type: LifestyleEventType, content: string, timestamp: number, calories?: number) =>
            createLifestyleEvent(type, content, timestamp, calories).then(revalidateResponse),
        updateLifestyleEventContent: (eventId: string, content: string) =>
            updateLifestyleEventContent(eventId, content).then(revalidateResponse),
        removeLifestyleEvent: (eventId: string) => removeLifestyleEvent(eventId).then(revalidateResponse)
    }
}
