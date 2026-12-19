import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { vouchersQuery } from "../queries/vouchersQuery.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const vouchers = vouchersQuery()

    return withAccessToken(context.authSession?.accessToken, async () => {
        const vouchersResult = hasRole(roles, UserRole.VoucherRead) ? await vouchers.queryFn() : undefined

        return {
            queries: {
                [getQueryDataKey(vouchers.queryKey)]: vouchersResult ?? null
            }
        }
    })
}
