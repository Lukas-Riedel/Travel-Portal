import { Expand } from "lucide-react"
import { useEffect, useState } from "react"

import type { Category, Highlight, HighlightTier, Photo } from "../types/CoreSwaggerTypes"
import type { HighlightCandidatesGroup } from "../types/HighlightCandidatesGroup"
import HighlightCandidateTile from "./HighlightCandidateTile"
import TileGrid from "./TileGrid.js"

interface HighlightCandidateTileGridProps {
    name: string | null
    description?: string
    categories?: Category[]
    highlightCandidatesGroups: HighlightCandidatesGroup[]
    shouldAskForTier?: (photoId: string) => boolean
    onHighlightCreated?: (photoId: string, tier?: HighlightTier) => Promise<Highlight>
    onHighlightCandidateCreated?: (photo: Photo) => Promise<void>
}

export default function HighlightCandidateTileGrid({ name, description, categories, highlightCandidatesGroups, shouldAskForTier, onHighlightCreated, onHighlightCandidateCreated }: HighlightCandidateTileGridProps) {
    return highlightCandidatesGroups?.map(highlightCandidatesGroup => (
        <HighlightCandidateTileGridGroup
            key={highlightCandidatesGroup.title}
            name={name}
            description={description}
            categories={categories}
            highlightCandidatesGroup={highlightCandidatesGroup}
            shouldLoadOnRender={highlightCandidatesGroups.length === 1}
            shouldAskForTier={shouldAskForTier}
            onHighlightCreated={onHighlightCreated}
            onHighlightCandidateCreated={onHighlightCandidateCreated} />
    ))
}

interface HighlightCandidateTileGridGroupProps {
    name: string | null
    description?: string
    categories?: Category[]
    highlightCandidatesGroup: HighlightCandidatesGroup
    shouldLoadOnRender: boolean
    shouldAskForTier?: (photoId: string) => boolean
    onHighlightCreated?: (photoId: string, tier?: HighlightTier) => Promise<Highlight>
    onHighlightCandidateCreated?: (photo: Photo) => Promise<void>
}

function HighlightCandidateTileGridGroup({ name, description, categories, highlightCandidatesGroup, shouldLoadOnRender, shouldAskForTier, onHighlightCreated, onHighlightCandidateCreated }: HighlightCandidateTileGridGroupProps) {
    const [photos, setPhotos] = useState<Photo[] | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    const handlePhotosLoaded = async () => {
        setIsLoading(true)
        setPhotos(await highlightCandidatesGroup.getPhotos())
        setIsLoading(false)
    }

    useEffect(() => {
        if (shouldLoadOnRender) {
            handlePhotosLoaded()
        }
    }, [shouldLoadOnRender, highlightCandidatesGroup])

    return (
        <div key={highlightCandidatesGroup.title}>
            <div className="flex flex-col items-center my-6 space-y-2 text-center">
                <span className="text-2xl font-semibold">
                    {highlightCandidatesGroup.title}
                </span>
                {photos === null && !isLoading && (
                    <button
                        onClick={handlePhotosLoaded}
                        className="btn-chip">
                        <Expand size={16} />
                    </button>
                )}
            </div>
            {(photos || isLoading) && (
                <TileGrid>
                    {photos?.map(photo => (
                        <HighlightCandidateTile
                            key={photo.id}
                            name={name}
                            description={description}
                            categories={categories}
                            photo={photo}
                            shouldAskForTier={shouldAskForTier?.(photo.id)}
                            onHighlightCreated={onHighlightCreated && ((tier?: HighlightTier) => onHighlightCreated(photo.id, tier))}
                            onHighlightCandidateCreated={onHighlightCandidateCreated && (() => onHighlightCandidateCreated(photo))} />
                    ))}
                </TileGrid>
            )}
        </div>
    )
}