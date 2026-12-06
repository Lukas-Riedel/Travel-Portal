import { dataConsistencyIssuesQuery } from "../queries/dataConsistencyIssuesQuery.ts"
import type { UseDataConsistencyIssuesResult } from "../types/UseDataConsistencyIssuesResult.ts"
import { useQuery } from "./useQuery.ts"

export const useDataConsistencyIssues = (): UseDataConsistencyIssuesResult => {
    const { response } = useQuery({
        ...dataConsistencyIssuesQuery(),
    })

    return response
}
