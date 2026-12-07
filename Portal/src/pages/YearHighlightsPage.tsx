import { useMemo, useState } from "react"
import { useParams } from "react-router-dom"

import { listPlaceAlbumPhotos } from "../clients/coreClient"
import HighlightCandidateTileGrid from "../components/HighlightCandidateTileGrid"
import HighlightCarousel from "../components/HighlightCarousel.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useOnlineAgents } from "../hooks/useOnlineAgents.ts"
import { useRegularPlaces } from "../hooks/useRegularPlaces"
import { useRegularTrips } from "../hooks/useRegularTrips"
import { useYear } from "../hooks/useYear"
import {
    HighlightTier,
    type Photo,
    PlaceIncludedEntity,
    PlaceSortingStrategy,
    TripIncludedEntity,
    UserRole
} from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getTripFullName } from "../utils/tripUtils.ts"

export { loader } from "../loaders/yearHighlightsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Entity, queryKey: ["getYear", "$year"], nameField: "id" } as const }

export default function YearHighlightsPage() {
    const { year: yearParameter } = useParams()
    const { hasRole } = useAuth()

    const { year, createYearHighlight } = useYear(Number(yearParameter))
    const { trips } = useRegularTrips({ year: Number(yearParameter), include: [TripIncludedEntity.Highlights] })
    const { places } = useRegularPlaces({ year: Number(yearParameter), include: [PlaceIncludedEntity.Dates], sort: PlaceSortingStrategy.ValueOldest })
    const onlineAgents = useOnlineAgents()

    const [currentPhotos, setCurrentPhotos] = useState<Photo[] | null>(null)

    const highlightCandidates = useMemo(() => {
        const tripHighlightCandidates = trips?.map(trip => {
            const photos = trip.highlights?.filter(highlight => !year?.highlights?.some(h => h.photo.id === highlight.photo.id))?.map(highlight => highlight.photo) ?? []
            return {
                title: getTripFullName(trip),
                getPhotos: () => Promise.resolve(photos)
            }
        }).filter(group => group.getPhotos !== undefined)

        const dayTripHighlightCandidates = places
            ?.flatMap(place => (place.dates ?? [])
                .filter(date => !date.trip)
                .reverse()
                .map(date => date.album)
                .filter((a): a is NonNullable<typeof a> => a != null)
                .reverse()
                .map(album => ({
                    title: album.name,
                    getPhotos: () => listPlaceAlbumPhotos(place.id, album.id)
                        .then(photos => photos
                            .filter(photo => !year?.highlights
                                ?.some(highlight => highlight.photo.id === photo.id)))
                })))

        return [...(tripHighlightCandidates ?? []), ...(dayTripHighlightCandidates ?? [])]
    }, [trips, year, places])

    const tripHighlightPhotoIds = useMemo(() => new Set(trips?.flatMap(trip => trip.highlights ?? []).map(highlight => highlight.photo.id)), [trips])
    const shouldAskForTier = (photoId: string) => !tripHighlightPhotoIds.has(photoId)

    const handleHighlightCreated = async (photoId: string, tier?: HighlightTier) => createYearHighlight(photoId, tier)
        .then(highlight => (setCurrentPhotos(previous => previous ? previous.filter(photo => photo.id !== photoId) : null), highlight))

    const handleHighlightCandidateCreated = async (highlightCandidate: Photo) => {
        setCurrentPhotos(previous => previous?.some(photo => photo.id === highlightCandidate.id) ? previous : [...(previous ?? []), highlightCandidate])
    }

    const handleHighlightRemoved = async (photoId: string) => {
        setCurrentPhotos(previous => previous?.filter(photo => photo.id !== photoId) ?? null)
    }

    return hasRole(UserRole.YearHighlightRead) && (!highlightCandidates || highlightCandidates.length > 0) && (
        <>
            {currentPhotos && (
                <HighlightCarousel
                    onlineAgents={onlineAgents}
                    highlights={currentPhotos?.map(currentHighlightCandidate => ({ id: currentHighlightCandidate.id, photo: currentHighlightCandidate, url: { full: currentHighlightCandidate.url, thumbnail: currentHighlightCandidate.url }, tier: HighlightTier.S }))}
                    shouldAskForTier={shouldAskForTier}
                    onHighlightCreated={hasRole(UserRole.YearHighlightEdit) ? handleHighlightCreated : undefined}
                    onHighlightRemoved={hasRole(UserRole.YearHighlightEdit) ? handleHighlightRemoved : undefined} />
            )}
            <HighlightCandidateTileGrid
                name={yearParameter ?? null}
                highlightCandidatesGroups={highlightCandidates ?? []}
                shouldAskForTier={shouldAskForTier}
                onHighlightCreated={hasRole(UserRole.YearHighlightEdit) ? handleHighlightCreated : undefined}
                onHighlightCandidateCreated={hasRole(UserRole.YearHighlightEdit) ? handleHighlightCandidateCreated : undefined} />
        </>
    )
}
