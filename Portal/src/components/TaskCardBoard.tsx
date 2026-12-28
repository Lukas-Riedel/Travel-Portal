import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Minus, Plus } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import type { Trip } from "../types/CoreSwaggerTypes.ts"
import { type Task, TaskPriority } from "../types/CoreSwaggerTypes.ts"
import { cn } from "../utils/formattingUtils.ts"
import { isTodayOrFutureDay } from "../utils/timeUtils.ts"
import CardGrid from "./CardGrid.tsx"
import TaskCard from "./TaskCard.tsx"

type TaskTitleAndDescriptionUpdater = (taskId: string, newTitle: string, newDescription?: string) => Promise<Task>
type TaskPriorityUpdater = (taskId: string, newPriority: TaskPriority) => Promise<Task>
type TaskRemover = (taskId: string) => Promise<void>
type TaskCreator = (tripId: string, title: string, priority: TaskPriority, deadline: number, notificationInterval?: number, description?: string) => Promise<Task>

type WithTripId<F> = F extends (...args: infer A) => infer R ? (tripId: string, ...args: A) => R : never

interface TaskCardBoardWithTripsProps {
    tasks: { task: Task, trip: Trip }[] | null
    onTaskCreated?: TaskCreator
    availableTrips?: Trip[]
    onTaskTitleAndDescriptionUpdated?: WithTripId<TaskTitleAndDescriptionUpdater>
    onTaskPriorityUpdated?: WithTripId<TaskPriorityUpdater>
    onTaskRemoved?: WithTripId<TaskRemover>
}

interface TaskCardBoardTasksProps {
    tasks: Task[]
    onTaskCreated?: TaskCreator
    availableTrips?: Trip[]
    onTaskTitleAndDescriptionUpdated?: TaskTitleAndDescriptionUpdater
    onTaskPriorityUpdated?: TaskPriorityUpdater
    onTaskRemoved?: TaskRemover
}

const PRIORITY_THEME: Record<TaskPriority, { color: string; icon: React.ComponentType<{ className?: string, size?: number }> }> = {
    [TaskPriority.Highest]: { color: "text-red-600", icon: ArrowUp },
    [TaskPriority.High]: { color: "text-orange-500", icon: ChevronUp },
    [TaskPriority.Medium]: { color: "text-amber-500", icon: Minus },
    [TaskPriority.Low]: { color: "text-blue-500", icon: ChevronDown },
    [TaskPriority.Lowest]: { color: "text-green-400", icon: ArrowDown },
}

const PRIORITY_ORDER: TaskPriority[] = [
    TaskPriority.Highest,
    TaskPriority.High,
    TaskPriority.Medium,
    TaskPriority.Low,
    TaskPriority.Lowest
]

const toTaskWithOptionalTrip = (item: Task | { task: Task, trip: Trip }): { task: Task, trip?: Trip } => "task" in item ? item : { task: item }

export default function TaskCardBoard(props: TaskCardBoardWithTripsProps): React.ReactElement
export default function TaskCardBoard(props: TaskCardBoardTasksProps): React.ReactElement
export default function TaskCardBoard({ tasks, onTaskCreated, availableTrips, onTaskTitleAndDescriptionUpdated, onTaskPriorityUpdated, onTaskRemoved }: TaskCardBoardWithTripsProps | TaskCardBoardTasksProps) {
    const { t } = useTranslation()
    const { showCreateTripTaskToast } = usePredefinedUserInput()
    const [draggedTask, setDraggedTask] = useState<{ task: Task, trip?: Trip } | null>(null)
    const [dragOverPriority, setDragOverPriority] = useState<TaskPriority | null>(null)

    const onTaskPriorityUpdatedImpl = (trip: Trip | undefined, taskId: string, newPriority: TaskPriority) => trip
        ? (onTaskPriorityUpdated as WithTripId<TaskPriorityUpdater>)(trip.id, taskId, newPriority)
        : (onTaskPriorityUpdated as TaskPriorityUpdater)(taskId, newPriority)

    const handleTaskCreated = (taskPriority: TaskPriority) => {
        if (onTaskCreated) {
            showCreateTripTaskToast(availableTrips ?? [], taskPriority, (tripId, title, priority, deadline, notificationInterval, description) => {
                if (!isTodayOrFutureDay(deadline)) {
                    return Promise.reject("Deadline must be in the future.")
                }

                return onTaskCreated(tripId, title, priority, deadline.getTime() / 1000, notificationInterval, description)
            })
        }
    }

    const handleDragEnded = () => {
        setDraggedTask(null)
        setDragOverPriority(null)
    }

    const handleDropped = (priority: TaskPriority) => {
        if (draggedTask?.task.id && draggedTask.task.priority !== priority) {
            toast.promise(onTaskPriorityUpdatedImpl(draggedTask.trip, draggedTask.task.id, priority), {
                loading: t("general.prompt.loading"),
                success: t("task.prompt.update.priority.confirmed"),
                error: t("task.prompt.update.priority.failed")
            })
        }

        handleDragEnded()
    }

    const sortedTasks = (tasks ?? []).map(toTaskWithOptionalTrip).sort((a, b) => {
        if (!a.task.deadline) {
            return 1
        }
        if (!b.task.deadline) {
            return -1
        }
        return new Date(a.task.deadline).getTime() - new Date(b.task.deadline).getTime()
    })

    const groups = Object.groupBy(sortedTasks, item => item.task.priority)

    return (
        <div
            className="grid grid-cols-1 md:grid-cols-5 gap-4 text-sm w-full my-6">
            {PRIORITY_ORDER.map(priority => {
                const priorityTasks = groups[priority] ?? []
                const { color, icon: Icon } = PRIORITY_THEME[priority]
                return (
                    <div
                        key={priority}
                        className={cn("flex flex-col rounded-xl", dragOverPriority === priority && "bg-blue-50 dark:bg-gray-800/50 ring-2 ring-blue-300")}
                        onDragOver={draggedTask ? (event => {
                            event.preventDefault()
                            setDragOverPriority(priority)
                        }) : undefined}
                        onDragLeave={event => {
                            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                                setDragOverPriority(null)
                            }
                        }}
                        onDrop={draggedTask ? (event => {
                            event.preventDefault()
                            handleDropped(priority)
                        }) : undefined}>
                        <div className="flex items-center gap-2 px-1 mb-3">
                            <Icon
                                className={color}
                                size={22}
                            />
                            <h2 className="text-base font-bold text-gray-800 dark:text-gray-200">
                                {t(`task.priority.${priority}`)}
                            </h2>
                            <span className="ml-auto text-xs bg-gray-200/60 dark:bg-gray-800 text-gray-600 dark:text-gray-400 font-medium px-2 py-0.5 rounded-full">
                                {priorityTasks.length}
                            </span>
                            {onTaskCreated && (
                                <button
                                    onClick={() => handleTaskCreated(priority)}
                                    className="btn-ghost-success">
                                    <Plus size={16} />
                                </button>
                            )}
                        </div>
                        <CardGrid
                            rowSize={1}
                            limit={3}
                            className="mb-6">
                            {priorityTasks.map(({ task, trip }) => (
                                <div
                                    key={task.id ?? `${trip?.id}:${task.description}:${task.deadline}`}
                                    draggable={!!(task.id && onTaskPriorityUpdated)}
                                    onDragStart={event => {
                                        event.dataTransfer.effectAllowed = "move"
                                        event.dataTransfer.setData("text/plain", task.id ?? "")
                                        setDraggedTask({ task, trip })
                                    }}
                                    onDragEnd={handleDragEnded}
                                    className={cn(task.id && onTaskPriorityUpdated && "cursor-grab active:cursor-grabbing", draggedTask?.task === task && "opacity-50")}>
                                    <TaskCard
                                        task={task}
                                        trip={trip}
                                        onTaskTitleAndDescriptionUpdated={task.id && onTaskTitleAndDescriptionUpdated ? ((taskId, newTitle, newDescription) => trip
                                            ? (onTaskTitleAndDescriptionUpdated as WithTripId<TaskTitleAndDescriptionUpdater>)(trip.id, taskId, newTitle, newDescription)
                                            : (onTaskTitleAndDescriptionUpdated as TaskTitleAndDescriptionUpdater)(taskId, newTitle, newDescription)) : undefined}
                                        onTaskPriorityUpdated={task.id && onTaskPriorityUpdated ? ((taskId, newPriority) => onTaskPriorityUpdatedImpl(trip, taskId, newPriority)) : undefined}
                                        onTaskRemoved={task.id && onTaskRemoved ? ((taskId) => trip
                                            ? (onTaskRemoved as WithTripId<TaskRemover>)(trip.id, taskId)
                                            : (onTaskRemoved as TaskRemover)(taskId)) : undefined} />
                                </div>
                            ))}
                        </CardGrid>
                    </div>
                )
            })}
        </div>
    )
}
