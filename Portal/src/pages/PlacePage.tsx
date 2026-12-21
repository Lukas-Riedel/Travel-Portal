import { useTranslation } from "react-i18next"
import { useParams } from "react-router"

import { createPlaceAlbumPhoto, listPlaceAlbumPhotos, removeCandidatePlace } from "../clients/coreClient.js"
import CategoryBar from "../components/CategoryBar.jsx"
import DateTileGrid from "../components/DateTileGrid.jsx"
import HighlightCarousel from "../components/HighlightCarousel.tsx"
import LabelBar from "../components/LabelBar.jsx"
import NearbyPlaceTileGrid from "../components/NearbyPlaceTileGrid.jsx"
import NoteCardGrid from "../components/NoteCardGrid.jsx"
import PageHeader from "../components/PageHeader.jsx"
import PlaceContent from "../components/PlaceContent.jsx"
import PlaceReviewAlertBar from "../components/PlaceReviewAlertBar.tsx"
import SunAltitudeBar from "../components/SunAltitudeBar.jsx"
import TripBar from "../components/TripBar.jsx"
import { useAuth } from "../contexts/AuthContext.jsx"
import { useEvents } from "../hooks/useEvents.js"
import { useFormatters } from "../hooks/useFormatters.ts"
import { useIsDataLanguage } from "../hooks/useIsDataLanguage.ts"
import { useLabels } from "../hooks/useLabels.ts"
import { useOnlineAgents } from "../hooks/useOnlineAgents.ts"
import { usePlace } from "../hooks/usePlace.js"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { InternalCategoryCategory } from "../types/InternalCategoryCategory.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getAllPlaceTrips, getPastPlaceTrips, getPlaceAlbums, getPlaceCategory } from "../utils/placeUtils.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"

const NEARBY_PLACES_COUNT = 3

export { loader } from "../loaders/placeLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Entity, queryKey: ["getPlace", "$placeId", `${NEARBY_PLACES_COUNT}`], nameField: "name" } as const }

export default function PlacePage() {
    const { placeId } = useParams()
    const { hasRole } = useAuth()
    const { publishPhotosUploadingTriggeredEvent, publishPhotoReplacingTriggeredEvent, publishPhotoFlaggedEvent } = useEvents()
    const { t } = useTranslation()
    const { formatMeters } = useFormatters()
    const isDataLanguage = useIsDataLanguage()

    const { place, updatePlaceName, updatePlaceAddress, removePlaceHighlight, updatePlaceAlbumsReviewed,
        updatePlaceMainHighlight, createPlaceLabel, removePlaceLabel, updatePlaceExcerpt, updatePlaceNoteContent,
        refreshPlaceExcerpt, updatePlaceLocation, refreshPlaceAlbum, updatePlaceHighlightTier,
        createPlaceNote, removePlaceNote, refreshPlaceHighlights, removePlace } = usePlace(placeId, NEARBY_PLACES_COUNT)
    const allKnownLabels = useLabels()
    const onlineAgents = useOnlineAgents()

    const doRemovePlace = () => removeCandidatePlace(placeId!).catch(() => removePlace())

    const mostSpecificCategory = place && getPlaceCategory(place, InternalCategoryCategory.MostSpecificWithMetadata)

    const attributes: Record<string, string | number | undefined> = {
        [t("place.attribute.quality")]: place?.quality ? `${Math.round(place.quality)}%` : undefined,
        [t("place.attribute.score")]: place?.score ? place.score : undefined,
        [t("place.attribute.highlightsCount")]: place?.highlights?.length,
        [t("place.attribute.elevation")]: place?.elevation && formatMeters(place.elevation)
    }

    const handlePhotoCorrected = async (placeId: string, albumId: string, fileName: string, base64Data: string, photoId: string) => createPlaceAlbumPhoto(placeId, albumId, fileName, base64Data, photoId)
        .then(({ batchId }) => refreshPlaceAlbum(albumId, undefined, batchId))
        .then(_ => listPlaceAlbumPhotos(placeId, albumId))
        .then(photos => photos.find(photo => photo.id === photoId)!)

    return hasRole(UserRole.PlaceRead) && (
        <>
            <PlaceReviewAlertBar
                place={place}
                onPlaceReviewed={hasRole(UserRole.PlaceAlbumEdit) && hasRole(UserRole.PortalWarningRead) ? updatePlaceAlbumsReviewed : undefined} />
            <PageHeader
                name={place?.name ?? null}
                categories={mostSpecificCategory ? [mostSpecificCategory] : undefined}
                internalAttributes={hasRole(UserRole.PlaceEdit) ? attributes : undefined}
                onHighlightsRefreshed={hasRole(UserRole.PlaceHighlightEdit) && place?.dates?.some(date => date.album) ? (highlightsCount => refreshPlaceHighlights(highlightsCount)) : undefined}
                onNameChanged={hasRole(UserRole.PlaceEdit) && isDataLanguage ? updatePlaceName : undefined}
                onRemoved={hasRole(UserRole.PlaceEdit) ? doRemovePlace : undefined} />
            <HighlightCarousel
                place={place ?? undefined}
                onlineAgents={onlineAgents}
                highlights={place ? (place.highlights ?? []).filter(highlight => (highlight.photo.timestamp ?? 0) < getCurrentOrMaximumAllowedTimestamp()) : null}
                onPhotoReplaced={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotoReplacingTriggeredEvent : undefined}
                onPhotoFlagged={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotoFlaggedEvent : undefined}
                onPhotoCorrected={hasRole(UserRole.PlaceAlbumEdit) ? handlePhotoCorrected : undefined}
                onHighlightRemoved={hasRole(UserRole.PlaceHighlightEdit) ? removePlaceHighlight : undefined}
                onMainHighlightUpdated={hasRole(UserRole.PlaceEdit) ? updatePlaceMainHighlight : undefined}
                onHighlightTierUpdated={hasRole(UserRole.HighlightEdit) ? updatePlaceHighlightTier : undefined} />
            <CategoryBar categories={place ? (place.categories ?? []) : null} />
            <LabelBar
                labels={place ? (place.labels ?? []) : null}
                allKnownLabels={allKnownLabels}
                onLabelAdded={hasRole(UserRole.PlaceLabelEdit) && isDataLanguage ? createPlaceLabel : undefined}
                onLabelRemoved={hasRole(UserRole.PlaceLabelEdit) ? removePlaceLabel : undefined} />
            <PlaceContent
                place={place}
                onlineAgents={onlineAgents}
                onPhotosAdded={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotosUploadingTriggeredEvent : undefined}
                onExcerptChanged={hasRole(UserRole.PlaceEdit) && isDataLanguage ? updatePlaceExcerpt : undefined}
                onExcerptRefreshed={hasRole(UserRole.PlaceEdit) && isDataLanguage ? refreshPlaceExcerpt : undefined}
                onAddressChanged={hasRole(UserRole.PlaceEdit) ? updatePlaceAddress : undefined}
                onLocationChanged={hasRole(UserRole.PlaceEdit) ? updatePlaceLocation : undefined} />
            <DateTileGrid
                place={place}
                onAlbumRefreshed={hasRole(UserRole.PlaceAlbumEdit) ? refreshPlaceAlbum : undefined} />
            <TripBar trips={hasRole(UserRole.PortalFutureRead) ? (place ? getAllPlaceTrips(place) : null) : (place ? getPastPlaceTrips(place) : null)} />
            {place != null && getPlaceAlbums(place).length > 0 && getPastPlaceTrips(place).length === 0
                && <hr className="w-full h-0.5 my-4 bg-gradient-to-r from-transparent via-gray-400 to-transparent" />}
            <NearbyPlaceTileGrid place={place} />
            <SunAltitudeBar place={place} />
            {hasRole(UserRole.PlaceNoteRead) && (
                <NoteCardGrid
                    rowSize={3}
                    notes={place ? (place.notes ?? []) : null}
                    onNoteCreated={createPlaceNote}
                    onNoteContentUpdated={updatePlaceNoteContent}
                    onNoteRemoved={removePlaceNote} />
            )}
        </>
    )
}
