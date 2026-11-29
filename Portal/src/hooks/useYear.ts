
import {
    createYearHighlight,
    getYear,
    refreshYearHighlights,
    removeYearHighlight,
    updateHighlightTier,
    updateYearMainHighlight
} from "../clients/coreClient.ts"
import type { HighlightTier } from "../types/CoreSwaggerTypes.ts"
import type { UseYearResult } from "../types/UseYearResult.ts"
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

export const useYear = (year?: number): UseYearResult => {
    const { response, setResponse, refetchResponse } = useQuery({
        queryKey: ["getYear", `${year}`],
        queryFn: () => getYear(year!),
        enabled: !!year,
        staleTime: ONE_DAY_SECONDS * 1000
    })

    return {
        year: response,
        createYearHighlight: (photoId: string, tier?: HighlightTier) => createYearHighlight(year!, photoId, tier).then(refetchResponse),
        removeYearHighlight: (highlightId: string) => removeYearHighlight(year!, highlightId).then(refetchResponse),
        updateYearMainHighlight: (highlightId: string) => updateYearMainHighlight(year!, highlightId).then(setResponse),
        updateYearHighlightTier: (highlightId: string, tier: HighlightTier) =>
            updateHighlightTier(highlightId, tier).then(refetchResponse),
        refreshYearHighlights: (count: number) => refreshYearHighlights(year!, count).then(refetchResponse)
    }
}