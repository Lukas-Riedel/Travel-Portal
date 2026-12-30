import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const trips = regularTripsQuery({ include: [TripIncludedEntity.Expenses] })

    return withAccessToken(context.authSession?.accessToken, async () => ({
        queries: {
            [getQueryDataKey(trips.queryKey)]: hasRole(roles, UserRole.TripRead) && hasRole(roles, UserRole.TripExpenseRead) ? await trips.queryFn() : null
        }
    }))
}
