import { useEffect, useState } from "react"

import type { Category, GeographicalRegion } from "../types/CoreSwaggerTypes"
import type { UseRegionsResult } from "../types/UseRegionsResult.ts"
import Editor from "./Editor"
import RegionCardGrid from "./RegionCardGrid"
import RegionMap from "./RegionMap"

interface RegionEditorProps {
    categories: Category[] | null
    regions: UseRegionsResult["regions"]
    selectedKey?: string
    onKeySelected?: (key: string) => void
    onGeographicalRegionUpdated?: UseRegionsResult["createOrUpdateGeographicalRegion"]
    onCompositeRegionUpdated?: UseRegionsResult["createOrUpdateCompositeRegion"]
}

export default function RegionEditor({ categories, regions, selectedKey, onKeySelected, onGeographicalRegionUpdated, onCompositeRegionUpdated }: RegionEditorProps) {
    const keys = categories?.map(category => ({ name: category.name, label: category.name, target: category })) ?? null
    const selectedCategory = categories?.find(category => category.name === selectedKey)

    return (
        <Editor
            keys={keys}
            selectedKey={selectedKey}
            onKeySelected={onKeySelected}>
            {selectedCategory && (
                <EditedRegionContent
                    category={selectedCategory}
                    regions={regions}
                    onCategorySelected={category => onKeySelected?.(category.name)}
                    onGeographicalRegionUpdated={onGeographicalRegionUpdated}
                    onCompositeRegionUpdated={onCompositeRegionUpdated} />
            )}
        </Editor>
    )
}

interface EditedRegionContentProps {
    category: Category
    regions: UseRegionsResult["regions"]
    onCategorySelected: (category: Category) => void
    onGeographicalRegionUpdated?: UseRegionsResult["createOrUpdateGeographicalRegion"]
    onCompositeRegionUpdated?: UseRegionsResult["createOrUpdateCompositeRegion"]
}

function EditedRegionContent({ category, regions, onCategorySelected, onGeographicalRegionUpdated, onCompositeRegionUpdated }: EditedRegionContentProps) {
    const [activeRegion, setActiveRegion] = useState<GeographicalRegion | null>(null)

    useEffect(() => setActiveRegion(null), [category])

    return (
        <>
            <RegionCardGrid
                rowSize={3}
                regions={regions ?? null}
                onCategorySelected={onCategorySelected}
                onGeographicalRegionUpdated={onGeographicalRegionUpdated}
                onCompositeRegionUpdated={onCompositeRegionUpdated}
                onRegionVisualized={setActiveRegion} />
            {activeRegion && (
                <RegionMap regions={[activeRegion]} />
            )}
        </>
    )
}
