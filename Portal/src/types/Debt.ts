import type { Expense, Trip, User } from "./CoreSwaggerTypes.ts"

export interface Debt {
    trip: Trip
    expense: Expense
    debtor: User
}
