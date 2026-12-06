import { listDataConsistencyIssues } from "../clients/coreClient.ts"
import type { DataConsistencyIssue } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const dataConsistencyIssuesQuery = (): QueryDefinition<DataConsistencyIssue[]> => ({
    queryKey: ["listDataConsistencyIssues"],
    queryFn: listDataConsistencyIssues
})
