import { startOfDay } from "date-fns"
import { useTranslation } from "react-i18next"
import { useParams } from "react-router"

import { createPlaceAlbumPhoto, listPlaceAlbumPhotos, refreshPlaceAlbum } from "../clients/coreClient"
import CardGrid from "../components/CardGrid"
import DayCard from "../components/DayCard"
import ExpenseSummary from "../components/ExpenseSummary"
import HighlightCarouselAndPlaceMapAndFlightMapToggleToggle from "../components/HighlightCarouselAndPlaceMapAndFlightMapToggleToggle.tsx"
import PageHeader from "../components/PageHeader"
import StatisticsPanel from "../components/StatisticsPanel"
import TripTable from "../components/TripTable"
import TripTileGrid from "../components/TripTileGrid"
import { useAuth } from "../contexts/AuthContext"
import { useConfiguration } from "../contexts/ConfigContext"
import { useCountryCategoriesMap } from "../hooks/useCountryCategoriesMap.ts"
import { useEvents } from "../hooks/useEvents"
import { useOnlineAgents } from "../hooks/useOnlineAgents.ts"
import { usePublicHolidays } from "../hooks/usePublicHolidays"
import { useRegularTrips } from "../hooks/useRegularTrips"
import { useTimeFilteredRegularPlaces } from "../hooks/useTimeFilteredRegularPlaces"
import { useYear } from "../hooks/useYear"
import type { Category, Place } from "../types/CoreSwaggerTypes.ts"
import {
    type Airport,
    CategoryCategory,
    PlaceIncludedEntity,
    TripIncludedEntity,
    UserRole
} from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { filterPlaceDates, getPlaceCategory as doGetPlaceCategory } from "../utils/placeUtils.ts"
import { getDayOfYear, getZonedDate } from "../utils/timeUtils.ts"
import { getCalendarEvents, isCurrentTrip, isFutureTrip, isPastTrip } from "../utils/tripUtils.ts"

export { loader } from "../loaders/yearLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Entity, queryKey: ["getYear", "$year"], nameField: "id" } as const }

export default function YearPage() {
    const { year: yearParameter } = useParams()
    const { hasRole } = useAuth()
    const { t, i18n } = useTranslation()
    const { publishPhotoReplacingTriggeredEvent, publishPhotoFlaggedEvent, publishPhotosUploadingTriggeredEvent } = useEvents()
    const { configuration } = useConfiguration()

    const { year, removeYearHighlight, updateYearMainHighlight, updateYearHighlightTier, refreshYearHighlights } = useYear(Number(yearParameter))
    const { places } = useTimeFilteredRegularPlaces({ year: Number(yearParameter), include: [PlaceIncludedEntity.Dates, PlaceIncludedEntity.Categories, PlaceIncludedEntity.Notes] })
    const { trips: yearTrips } = useRegularTrips({ year: Number(yearParameter), include: [TripIncludedEntity.Expenses, TripIncludedEntity.Flights] })
    const countryCategoriesMap = useCountryCategoriesMap()
    const futureTrips = yearTrips?.filter(trip => isFutureTrip(trip)) ?? null
    const { isFreeDay } = usePublicHolidays(futureTrips?.at(-1)?.year)
    const onlineAgents = useOnlineAgents()

    const flights = (yearTrips ?? []).flatMap(trip => trip.flights ?? []).filter((f): f is NonNullable<typeof f> => f != null).filter(flight => flight.registration)
    const timezone = configuration?.homeLocation?.timezone
    const placesWithoutTrip = places?.map(place => filterPlaceDates(place, date => !date.trip))?.filter(place => (place.dates?.length ?? 0) > 0)
    const days = Array.from(new Set(placesWithoutTrip?.flatMap(p => p.dates?.map(d => startOfDay(getZonedDate(d.start, timezone ?? "")).getTime()) ?? [])))
        .sort((a, b) => a - b).map(timestamp => new Date(timestamp))

    const visitedCountriesMap = new Map(places?.map(place => doGetPlaceCategory(place, CategoryCategory.Country))
        ?.filter((c): c is NonNullable<typeof c> => c != null)?.map(category => [category.name, category]))

    const attributes: Record<string, string | number | undefined> = {
        [t("year.attribute.highlightsCount")]: year?.highlights?.length
    }

    const getPlaceCategory = (place: Place): Category | null => countryCategoriesMap?.get(place?.country ?? "") ?? null
    const getAirportCategory = (airport: Airport) => countryCategoriesMap?.get(airport.country ?? "") ?? null

    const handlePhotoCorrected = async (placeId: string, albumId: string, fileName: string, base64Data: string, photoId: string) => createPlaceAlbumPhoto(placeId, albumId, fileName, base64Data, photoId)
        .then(({ batchId }) => refreshPlaceAlbum(placeId, albumId, { batchId }))
        .then(_ => listPlaceAlbumPhotos(placeId, albumId))
        .then(photos => photos.find(photo => photo.id === photoId)!)

    // TODO: Introduce Calendar instead of CardGrid, use TripCalendar as base. Also make sure that loading tail spins are displayed correctly.
    return hasRole(UserRole.YearRead) && (
        <>
            <PageHeader
                name={yearParameter ?? null}
                categories={[...visitedCountriesMap.values()].sort((a, b) => a.name.localeCompare(b.name, i18n.language))}
                internalAttributes={hasRole(UserRole.YearEdit) ? attributes : undefined}
                onHighlightsRefreshed={hasRole(UserRole.YearHighlightEdit) && yearTrips?.some(trip => trip.mainHighlight) ? (highlightsCount => refreshYearHighlights(highlightsCount)) : undefined}
            />
            <HighlightCarouselAndPlaceMapAndFlightMapToggleToggle
                entity={year}
                places={places}
                onlineAgents={onlineAgents}
                flights={flights}
                placeMainCategorySelector={getPlaceCategory}
                airportMainCategorySelector={getAirportCategory}
                onPhotoReplaced={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotoReplacingTriggeredEvent : undefined}
                onPhotoFlagged={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotoFlaggedEvent : undefined}
                onPhotoCorrected={hasRole(UserRole.PlaceAlbumEdit) ? handlePhotoCorrected : undefined}
                onHighlightRemoved={hasRole(UserRole.YearHighlightEdit) ? removeYearHighlight : undefined}
                onMainHighlightUpdated={hasRole(UserRole.YearEdit) ? updateYearMainHighlight : undefined}
                onHighlightTierUpdated={hasRole(UserRole.HighlightEdit) ? updateYearHighlightTier : undefined} />
            <StatisticsPanel statistics={year ? (year.statistics ?? []) : null} />
            {hasRole(UserRole.PortalFutureRead) && (
                <TripTable
                    trips={futureTrips}
                    isFreeDay={isFreeDay} />
            )}
            <TripTileGrid trips={yearTrips?.filter(trip => isPastTrip(trip))?.slice()?.reverse() ?? null} />
            <CardGrid rowSize={4}>
                {days?.map((day, index) => (
                    <DayCard
                        key={index}
                        day={day}
                        onlineAgents={onlineAgents}
                        events={placesWithoutTrip ? getCalendarEvents(day, [], [], placesWithoutTrip, timezone) as Parameters<typeof DayCard>[0]["events"] : null}
                        fitness={year?.fitness ? year.fitness[getDayOfYear(day)] : undefined}
                        timezone={timezone}
                        displayWarnings={hasRole(UserRole.PortalWarningRead)}
                        onPhotosAdded={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotosUploadingTriggeredEvent : undefined} />
                ))}
            </CardGrid>
            {hasRole(UserRole.TripExpenseRead) && (
                <ExpenseSummary expenses={yearTrips?.filter(trip => isPastTrip(trip) || isCurrentTrip(trip))?.flatMap(trip => trip.expenses ?? []) ?? null} />
            )}
        </>
    )
}
