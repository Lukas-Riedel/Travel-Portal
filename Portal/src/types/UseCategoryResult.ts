import type { Category, CategoryCategory, CategoryMetadata, Highlight, HighlightTier } from "./CoreSwaggerTypes.ts"

export interface UseCategoryResult {
    category: Category | null
    updateCategoryName: (name: string) => Promise<Category>
    updateCategoryCategory: (category: CategoryCategory) => Promise<Category>
    updateCategoryMetadata: (metadata: CategoryMetadata) => Promise<Category>
    createCategoryHighlight: (photoId: string) => Promise<Highlight>
    removeCategoryHighlight: (highlightId: string) => Promise<void>
    updateCategoryMainHighlight: (highlightId: string) => Promise<Category>
    updateCategoryHighlightTier: (highlightId: string, tier: HighlightTier) => Promise<Highlight>
    removeCategory: () => Promise<void>
    refreshCategoryHighlights: (count: number) => Promise<Highlight[]>
}