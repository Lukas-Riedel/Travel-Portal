import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { candidatePlacesQuery } from "../queries/candidatePlacesQuery.ts"
import { labelQuery } from "../queries/labelQuery.ts"
import { PlaceIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity, loadOptional } from "../utils/loaderUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
    params: {
        labelId: string
    }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const label = labelQuery(params.labelId)
    const candidatePlaces = candidatePlacesQuery({ labelId: params.labelId, include: [PlaceIncludedEntity.Categories] })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [labelResult, candidatePlacesResult] = await Promise.all([
            hasRole(roles, UserRole.LabelRead) ? loadEntity(() => label.queryFn()) : undefined,
            hasRole(roles, UserRole.PlaceRead) ? loadOptional(() => candidatePlaces.queryFn()) : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(label.queryKey)]: labelResult ?? null,
                [getQueryDataKey(candidatePlaces.queryKey)]: candidatePlacesResult ?? null
            }
        }
    })
}
