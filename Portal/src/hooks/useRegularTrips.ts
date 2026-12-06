import {
    createTripTask,
    removeTripTask,
    updateTripTaskPriority,
    updateTripTaskTitle
} from "../clients/coreClient.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import type { TaskPriority, TripIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { UseRegularTripsResult } from "../types/UseRegularTripsResult.ts"
import { ONE_HOUR_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

interface UseRegularTripsProps {
    year?: number
    include?: TripIncludedEntity[]
    enabled?: boolean
}

export const useRegularTrips = ({ year, include, enabled }: UseRegularTripsProps = {}): UseRegularTripsResult => {
    const { response, refetchResponse } = useQuery({
        ...regularTripsQuery({ year, include }),
        staleTime: ONE_HOUR_SECONDS * 1000,
        enabled
    })

    return {
        trips: response === null ? null : response,
        createTripTask: (tripId: string, title: string, priority: TaskPriority, deadline: number, notificationInterval?: number, description?: string) => createTripTask(tripId, title, priority, deadline, notificationInterval, description).then(refetchResponse),
        removeTripTask: (tripId: string, taskId: string) => removeTripTask(tripId, taskId).then(refetchResponse),
        updateTripTaskTitle: (tripId: string, taskId: string, newTitle: string, newDescription?: string) => updateTripTaskTitle(tripId, taskId, newTitle, newDescription).then(refetchResponse),
        updateTripTaskPriority: (tripId: string, taskId: string, newPriority: TaskPriority) => updateTripTaskPriority(tripId, taskId, newPriority).then(refetchResponse)
    }
}
