import {
    createTripExpense,
    createTripExpenseDebtor,
    createTripHighlight,
    createTripNote,
    createTripTask,
    refreshTripHighlights,
    removeTrip,
    removeTripExpense,
    removeTripHighlight,
    removeTripNote,
    removeTripTask,
    replaceTrip,
    updateHighlightTier,
    updateTripExpenseDescription,
    updateTripExpenseValue,
    updateTripMainHighlight,
    updateTripName,
    updateTripNoteContent,
    updateTripStart,
    updateTripTaskPriority,
    updateTripTaskTitle
} from "../clients/coreClient.ts"
import { tripQuery } from "../queries/tripQuery.ts"
import type { ExpenseCurrency, ExpenseType, HighlightTier, TaskPriority } from "../types/CoreSwaggerTypes.ts"
import type { UseTripResult } from "../types/UseTripResult.ts"
import { useQuery } from "./useQuery.ts"

export const useTrip = (tripId?: string): UseTripResult => {
    const { response, revalidateResponse } = useQuery({
        ...tripQuery(tripId),
    })

    return {
        trip: response ?? null,
        removeTrip: () => removeTrip(tripId!),
        loadTrip: (candidateTripId: string) => replaceTrip(tripId!, candidateTripId).then(revalidateResponse),
        moveTrip: (start: number) => updateTripStart(tripId!, start).then(revalidateResponse),
        updateTripName: (name: string) => updateTripName(tripId!, name).then(revalidateResponse),
        createTripHighlight: (photoId: string, tier?: HighlightTier) => createTripHighlight(tripId!, photoId, tier).then(revalidateResponse),
        removeTripHighlight: (highlightId: string) => removeTripHighlight(tripId!, highlightId).then(revalidateResponse),
        updateTripMainHighlight: (highlightId: string) => updateTripMainHighlight(tripId!, highlightId).then(revalidateResponse),
        updateTripHighlightTier: (highlightId: string, tier: HighlightTier) =>
            updateHighlightTier(highlightId, tier).then(revalidateResponse),
        createTripExpense: (type: ExpenseType, description: string, value: number, currency: ExpenseCurrency, subscriptionId?: string, debtorIds?: string[]) => createTripExpense(tripId!, type, description, value, currency, subscriptionId)
            .then(async expense => {
                await Promise.all((debtorIds ?? []).map(debtorId => createTripExpenseDebtor(tripId!, expense.id, debtorId)))
                return expense
            })
            .then(revalidateResponse),
        removeTripExpense: (expenseId: string) => removeTripExpense(tripId!, expenseId).then(revalidateResponse),
        updateTripExpenseDescription: (expenseId: string, description: string) => updateTripExpenseDescription(tripId!, expenseId, description).then(revalidateResponse),
        updateTripExpenseValue: (expenseId: string, value: number, currency: ExpenseCurrency) => updateTripExpenseValue(tripId!, expenseId, value, currency).then(revalidateResponse),
        createTripTask: (tripId: string, title: string, priority: TaskPriority, deadline: number, notificationInterval?: number, description?: string) => createTripTask(tripId, title, priority, deadline, notificationInterval, description).then(revalidateResponse),
        updateTripTaskTitle: (tripId: string, taskId: string, title: string, description?: string) => updateTripTaskTitle(tripId, taskId, title, description).then(revalidateResponse),
        updateTripTaskPriority: (tripId: string, taskId: string, priority: TaskPriority) => updateTripTaskPriority(tripId, taskId, priority).then(revalidateResponse),
        removeTripTask: (tripId: string, taskId: string) => removeTripTask(tripId, taskId).then(revalidateResponse),
        createTripNote: (name: string) => createTripNote(tripId!, name).then(revalidateResponse),
        updateTripNoteContent: (noteId: string, content: string) => updateTripNoteContent(tripId!, noteId, content).then(revalidateResponse),
        removeTripNote: (noteId: string) => removeTripNote(tripId!, noteId).then(revalidateResponse),
        refreshTripHighlights: (count: number) => refreshTripHighlights(tripId!, count).then(revalidateResponse)
    }
}
