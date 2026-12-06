
import {
    createLabelHighlight,
    refreshLabelHighlights,
    removeLabel,
    removeLabelHighlight,
    updateHighlightTier,
    updateLabelMainHighlight,
    updateLabelMetadata,
    updateLabelName
} from "../clients/coreClient.ts"
import { labelQuery } from "../queries/labelQuery.ts"
import type { HighlightTier, LabelMetadata } from "../types/CoreSwaggerTypes.ts"
import type { UseLabelResult } from "../types/UseLabelResult.ts"
import { useQuery } from "./useQuery.ts"

export const useLabel = (labelId?: string): UseLabelResult => {
    const { response, revalidateResponse } = useQuery({
        ...labelQuery(labelId),
    })

    return {
        label: response,
        removeLabel: () => removeLabel(labelId!),
        updateLabelName: (name: string) => updateLabelName(labelId!, name).then(revalidateResponse),
        updateLabelMetadata: (metadata: LabelMetadata) => updateLabelMetadata(labelId!, metadata).then(revalidateResponse),
        updateLabelMainHighlight: (highlightId: string) => updateLabelMainHighlight(labelId!, highlightId).then(revalidateResponse),
        createLabelHighlight: (photoId: string) => createLabelHighlight(labelId!, photoId).then(revalidateResponse),
        removeLabelHighlight: (highlightId: string) => removeLabelHighlight(labelId!, highlightId).then(revalidateResponse),
        updateLabelHighlightTier: (highlightId: string, tier: HighlightTier) =>
            updateHighlightTier(highlightId, tier).then(revalidateResponse),
        refreshLabelHighlights: (count: number) => refreshLabelHighlights(labelId!, count).then(revalidateResponse)
    }
}
