import { listDocuments } from "../clients/coreClient.ts"
import type { Document } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const documentsQuery = (): QueryDefinition<Document[]> => ({
    queryKey: ["listDocuments"],
    queryFn: listDocuments
})
