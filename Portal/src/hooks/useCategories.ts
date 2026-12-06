import { categoriesQuery } from "../queries/categoriesQuery.ts"
import type { CategoryCategory, CategoryIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { UseCategoriesResult } from "../types/UseCategoriesResult.ts"
import { useQuery } from "./useQuery.ts"

interface UseCategoriesProps {
    categories?: CategoryCategory[]
    include?: CategoryIncludedEntity[]
}

export const useCategories = ({ categories, include }: UseCategoriesProps = {}): UseCategoriesResult => {
    const { response } = useQuery({
        ...categoriesQuery({ categories, include }),
    })

    return response
}
