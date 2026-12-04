import { CategoryCategory } from "../types/CoreSwaggerTypes"
import type { UseCountryCategoriesMapResult } from "../types/UseCountryCategoriesMapResult"
import { useCategories } from "./useCategories"

export const useCountryCategoriesMap = (): UseCountryCategoriesMapResult => {
    const countryCategories = useCategories({ categories: [CategoryCategory.Country] })

    return countryCategories ? new Map(countryCategories.map(category => [category.name, category])) : null
}
