import { Plus } from "lucide-react"

import FloatingButton from "../components/FloatingButton.tsx"
import TaskCardBoard from "../components/TaskCardBoard.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { useRegularTrips } from "../hooks/useRegularTrips.ts"
import { TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getCurrentTimestamp, isTodayOrFutureDay } from "../utils/timeUtils.ts"

export { loader } from "../loaders/adminTasksLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.tasks" } as const }

export default function AdminTasksPage() {
    const { hasRole } = useAuth()
    const { showCreateTripTaskToast } = usePredefinedUserInput()

    const { trips, createTripTask, removeTripTask, updateTripTaskTitle, updateTripTaskPriority } = useRegularTrips({ include: [TripIncludedEntity.Tasks] })

    const tasksWithTrips = trips?.flatMap(trip => (trip.tasks ?? []).filter(task => task.actionable).map(task => ({ task, trip }))) ?? null

    const handleTaskCreated = () => {
        showCreateTripTaskToast((trips ?? []).filter(trip => (trip.end ?? 0) > getCurrentTimestamp()), (tripId, title, priority, deadline, notificationInterval, description) => {
            if (!isTodayOrFutureDay(deadline)) {
                return Promise.reject("Deadline must be in the future.")
            }

            return createTripTask(tripId, title, priority, deadline.getTime() / 1000, notificationInterval, description)
        })
    }

    return hasRole(UserRole.TripTaskEdit) && (
        <>
            <TaskCardBoard
                tasksWithTrips={tasksWithTrips}
                onTaskTitleAndDescriptionUpdated={updateTripTaskTitle}
                onTaskPriorityUpdated={updateTripTaskPriority}
                onTaskRemoved={removeTripTask} />
            <FloatingButton
                icon={Plus}
                onClick={handleTaskCreated} />
        </>
    )
}
