import type { Highlight, HighlightTier, Year } from "./CoreSwaggerTypes.ts"

export interface UseYearResult {
    year: Year | null
    createYearHighlight: (photoId: string, tier?: HighlightTier) => Promise<Highlight>
    removeYearHighlight: (highlightId: string) => Promise<void>
    updateYearMainHighlight: (highlightId: string) => Promise<Year>
    updateYearHighlightTier: (highlightId: string, tier: HighlightTier) => Promise<Highlight>
    refreshYearHighlights: (count: number) => Promise<Highlight[]>
}