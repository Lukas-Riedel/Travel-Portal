import { listCategories } from "../clients/coreClient.ts"
import type { Category, CategoryCategory, CategoryIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

interface CategoriesQueryProps {
    categories?: CategoryCategory[]
    include?: CategoryIncludedEntity[]
}

export const categoriesQuery = ({ categories, include }: CategoriesQueryProps = {}): QueryDefinition<Category[]> => ({
    queryKey: ["listCategories", ...(categories ?? []), ...(include ?? [])],
    queryFn: () => listCategories({ categories, include })
})
