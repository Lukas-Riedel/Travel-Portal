import { categoriesQuery } from "../queries/categoriesQuery.ts"
import type { CategoryCategory, CategoryIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { UseCategoriesResult } from "../types/UseCategoriesResult.ts"
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

interface UseCategoriesProps {
    categories?: CategoryCategory[]
    include?: CategoryIncludedEntity[]
    enabled?: boolean
}

export const useCategories = ({ categories, include, enabled }: UseCategoriesProps = {}): UseCategoriesResult => {
    const { response } = useQuery({
        ...categoriesQuery({ categories, include }),
        staleTime: ONE_DAY_SECONDS * 1000,
        enabled
    })

    return response
}
