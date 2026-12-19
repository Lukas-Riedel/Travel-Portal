import { Plus } from "lucide-react"

import FloatingButton from "../components/FloatingButton.tsx"
import VoucherCardGrid from "../components/VoucherCardGrid.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { useVouchers } from "../hooks/useVouchers.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getNoonTimestamp, isTodayOrFutureDay } from "../utils/timeUtils.ts"

export { loader } from "../loaders/adminVouchersLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.vouchers" } as const }

export default function AdminVouchersPage() {
    const { hasRole } = useAuth()
    const { showCreateVoucherToast } = usePredefinedUserInput()

    const { vouchers, createVoucher, updateVoucherValue, removeVoucher } = useVouchers()

    const handleVoucherCreated = () => {
        showCreateVoucherToast((code, issuer, value, currency, expiration) => {
            if (!expiration) {
                return createVoucher(code, issuer, value, currency, undefined)
            }

            if (!isTodayOrFutureDay(expiration)) {
                return Promise.reject("Expiration must be in the future.")
            }

            return createVoucher(code, issuer, value, currency, getNoonTimestamp(expiration))
        })
    }

    return hasRole(UserRole.VoucherEdit) && (
        <>
            <VoucherCardGrid
                rowSize={4}
                vouchers={vouchers}
                onVoucherValueUpdated={updateVoucherValue}
                onVoucherRemoved={removeVoucher} />
            <FloatingButton
                icon={Plus}
                onClick={handleVoucherCreated} />
        </>
    )
}
