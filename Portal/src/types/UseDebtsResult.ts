import type { Debt } from "./Debt.ts"

export interface UseDebtsResult {
    debts: Debt[] | null
    removeDebt: (debt: Debt) => Promise<void>
    removeDebts: (debts: Debt[]) => Promise<void>
}
