import { Download } from "lucide-react"
import { QRCodeCanvas } from "qrcode.react"
import { useRef } from "react"
import { useTranslation } from "react-i18next"

import ExpenseSummary from "../components/ExpenseSummary.tsx"
import NoDebtsContent from "../components/NoDebtsContent.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useConfiguration } from "../contexts/ConfigContext.tsx"
import { useDebts } from "../hooks/useDebts.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getSpaydPayload } from "../utils/paymentUtils.ts"

export { loader } from "../loaders/debtsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.label.debts" } as const }

export default function DebtsPage() {
    const { t } = useTranslation()
    const { hasRole, userId, username } = useAuth()
    const { configuration } = useConfiguration()
    const { debts } = useDebts()
    const qrCodeRef = useRef<HTMLCanvasElement>(null)

    const ownDebts = (debts ?? []).filter(debt => debt.debtor.id === userId)
    const total = ownDebts.reduce((sum, debt) => sum + debt.expense.mainCurrencyValue, 0)
    const account = configuration?.expensify?.account
    const currency = configuration?.expensify?.mainCurrency

    const handleQrCodeDownloaded = () => {
        const link = document.createElement("a")
        link.href = qrCodeRef.current?.toDataURL("image/png") ?? ""
        link.download = "QR-Payment.png"
        link.click()
    }

    return hasRole(UserRole.TripExpenseDebtRead) && debts && (
        <div className="w-full rounded-xl my-4 space-y-4">
            {ownDebts.length > 0 ? (
                <>
                    <ExpenseSummary
                        expenses={ownDebts.map(debt => debt.expense)}
                        detailedViewDefault={true} />
                    {account && currency && total > 0 && (
                        <div className="flex flex-col items-center gap-2">
                            <QRCodeCanvas
                                ref={qrCodeRef}
                                value={getSpaydPayload(account, total, currency, username ?? "")}
                                size={256}
                                marginSize={2} />
                            <button
                                className="btn-chip flex items-center gap-1"
                                onClick={handleQrCodeDownloaded}>
                                <Download size={16} />
                                {t("debt.label.download")}
                            </button>
                        </div>
                    )}
                </>
            ) : (
                <NoDebtsContent />
            )}
        </div>
    )
}
