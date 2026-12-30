import { removeTripExpenseDebtor } from "../clients/coreClient.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { type Trip, TripIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { Debt } from "../types/Debt.ts"
import type { UseDebtsResult } from "../types/UseDebtsResult.ts"
import { useQuery } from "./useQuery.ts"

export const useDebts = (): UseDebtsResult => {
    const { response, revalidateResponse } = useQuery({
        ...regularTripsQuery({ include: [TripIncludedEntity.Expenses] }),
    })

    const getDebts = (trips: Trip[]): Debt[] =>
        trips.flatMap(trip => (trip.expenses ?? []).flatMap(expense => (expense.debtors ?? []).map(debtor => ({ trip, expense, debtor }))))

    const removeDebts = (debts: Debt[]) => Promise.all(debts.map(debt => removeTripExpenseDebtor(debt.trip.id, debt.expense.id, debt.debtor.id)))
        .then(() => revalidateResponse(undefined))

    return {
        debts: response ? getDebts(response) : null,
        removeDebt: (debt: Debt) => removeDebts([debt]),
        removeDebts
    }
}
