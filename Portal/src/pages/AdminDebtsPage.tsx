import { useTranslation } from "react-i18next"

import ExpenseSummary from "../components/ExpenseSummary.tsx"
import NoDebtsContent from "../components/NoDebtsContent.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useConfiguration } from "../contexts/ConfigContext.tsx"
import { useDebts } from "../hooks/useDebts.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { type User, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { Debt } from "../types/Debt.ts"
import { PageTitleType } from "../types/PageTitleType.ts"

export { loader } from "../loaders/adminDebtsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.debts" } as const }

export default function AdminDebtsPage() {
    const { t } = useTranslation()
    const { hasRole } = useAuth()
    const { configuration } = useConfiguration()
    const { showSettleDebtsToast } = usePredefinedUserInput()
    const { debts, removeDebt, removeDebts } = useDebts()

    const groupDebtsByDebtor = (debts: Debt[]): Map<string, { debtor: User, debts: Debt[] }> =>
        debts.reduce((groups, debt) => {
            const group = groups.get(debt.debtor.id) ?? { debtor: debt.debtor, debts: [] }
            group.debts.push(debt)
            return groups.set(debt.debtor.id, group)
        }, new Map<string, { debtor: User, debts: Debt[] }>())

    const debtorGroups = [...groupDebtsByDebtor(debts ?? []).values()].sort((a, b) => a.debtor.name.localeCompare(b.debtor.name))

    return hasRole(UserRole.TripExpenseDebtEdit) && debts && (
        <div className="w-full rounded-xl my-4 space-y-8">
            {debtorGroups.length > 0 ? debtorGroups.map(({ debtor, debts: debtorDebts }) => (
                <div key={debtor.id}>
                    <div className="flex items-center justify-between p-3">
                        <h2 className="font-semibold">
                            {`${debtor.name} - ${debtorDebts.reduce((sum, debt) => sum + debt.expense.mainCurrencyValue, 0).toFixed(0)} ${configuration?.expensify?.mainCurrency ?? ""}`}
                        </h2>
                        <button
                            className="btn-chip"
                            onClick={() => showSettleDebtsToast(() => removeDebts(debtorDebts))}>
                            {t("debt.label.settle")}
                        </button>
                    </div>
                    <ExpenseSummary
                        expenses={debtorDebts.map(debt => debt.expense)}
                        detailedViewDefault={true}
                        onExpenseRemoved={expenseId => removeDebt(debtorDebts.find(debt => debt.expense.id === expenseId)!)} />
                </div>
            )) : (
                <NoDebtsContent />
            )}
        </div>
    )
}
