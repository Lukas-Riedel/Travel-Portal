import { useMemo, useState } from "react"
import { useParams } from "react-router-dom"

import HighlightCandidateTileGrid from "../components/HighlightCandidateTileGrid.tsx"
import HighlightCarousel from "../components/HighlightCarousel.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useCategory } from "../hooks/useCategory.ts"
import { useOnlineAgents } from "../hooks/useOnlineAgents.ts"
import { useRegularPlaces } from "../hooks/useRegularPlaces.ts"
import {
    HighlightTier,
    type Photo,
    PlaceIncludedEntity,
    PlaceSortingStrategy,
    UserRole
} from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"

export { loader } from "../loaders/categoryHighlightsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Entity, queryKey: ["getCategory", "$categoryId"], nameField: "name" } as const }

export default function CategoryHighlightsPage() {
    const { categoryId } = useParams()
    const { hasRole } = useAuth()

    const { category, createCategoryHighlight } = useCategory(categoryId)
    const { places } = useRegularPlaces({ categoryId, include: [PlaceIncludedEntity.Highlights], sort: PlaceSortingStrategy.ValueScore })
    const onlineAgents = useOnlineAgents()

    const [currentPhotos, setCurrentPhotos] = useState<Photo[] | null>(null)

    const highlightCandidates = useMemo(() => places?.map(place => {
        const photos = place.highlights?.filter(highlight => !category?.highlights?.some(h => h.photo.id === highlight.photo.id))?.map(highlight => highlight.photo) ?? []
        return {
            title: place.name,
            getPhotos: () => Promise.resolve(photos)
        }
    }).filter(group => group.getPhotos !== undefined), [places, category])

    const handleHighlightCreated = async (photoId: string) => createCategoryHighlight(photoId)
        .then(highlight => (setCurrentPhotos(previous => previous ? previous.filter(photo => photo.id !== photoId) : null), highlight))

    const handleHighlightCandidateCreated = async (highlightCandidate: Photo) => {
        setCurrentPhotos(previous => previous?.some(photo => photo.id === highlightCandidate.id) ? previous : [...(previous ?? []), highlightCandidate])
    }

    const handleHighlightRemoved = async (photoId: string) => {
        setCurrentPhotos(previous => previous?.filter(photo => photo.id !== photoId) ?? null)
    }

    return hasRole(UserRole.CategoryHighlightRead) && (!highlightCandidates || highlightCandidates.length > 0) && (
        <>
            {currentPhotos && (
                <HighlightCarousel
                    onlineAgents={onlineAgents}
                    highlights={currentPhotos?.map(currentHighlightCandidate => ({ id: currentHighlightCandidate.id, photo: currentHighlightCandidate, url: { full: currentHighlightCandidate.url, thumbnail: currentHighlightCandidate.url }, tier: HighlightTier.S }))}
                    onHighlightCreated={hasRole(UserRole.CategoryHighlightEdit) ? handleHighlightCreated : undefined}
                    onHighlightRemoved={hasRole(UserRole.CategoryHighlightEdit) ? handleHighlightRemoved : undefined} />
            )}
            <HighlightCandidateTileGrid
                name={category?.name ?? null}
                categories={category ? [category] : undefined}
                highlightCandidatesGroups={highlightCandidates ?? []}
                onHighlightCreated={hasRole(UserRole.CategoryHighlightEdit) ? handleHighlightCreated : undefined}
                onHighlightCandidateCreated={hasRole(UserRole.CategoryHighlightEdit) ? handleHighlightCandidateCreated : undefined} />
        </>
    )
}
