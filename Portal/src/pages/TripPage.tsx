import { useTranslation } from "react-i18next"
import { useParams } from "react-router"

import { createPlaceAlbumPhoto, listPlaceAlbumPhotos, refreshPlaceAlbum } from "../clients/coreClient"
import ExpenseSummary from "../components/ExpenseSummary"
import HighlightCarouselAndPlaceMapAndFlightMapToggleToggle from "../components/HighlightCarouselAndPlaceMapAndFlightMapToggleToggle.tsx"
import NoteGroupCardGrid from "../components/NoteGroupCardGrid.jsx"
import PageHeader from "../components/PageHeader"
import PlaceTileGrid from "../components/PlaceTileGrid"
import StatisticsPanel from "../components/StatisticsPanel"
import TaskCardBoard from "../components/TaskCardBoard.tsx"
import TripCalendar from "../components/TripCalendar.tsx"
import TripNavigation from "../components/TripNavigation"
import { useAuth } from "../contexts/AuthContext"
import { useCandidatePlaces } from "../hooks/useCandidatePlaces"
import { useCandidateTrips } from "../hooks/useCandidateTrips"
import { useCountryCategoriesMap } from "../hooks/useCountryCategoriesMap.ts"
import { useDebtorCandidates } from "../hooks/useDebtorCandidates.ts"
import { useEvents } from "../hooks/useEvents"
import { useIsDataLanguage } from "../hooks/useIsDataLanguage.ts"
import { useOnlineAgents } from "../hooks/useOnlineAgents.ts"
import { useRegularPlaces } from "../hooks/useRegularPlaces"
import { useRegularTrips } from "../hooks/useRegularTrips.ts"
import { useSubscriptions } from "../hooks/useSubscriptions.ts"
import { useTrip } from "../hooks/useTrip"
import { useVouchers } from "../hooks/useVouchers.ts"
import type { Place } from "../types/CoreSwaggerTypes.ts"
import {
    type Airport,
    type Category,
    CategoryCategory,
    ExpenseType,
    PlaceIncludedEntity,
    PlaceSortingStrategy,
    UserRole
} from "../types/CoreSwaggerTypes.ts"
import { InternalCategoryCategory } from "../types/InternalCategoryCategory.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getPlaceCategory as doGetPlaceCategory } from "../utils/placeUtils.ts"
import { getTripFullName, isPastTrip, isTripCandidate, isUpcomingOrCurrentTrip } from "../utils/tripUtils.ts"

export { loader } from "../loaders/tripLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Entity, queryKey: ["getTrip", "$tripId"], nameFields: ["name", "year"] } as const }

export default function TripPage() {
    const { tripId } = useParams()
    const { hasRole } = useAuth()
    const { t, i18n } = useTranslation()
    const { publishPhotosUploadingTriggeredEvent, publishPhotoReplacingTriggeredEvent, publishPhotoFlaggedEvent } = useEvents()
    const isDataLanguage = useIsDataLanguage()

    const { trip, removeTrip, moveTrip, loadTrip, updateTripName, removeTripHighlight, updateTripMainHighlight,
        createTripExpense, updateTripExpenseDescription, updateTripExpenseValue, updateTripNoteContent,
        removeTripExpense, createTripNote, removeTripNote, updateTripHighlightTier, refreshTripHighlights,
        updateTripTaskTitle, updateTripTaskPriority, removeTripTask, createTripTask } = useTrip(tripId)
    const onlineAgents = useOnlineAgents()
    const { trips: candidateTrips } = useCandidateTrips()
    const { trips: regularTrips } = useRegularTrips()
    const { places } = useRegularPlaces({ tripId, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes], sort: PlaceSortingStrategy.ValueScore })
    const { candidatePlaces } = useCandidatePlaces({ tripId, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes], sort: PlaceSortingStrategy.ValueScore })
    const countryCategoriesMap = useCountryCategoriesMap()
    const { subscriptions } = useSubscriptions()
    const { vouchers, updateVoucherValue, removeVoucher } = useVouchers()
    const { debtorCandidates } = useDebtorCandidates()

    const tripPlaces = trip && isTripCandidate(trip) ? candidatePlaces : places
    const tripPlacesWithoutLayover = trip && (tripPlaces?.filter(place => !place.dates?.some(date => date?.layover)) ?? null)

    const visitedCountriesMap = new Map(tripPlacesWithoutLayover?.map(place => doGetPlaceCategory(place, CategoryCategory.Country))
        ?.filter((c): c is NonNullable<typeof c> => c != null)?.map(category => [category.name, category]))

    const attributes: Record<string, string | number | undefined> = {
        [t("trip.attribute.highlightsCount")]: trip?.highlights?.length
    }

    const getPlaceCategory = (place: Place): Category | null => {
        if (visitedCountriesMap.size > 1) {
            return visitedCountriesMap.get(place?.country ?? "") ?? null
        }
        return doGetPlaceCategory(place, InternalCategoryCategory.MostSpecificWithMetadata) ?? null
    }
    const getAirportCategory = (airport: Airport) => countryCategoriesMap?.get(airport.country ?? "") ?? null

    const handlePhotoCorrected = async (placeId: string, albumId: string, fileName: string, base64Data: string, photoId: string) => createPlaceAlbumPhoto(placeId, albumId, fileName, base64Data, photoId)
        .then(({ batchId }) => refreshPlaceAlbum(placeId, albumId, { batchId }))
        .then(_ => listPlaceAlbumPhotos(placeId, albumId))
        .then(photos => photos.find(photo => photo.id === photoId)!)

    const tripTasks = trip?.tasks?.filter(task => task.actionable) ?? []
    const isTripUpcomingOrCurrent = !!trip && isUpcomingOrCurrentTrip(trip)

    return hasRole(UserRole.TripRead) && (
        <>
            <PageHeader
                name={trip ? getTripFullName(trip) : null}
                categories={[...visitedCountriesMap.values()].sort((a, b) => a.name.localeCompare(b.name, i18n.language))}
                internalAttributes={hasRole(UserRole.TripEdit) ? attributes : undefined}
                onHighlightsRefreshed={hasRole(UserRole.TripHighlightEdit) && places?.some(place => place.dates?.some(date => date.album)) ? (highlightsCount => refreshTripHighlights(highlightsCount)) : undefined}
                onNameChanged={hasRole(UserRole.TripEdit) && isDataLanguage ? updateTripName : undefined}
                onRemoved={hasRole(UserRole.TripEdit) ? removeTrip : undefined} />
            <HighlightCarouselAndPlaceMapAndFlightMapToggleToggle
                entity={trip}
                places={tripPlacesWithoutLayover}
                onlineAgents={onlineAgents}
                flights={trip ? (trip.flights ?? []).filter(flight => flight.registration) : null}
                placeMainCategorySelector={getPlaceCategory}
                airportMainCategorySelector={getAirportCategory}
                onPhotoReplaced={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotoReplacingTriggeredEvent : undefined}
                onPhotoFlagged={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotoFlaggedEvent : undefined}
                onPhotoCorrected={hasRole(UserRole.PlaceAlbumEdit) ? handlePhotoCorrected : undefined}
                onHighlightRemoved={hasRole(UserRole.TripHighlightEdit) ? removeTripHighlight : undefined}
                onMainHighlightUpdated={hasRole(UserRole.TripEdit) ? updateTripMainHighlight : undefined}
                onHighlightTierUpdated={hasRole(UserRole.HighlightEdit) ? updateTripHighlightTier : undefined} />
            <StatisticsPanel statistics={trip ? (trip.statistics ?? []) : null} />
            <TripCalendar
                trip={trip}
                places={tripPlaces}
                onlineAgents={onlineAgents}
                tripCandidates={candidateTrips}
                displayWarnings={hasRole(UserRole.PortalWarningRead)}
                onPhotosAdded={hasRole(UserRole.PlaceAlbumEdit) && !(trip && isTripCandidate(trip)) ? publishPhotosUploadingTriggeredEvent : undefined}
                onNoteAdded={hasRole(UserRole.TripNoteEdit) ? createTripNote : undefined}
                onNoteRemoved={hasRole(UserRole.TripNoteEdit) ? removeTripNote : undefined}
                onTripMoved={hasRole(UserRole.TripEdit) ? moveTrip : undefined}
                onTripLoaded={hasRole(UserRole.TripEdit) ? loadTrip : undefined} />
            <PlaceTileGrid
                places={tripPlacesWithoutLayover?.filter(place => place.dates?.some(date => date?.start < Date.now() / 1000)) ?? null}
                placeMainCategorySelector={getPlaceCategory} />
            {hasRole(UserRole.TripExpenseRead) && !(trip && isTripCandidate(trip)) && (
                <ExpenseSummary
                    expenses={trip ? (trip.expenses ?? []) : null}
                    subscriptions={subscriptions}
                    vouchers={vouchers}
                    debtorCandidates={debtorCandidates}
                    expenseCandidates={trip && isPastTrip(trip) ? [] : [
                        ...(trip?.flights?.map(flight => ({ type: ExpenseType.Flight, description: `${flight.from?.shortName} - ${flight.to?.shortName}` })) ?? []),
                        ...(trip?.stays?.map(stay => ({ type: ExpenseType.Hotel, description: stay.name })) ?? []),
                        ...(trip?.carRentals?.map(carRental => ({ type: ExpenseType.Car, description: carRental.model })) ?? [])
                    ]}
                    onExpenseCreated={hasRole(UserRole.TripExpenseEdit) ? createTripExpense : undefined}
                    onExpenseDescriptionUpdated={hasRole(UserRole.TripExpenseEdit) ? updateTripExpenseDescription : undefined}
                    onExpenseValueUpdated={hasRole(UserRole.TripExpenseEdit) ? updateTripExpenseValue : undefined}
                    onExpenseRemoved={hasRole(UserRole.TripExpenseEdit) ? removeTripExpense : undefined}
                    onVoucherValueUpdated={hasRole(UserRole.VoucherEdit) ? updateVoucherValue : undefined}
                    onVoucherRemoved={hasRole(UserRole.VoucherEdit) ? removeVoucher : undefined} />
            )}
            {hasRole(UserRole.TripNoteRead) && (!trip || (trip.notes?.length ?? 0) > 0 || isTripUpcomingOrCurrent) && (
                <NoteGroupCardGrid
                    rowSize={3}
                    notes={trip ? (trip.notes ?? []) : null}
                    onNoteCreated={hasRole(UserRole.TripNoteEdit) ? createTripNote : undefined}
                    onNoteContentUpdated={hasRole(UserRole.TripNoteEdit) ? updateTripNoteContent : undefined}
                    onNoteRemoved={hasRole(UserRole.TripNoteEdit) ? removeTripNote : undefined} />
            )}
            {hasRole(UserRole.TripTaskRead) && trip && (tripTasks.length > 0 || isTripUpcomingOrCurrent) && (
                <TaskCardBoard
                    tasks={tripTasks}
                    availableTrips={[trip]}
                    onTaskCreated={hasRole(UserRole.TripTaskEdit) ? createTripTask : undefined}
                    onTaskTitleAndDescriptionUpdated={hasRole(UserRole.TripTaskEdit) ? ((taskId, title, description) => updateTripTaskTitle(trip.id, taskId, title, description)) : undefined}
                    onTaskPriorityUpdated={hasRole(UserRole.TripTaskEdit) ? ((taskId, priority) => updateTripTaskPriority(trip.id, taskId, priority)) : undefined}
                    onTaskRemoved={hasRole(UserRole.TripTaskEdit) ? ((taskId) => removeTripTask(trip.id, taskId)) : undefined} />
            )}
            <TripNavigation
                trip={trip}
                trips={regularTrips}
                canDisplayFutureTrips={hasRole(UserRole.PortalFutureRead)} />
        </>
    )
}
