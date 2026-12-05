import { getCategory } from "../clients/coreClient.ts"
import type { Category } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

export const categoryQuery = (categoryId?: string): QueryDefinition<Category> => ({
    queryKey: ["getCategory", categoryId],
    queryFn: () => getCategory(categoryId!)
})
