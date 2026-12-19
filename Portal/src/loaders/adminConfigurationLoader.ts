import { getConfiguration } from "../lib/serverRequestContext.server.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    await getConfiguration(context)

    return {
        queries: {}
    }
}
