import type { UndefinedInitialDataOptions } from "@tanstack/react-query"
import { useQuery as doUseQuery, useQueryClient } from "@tanstack/react-query"
import { useMatches, useRevalidator } from "react-router"

import { useAuth } from "../contexts/AuthContext.jsx"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import type { UseQueryResult } from "../types/UseQueryResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"

export const useQuery = <T>(options: UndefinedInitialDataOptions<T, Error, T, (string | undefined)[]>): UseQueryResult<T> => {
    const { hasRole } = useAuth()
    const queryClient = useQueryClient()
    const { revalidate } = useRevalidator()

    // If a loader of the current route has already fetched this query, its data is used and nothing is fetched in the browser.
    const dataKey = getQueryDataKey(options.queryKey)
    const loaderQueries = useMatches().map(match => (match.data as Partial<PageLoaderResult> | undefined)?.queries).find(queries => queries && dataKey in queries)

    const query = doUseQuery({
        ...options,
        // Find a better role if this proves to be insufficient.
        // The idea is not to cache if the user can view future events, because they tend to change frequently.
        staleTime: hasRole(UserRole.PortalFutureRead) ? 0 : options.staleTime,
        enabled: !loaderQueries && (options.enabled === undefined || !!options.enabled),
    }, queryClient)

    if (loaderQueries) {
        return {
            response: (loaderQueries[dataKey] as T | null | undefined) ?? null,
            isLoading: false,
            setResponse: <V>(response: V) => {
                revalidate()
                return response
            },
            refetchResponse: <V>(response: V) => {
                revalidate()
                return response
            }
        }
    }

    return {
        response: query.data ?? null,
        isLoading: query.isLoading,
        setResponse: <V>(response: V) => {
            queryClient.setQueryData(options.queryKey, response)
            return response
        },
        refetchResponse: <V>(response: V) => {
            query.refetch()
            return response
        }
    }
}
