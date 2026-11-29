
import {
    createLabelHighlight,
    getLabel,
    refreshLabelHighlights,
    removeLabel,
    removeLabelHighlight,
    updateHighlightTier,
    updateLabelMainHighlight,
    updateLabelMetadata,
    updateLabelName
} from "../clients/coreClient.ts"
import type { HighlightTier, LabelMetadata } from "../types/CoreSwaggerTypes.ts"
import type { UseLabelResult } from "../types/UseLabelResult.ts"
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

export const useLabel = (labelId?: string): UseLabelResult => {
    const { response, setResponse, refetchResponse } = useQuery({
        queryKey: ["getLabel", labelId],
        queryFn: () => getLabel(labelId!),
        enabled: !!labelId,
        staleTime: ONE_DAY_SECONDS * 1000
    })

    return {
        label: response,
        removeLabel: () => removeLabel(labelId!),
        updateLabelName: (name: string) => updateLabelName(labelId!, name).then(setResponse),
        updateLabelMetadata: (metadata: LabelMetadata) => updateLabelMetadata(labelId!, metadata).then(setResponse),
        updateLabelMainHighlight: (highlightId: string) => updateLabelMainHighlight(labelId!, highlightId).then(setResponse),
        createLabelHighlight: (photoId: string) => createLabelHighlight(labelId!, photoId).then(refetchResponse),
        removeLabelHighlight: (highlightId: string) => removeLabelHighlight(labelId!, highlightId).then(refetchResponse),
        updateLabelHighlightTier: (highlightId: string, tier: HighlightTier) =>
            updateHighlightTier(highlightId, tier).then(refetchResponse),
        refreshLabelHighlights: (count: number) => refreshLabelHighlights(labelId!, count).then(refetchResponse)
    }
}