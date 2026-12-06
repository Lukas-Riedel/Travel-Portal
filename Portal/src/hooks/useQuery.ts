import { useMatches, useRevalidator } from "react-router"

import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import type { UseQueryResult } from "../types/UseQueryResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"

interface QueryOptions<T> {
    queryKey: (string | undefined)[]
    queryFn?: () => Promise<T>
}

export const useQuery = <T>({ queryKey }: QueryOptions<T>): UseQueryResult<T> => {
    const { revalidate } = useRevalidator()
    const matches = useMatches()

    const dataKey = getQueryDataKey(queryKey)
    const loaderQueries = matches.map(match => (match.loaderData as Partial<PageLoaderResult> | undefined)?.queries).find(queries => queries && dataKey in queries)

    return {
        response: (loaderQueries?.[dataKey] as T | null | undefined) ?? null,
        revalidateResponse: <V>(response: V) => {
            revalidate()
            return response
        }
    }
}
