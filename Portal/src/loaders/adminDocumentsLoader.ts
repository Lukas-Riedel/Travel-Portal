import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { documentsQuery } from "../queries/documentsQuery.ts"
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
    const documents = documentsQuery()

    return withAccessToken(context.authSession?.accessToken, async () => {
        const documentsResult = hasRole(roles, UserRole.DocumentRead) ? await documents.queryFn() : undefined

        return {
            queries: {
                [getQueryDataKey(documents.queryKey)]: documentsResult ?? null
            }
        }
    })
}
