import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { candidatePlacesQuery } from "../queries/candidatePlacesQuery.ts"
import { PlaceIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const candidatePlaces = candidatePlacesQuery({ include: [PlaceIncludedEntity.Categories] })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const candidatePlacesResult = hasRole(roles, UserRole.PlaceRead) ? await candidatePlaces.queryFn() : undefined

        return {
            queries: {
                [getQueryDataKey(candidatePlaces.queryKey)]: candidatePlacesResult ?? null
            }
        }
    })
}
