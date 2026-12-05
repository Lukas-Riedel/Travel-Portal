import { listVouchers } from "../clients/coreClient.ts"
import type { Voucher } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const vouchersQuery = (): QueryDefinition<Voucher[]> => ({
    queryKey: ["listVouchers"],
    queryFn: listVouchers
})
