import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { airlinesQuery } from "../queries/airlinesQuery.ts"
import { airportsQuery } from "../queries/airportsQuery.ts"
import { dataConsistencyIssuesQuery } from "../queries/dataConsistencyIssuesQuery.ts"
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
    const airlines = airlinesQuery()
    const airports = airportsQuery()
    const dataConsistencyIssues = dataConsistencyIssuesQuery()

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [airlinesResult, airportsResult, issuesResult] = await Promise.all([
            hasRole(roles, UserRole.AirlineRead) ? airlines.queryFn() : undefined,
            hasRole(roles, UserRole.AirportRead) ? airports.queryFn() : undefined,
            hasRole(roles, UserRole.MonitoringRead) ? dataConsistencyIssues.queryFn() : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(airlines.queryKey)]: airlinesResult ?? null,
                [getQueryDataKey(airports.queryKey)]: airportsResult ?? null,
                [getQueryDataKey(dataConsistencyIssues.queryKey)]: issuesResult ?? null
            }
        }
    })
}
