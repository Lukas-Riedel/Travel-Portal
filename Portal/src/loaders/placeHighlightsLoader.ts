import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { placeQuery } from "../queries/placeQuery.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity } from "../utils/loaderUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
    params: { placeId: string }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const place = placeQuery(params.placeId)

    return withAccessToken(context.authSession?.accessToken, async () => ({
        queries: {
            [getQueryDataKey(place.queryKey)]: hasRole(roles, UserRole.PlaceRead) ? await loadEntity(() => place.queryFn()) : null
        }
    }))
}
