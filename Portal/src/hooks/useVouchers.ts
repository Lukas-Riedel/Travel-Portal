import { createVoucher, removeVoucher, updateVoucherValue } from "../clients/coreClient.ts"
import { vouchersQuery } from "../queries/vouchersQuery.ts"
import type { ExpenseCurrency } from "../types/CoreSwaggerTypes.ts"
import type { UseVouchersResult } from "../types/UseVouchersResult.ts"
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

interface UseVouchersProps {
    enabled?: boolean
}

export const useVouchers = ({ enabled }: UseVouchersProps = {}): UseVouchersResult => {
    const { response, refetchResponse } = useQuery({
        ...vouchersQuery(),
        staleTime: ONE_DAY_SECONDS * 1000,
        enabled
    })

    return {
        vouchers: response,
        createVoucher: (code: string, issuer: string, value: number, currency: ExpenseCurrency, expiration?: number) => createVoucher(code, issuer, value, currency, expiration).then(refetchResponse),
        updateVoucherValue: (voucherId: string, value: number) => updateVoucherValue(voucherId, value).then(refetchResponse),
        removeVoucher: (voucherId: string) => removeVoucher(voucherId).then(refetchResponse)
    }
}
