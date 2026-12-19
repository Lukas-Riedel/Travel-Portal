import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { subscriptionsQuery } from "../queries/subscriptionsQuery.ts"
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
    const subscriptions = subscriptionsQuery()

    return withAccessToken(context.authSession?.accessToken, async () => {
        const subscriptionsResult = hasRole(roles, UserRole.SubscriptionRead) ? await subscriptions.queryFn() : undefined

        return {
            queries: {
                [getQueryDataKey(subscriptions.queryKey)]: subscriptionsResult ?? null
            }
        }
    })
}
