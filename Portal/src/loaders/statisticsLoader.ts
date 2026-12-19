import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { statisticsQuery } from "../queries/statisticsQuery.ts"
import { yearsQuery } from "../queries/yearsQuery.ts"
import { UserRole, YearIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const statistics = statisticsQuery()
    const years = yearsQuery({ include: [YearIncludedEntity.Statistics] })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [statisticsResult, yearsResult] = await Promise.all([
            hasRole(roles, UserRole.StatisticsRead) ? statistics.queryFn() : undefined,
            hasRole(roles, UserRole.YearRead) ? years.queryFn() : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(statistics.queryKey)]: statisticsResult ?? null,
                [getQueryDataKey(years.queryKey)]: yearsResult ?? null
            }
        }
    })
}
