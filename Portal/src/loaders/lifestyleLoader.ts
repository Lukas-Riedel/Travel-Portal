import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { lifestyleEventsQuery } from "../queries/lifestyleEventsQuery.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"
import { getCurrentTimestamp, ONE_DAY_SECONDS } from "../utils/timeUtils.ts"

const MONITORED_PERIOD_DAYS = 30

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const events = lifestyleEventsQuery(getCurrentTimestamp() - MONITORED_PERIOD_DAYS * ONE_DAY_SECONDS)

    return withAccessToken(context.authSession?.accessToken, async () => ({
        queries: {
            [getQueryDataKey(events.queryKey)]: hasRole(roles, UserRole.LifestyleRead) ? await events.queryFn() : null
        }
    }))
}
