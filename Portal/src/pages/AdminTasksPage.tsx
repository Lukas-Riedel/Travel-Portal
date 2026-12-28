import { Funnel } from "lucide-react"
import { useState } from "react"

import FloatingButton from "../components/FloatingButton.tsx"
import TaskCardBoard from "../components/TaskCardBoard.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { useRegularTrips } from "../hooks/useRegularTrips.ts"
import { TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getCurrentTimestamp } from "../utils/timeUtils.ts"

export { loader } from "../loaders/adminTasksLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.tasks" } as const }

export default function AdminTasksPage() {
    const { hasRole } = useAuth()
    const { showFilterTripTasksToast } = usePredefinedUserInput()
    const [selectedTripId, setSelectedTripId] = useState<string>()

    const { trips, createTripTask, removeTripTask, updateTripTaskTitle, updateTripTaskPriority } = useRegularTrips({ include: [TripIncludedEntity.Tasks] })

    const tripsWithTasks = trips?.filter(trip => trip.tasks?.some(task => task.actionable)) ?? null
    const tasksWithTrips = tripsWithTasks?.filter(trip => !selectedTripId || trip.id === selectedTripId).flatMap(trip => (trip.tasks ?? []).filter(task => task.actionable).map(task => ({ task, trip }))) ?? null

    return hasRole(UserRole.TripTaskEdit) && (
        <>
            <TaskCardBoard
                tasks={tasksWithTrips}
                availableTrips={(trips ?? []).filter(trip => (trip.end ?? 0) > getCurrentTimestamp())}
                onTaskCreated={createTripTask}
                onTaskTitleAndDescriptionUpdated={updateTripTaskTitle}
                onTaskPriorityUpdated={updateTripTaskPriority}
                onTaskRemoved={removeTripTask} />
            <FloatingButton
                icon={Funnel}
                active={!!selectedTripId}
                onClick={() => showFilterTripTasksToast(tripsWithTasks ?? [], selectedTripId, async tripId => setSelectedTripId(tripId))} />
        </>
    )
}
