
import {
    createYearHighlight,
    refreshYearHighlights,
    removeYearHighlight,
    updateHighlightTier,
    updateYearMainHighlight
} from "../clients/coreClient.ts"
import { yearQuery } from "../queries/yearQuery.ts"
import type { HighlightTier } from "../types/CoreSwaggerTypes.ts"
import type { UseYearResult } from "../types/UseYearResult.ts"
import { useQuery } from "./useQuery.ts"

export const useYear = (year?: number): UseYearResult => {
    const { response, revalidateResponse } = useQuery({
        ...yearQuery(year),
    })

    return {
        year: response,
        createYearHighlight: (photoId: string, tier?: HighlightTier) => createYearHighlight(year!, photoId, tier).then(revalidateResponse),
        removeYearHighlight: (highlightId: string) => removeYearHighlight(year!, highlightId).then(revalidateResponse),
        updateYearMainHighlight: (highlightId: string) => updateYearMainHighlight(year!, highlightId).then(revalidateResponse),
        updateYearHighlightTier: (highlightId: string, tier: HighlightTier) =>
            updateHighlightTier(highlightId, tier).then(revalidateResponse),
        refreshYearHighlights: (count: number) => refreshYearHighlights(year!, count).then(revalidateResponse)
    }
}
