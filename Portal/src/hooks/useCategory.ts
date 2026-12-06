import {
    createCategoryHighlight,
    refreshCategoryHighlights,
    removeCategory,
    removeCategoryHighlight,
    updateCategoryCategory,
    updateCategoryMainHighlight,
    updateCategoryMetadata,
    updateCategoryName,
    updateHighlightTier
} from "../clients/coreClient.ts"
import { categoryQuery } from "../queries/categoryQuery.ts"
import type { CategoryCategory, CategoryMetadata, HighlightTier } from "../types/CoreSwaggerTypes.ts"
import type { UseCategoryResult } from "../types/UseCategoryResult.ts"
import { useQuery } from "./useQuery.ts"

export const useCategory = (categoryId?: string): UseCategoryResult => {
    const { response, revalidateResponse } = useQuery({
        ...categoryQuery(categoryId),
    })

    return {
        category: response,
        updateCategoryName: (name: string) => updateCategoryName(categoryId!, name).then(revalidateResponse),
        updateCategoryCategory: (category: CategoryCategory) => updateCategoryCategory(categoryId!, category).then(revalidateResponse),
        updateCategoryMetadata: (metadata: CategoryMetadata) => updateCategoryMetadata(categoryId!, metadata).then(revalidateResponse),
        createCategoryHighlight: (photoId: string) => createCategoryHighlight(categoryId!, photoId).then(revalidateResponse),
        removeCategoryHighlight: (highlightId: string) => removeCategoryHighlight(categoryId!, highlightId).then(revalidateResponse),
        updateCategoryMainHighlight: (highlightId: string) => updateCategoryMainHighlight(categoryId!, highlightId).then(revalidateResponse),
        updateCategoryHighlightTier: (highlightId: string, tier: HighlightTier) =>
            updateHighlightTier(highlightId, tier).then(revalidateResponse),
        removeCategory: () => removeCategory(categoryId!),
        refreshCategoryHighlights: (count: number) => refreshCategoryHighlights(categoryId!, count).then(revalidateResponse)
    }
}
