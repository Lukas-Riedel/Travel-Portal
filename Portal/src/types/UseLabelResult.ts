import type { Highlight, HighlightTier, Label, LabelMetadata } from "./CoreSwaggerTypes.ts"

export interface UseLabelResult {
    label: Label | null
    removeLabel: () => Promise<void>
    updateLabelName: (name: string) => Promise<Label>
    updateLabelMetadata: (metadata: LabelMetadata) => Promise<Label>
    updateLabelMainHighlight: (highlightId: string) => Promise<Label>
    createLabelHighlight: (photoId: string) => Promise<Highlight>
    removeLabelHighlight: (highlightId: string) => Promise<void>
    updateLabelHighlightTier: (highlightId: string, tier: HighlightTier) => Promise<Highlight>
    refreshLabelHighlights: (count: number) => Promise<Highlight[]>
}