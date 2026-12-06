import { createVoucher, removeVoucher, updateVoucherValue } from "../clients/coreClient.ts"
import { vouchersQuery } from "../queries/vouchersQuery.ts"
import type { ExpenseCurrency } from "../types/CoreSwaggerTypes.ts"
import type { UseVouchersResult } from "../types/UseVouchersResult.ts"
import { useQuery } from "./useQuery.ts"

export const useVouchers = (): UseVouchersResult => {
    const { response, revalidateResponse } = useQuery({
        ...vouchersQuery(),
    })

    return {
        vouchers: response,
        createVoucher: (code: string, issuer: string, value: number, currency: ExpenseCurrency, expiration?: number) => createVoucher(code, issuer, value, currency, expiration).then(revalidateResponse),
        updateVoucherValue: (voucherId: string, value: number) => updateVoucherValue(voucherId, value).then(revalidateResponse),
        removeVoucher: (voucherId: string) => removeVoucher(voucherId).then(revalidateResponse)
    }
}
