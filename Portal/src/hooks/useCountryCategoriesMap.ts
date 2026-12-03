import { useRouteLoaderData } from "react-router"

import type { RootLoaderResult } from "../types/RootLoaderResult"
import type { UseCountryCategoriesMapResult } from "../types/UseCountryCategoriesMapResult"

export const useCountryCategoriesMap = (): UseCountryCategoriesMapResult => {
    const rootData = useRouteLoaderData<RootLoaderResult>("root")

    return rootData?.countryCategories ? new Map(rootData.countryCategories.map(category => [category.name, category])) : null
}
