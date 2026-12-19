import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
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
    const permanentPlaces = regularPlacesQuery({ include: [PlaceIncludedEntity.Categories], minStart: 0, maxEnd: 0 })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const permanentPlacesResult = hasRole(roles, UserRole.PlaceRead) ? await permanentPlaces.queryFn() : undefined

        return {
            queries: {
                [getQueryDataKey(permanentPlaces.queryKey)]: permanentPlacesResult ?? null
            }
        }
    })
}
