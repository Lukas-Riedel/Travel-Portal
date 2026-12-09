import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useParams } from "react-router"

import { listPlaceAlbumPhotos } from "../clients/coreClient"
import HighlightCandidateTileGrid from "../components/HighlightCandidateTileGrid"
import HighlightCarousel from "../components/HighlightCarousel.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useConfiguration } from "../contexts/ConfigContext.tsx"
import { useTimezone } from "../contexts/TimezoneContext.tsx"
import { useOnlineAgents } from "../hooks/useOnlineAgents.ts"
import { useRegularPlaces } from "../hooks/useRegularPlaces"
import { useTrip } from "../hooks/useTrip"
import {
    HighlightTier,
    type Photo,
    PlaceIncludedEntity,
    PlaceSortingStrategy,
    UserRole
} from "../types/CoreSwaggerTypes.ts"
import { InternalCategoryCategory } from "../types/InternalCategoryCategory.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getPlaceCategory } from "../utils/placeUtils.ts"
import { formatDateRange } from "../utils/timeUtils.ts"
import { getTripFullName } from "../utils/tripUtils.ts"

export { loader } from "../loaders/tripHighlightsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Entity, queryKey: ["getTrip", "$tripId"], nameFields: ["name", "year"] } as const }

export default function TripHighlightsPage() {
    const { tripId } = useParams()
    const { hasRole } = useAuth()
    const { t } = useTranslation()
    const deviceTimezone = useTimezone()
    const { configuration } = useConfiguration()

    const { trip, createTripHighlight } = useTrip(tripId)
    const { places } = useRegularPlaces({ tripId, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Highlights], sort: PlaceSortingStrategy.ValueOldest })
    const onlineAgents = useOnlineAgents()

    const [currentPhotos, setCurrentPhotos] = useState<Photo[] | null>(null)

    const highlightCandidates = useMemo(() => places
        ?.flatMap(place => (place.dates ?? [])
            .reverse()
            .map(date => date.album)
            .filter((a): a is NonNullable<typeof a> => a != null)
            .reverse()
            .map(album => ({
                title: album.name,
                getPhotos: () => listPlaceAlbumPhotos(place.id, album.id)
                    .then(photos => photos
                        .filter(photo => !trip?.highlights
                            ?.some(highlight => highlight.photo.id === photo.id)))
                    .then(photos => {
                        const highlightIds = new Set(places?.flatMap(place => place.highlights ?? []).map(h => h.photo.id))

                        return photos.slice().sort((a, b) => {
                            const aIsHighlighted = highlightIds.has(a.id)
                            const bIsHighlighted = highlightIds.has(b.id)

                            if (aIsHighlighted && !bIsHighlighted) {
                                return -1
                            }
                            if (!aIsHighlighted && bIsHighlighted) {
                                return 1
                            }

                            return 0
                        })
                    })
            }))
        ), [places, trip])

    const placeHighlightPhotoIds = useMemo(() => new Set(places?.flatMap(place => place.highlights ?? []).map(highlight => highlight.photo.id)), [places])
    const shouldAskForTier = (photoId: string) => !placeHighlightPhotoIds.has(photoId)

    const handleHighlightCreated = async (photoId: string, tier?: HighlightTier) => createTripHighlight(photoId, tier)
        .then(highlight => (setCurrentPhotos(previous => previous ? previous.filter(photo => photo.id !== photoId) : null), highlight))

    const handleHighlightCandidateCreated = async (highlightCandidate: Photo) => {
        setCurrentPhotos(previous => previous?.some(photo => photo.id === highlightCandidate.id) ? previous : [...(previous ?? []), highlightCandidate])
    }

    const handleHighlightRemoved = async (photoId: string) => {
        setCurrentPhotos(previous => previous?.filter(photo => photo.id !== photoId) ?? null)
    }

    return hasRole(UserRole.TripHighlightRead) && (
        <>
            {currentPhotos && (
                <HighlightCarousel
                    onlineAgents={onlineAgents}
                    // TODO: Create a class with the method to obtain the full/thumbnail URL.
                    highlights={currentPhotos?.map(currentHighlightCandidate => ({ id: currentHighlightCandidate.id, photo: currentHighlightCandidate, url: { full: currentHighlightCandidate.url + "=w1200-h800", thumbnail: currentHighlightCandidate.url + "=w350-h233" }, tier: HighlightTier.S }))}
                    shouldAskForTier={shouldAskForTier}
                    onHighlightCreated={hasRole(UserRole.TripHighlightEdit) ? handleHighlightCreated : undefined}
                    onHighlightRemoved={hasRole(UserRole.TripHighlightEdit) ? handleHighlightRemoved : undefined} />
            )}
            <HighlightCandidateTileGrid
                name={trip ? getTripFullName(trip) : null}
                description={formatDateRange(trip?.start ?? 0, (trip?.end ?? 1) - 1, t("general.format.date.year.included"), configuration?.homeLocation?.timezone ?? deviceTimezone)}
                categories={places?.map(place => getPlaceCategory(place, InternalCategoryCategory.MostSpecificWithMetadata)).filter((c): c is NonNullable<typeof c> => c != null).filter((c, i, arr) => !arr.slice(0, i).some(x => x.id === c.id))}
                highlightCandidatesGroups={highlightCandidates ?? []}
                shouldAskForTier={shouldAskForTier}
                onHighlightCreated={hasRole(UserRole.TripHighlightEdit) ? handleHighlightCreated : undefined}
                onHighlightCandidateCreated={hasRole(UserRole.TripHighlightEdit) ? handleHighlightCandidateCreated : undefined} />
        </>
    )
}
