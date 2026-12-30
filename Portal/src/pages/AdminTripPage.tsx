import ExpenseSummary from "../components/ExpenseSummary.tsx"
import NoteGroupCardGrid from "../components/NoteGroupCardGrid.tsx"
import TaskCardBoard from "../components/TaskCardBoard.tsx"
import TripSummary from "../components/TripSummary.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useDebtorCandidates } from "../hooks/useDebtorCandidates.ts"
import { useEvents } from "../hooks/useEvents.ts"
import { useLastSeenBridgeXDevice } from "../hooks/useLastSeenBridgeXDevice.ts"
import { useOnlineAgents } from "../hooks/useOnlineAgents.ts"
import { useRegularPlaces } from "../hooks/useRegularPlaces.ts"
import { useSubscriptions } from "../hooks/useSubscriptions.ts"
import { useUpcomingOrCurrentTrip } from "../hooks/useUpcomingOrCurrentTrip.ts"
import { useVouchers } from "../hooks/useVouchers.ts"
import { PlaceIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"

export { loader } from "../loaders/adminTripLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.trip" } as const }

export default function AdminTripPage() {
    const { hasRole } = useAuth()
    const { publishPhotosUploadingTriggeredEvent } = useEvents()

    const { trip: upcomingOrCurrentTrip, createTripNote, removeTripNote, createTripExpense, updateTripNoteContent,
        updateTripExpenseDescription, updateTripExpenseValue, removeTripExpense,
        updateTripTaskTitle, updateTripTaskPriority, removeTripTask, createTripTask } = useUpcomingOrCurrentTrip()
    const { places: tripPlaces } = useRegularPlaces({ tripId: upcomingOrCurrentTrip?.id, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes] })
    const lastSeenBridgeXDevice = useLastSeenBridgeXDevice()
    const onlineAgents = useOnlineAgents()
    const { subscriptions } = useSubscriptions()
    const { vouchers, updateVoucherValue, removeVoucher } = useVouchers()
    const { debtorCandidates } = useDebtorCandidates()

    const upcomingOrCurrentTripTasks = upcomingOrCurrentTrip?.tasks?.filter(task => task.actionable) ?? []

    return hasRole(UserRole.TripRead) && hasRole(UserRole.PortalFutureRead) && (
        <>
            <TripSummary
                trip={upcomingOrCurrentTrip}
                places={tripPlaces}
                onlineAgents={onlineAgents}
                lastSeenBridgeXDevice={lastSeenBridgeXDevice}
                displayWarnings={hasRole(UserRole.PortalWarningRead)}
                displayDeviceData={hasRole(UserRole.PortalFutureRead)}
                onNoteAdded={hasRole(UserRole.TripNoteEdit) ? createTripNote : undefined}
                onNoteRemoved={hasRole(UserRole.TripNoteEdit) ? removeTripNote : undefined}
                onPhotosAdded={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotosUploadingTriggeredEvent : undefined} />
            {hasRole(UserRole.TripNoteRead) && (
                <NoteGroupCardGrid
                    rowSize={3}
                    notes={upcomingOrCurrentTrip ? (upcomingOrCurrentTrip.notes ?? []) : null}
                    onNoteCreated={createTripNote}
                    onNoteContentUpdated={updateTripNoteContent}
                    onNoteRemoved={removeTripNote} />
            )}
            {hasRole(UserRole.TripExpenseRead) && (
                <ExpenseSummary
                    expenses={upcomingOrCurrentTrip ? (upcomingOrCurrentTrip.expenses ?? []) : null}
                    subscriptions={subscriptions}
                    vouchers={vouchers}
                    debtorCandidates={debtorCandidates}
                    onExpenseCreated={hasRole(UserRole.TripExpenseEdit) ? createTripExpense : undefined}
                    onExpenseDescriptionUpdated={hasRole(UserRole.TripExpenseEdit) ? updateTripExpenseDescription : undefined}
                    onExpenseValueUpdated={hasRole(UserRole.TripExpenseEdit) ? updateTripExpenseValue : undefined}
                    onExpenseRemoved={hasRole(UserRole.TripExpenseEdit) ? removeTripExpense : undefined}
                    onVoucherValueUpdated={hasRole(UserRole.VoucherEdit) ? updateVoucherValue : undefined}
                    onVoucherRemoved={hasRole(UserRole.VoucherEdit) ? removeVoucher : undefined} />
            )}
            {hasRole(UserRole.TripTaskRead) && upcomingOrCurrentTrip && (
                <TaskCardBoard
                    tasks={upcomingOrCurrentTripTasks}
                    availableTrips={[upcomingOrCurrentTrip]}
                    onTaskCreated={hasRole(UserRole.TripTaskEdit) ? createTripTask : undefined}
                    onTaskTitleAndDescriptionUpdated={hasRole(UserRole.TripTaskEdit) ? ((taskId, title, description) => updateTripTaskTitle(upcomingOrCurrentTrip.id, taskId, title, description)) : undefined}
                    onTaskPriorityUpdated={hasRole(UserRole.TripTaskEdit) ? ((taskId, priority) => updateTripTaskPriority(upcomingOrCurrentTrip.id, taskId, priority)) : undefined}
                    onTaskRemoved={hasRole(UserRole.TripTaskEdit) ? ((taskId) => removeTripTask(upcomingOrCurrentTrip.id, taskId)) : undefined} />
            )}
        </>
    )
}
