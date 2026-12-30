import { fromUnixTime } from "date-fns"
import { fromZonedTime } from "date-fns-tz"
import { ArrowRightLeft, Calendar, Copy, Earth, House, Upload } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { useConfiguration } from "../contexts/ConfigContext"
import { useTimezone } from "../contexts/TimezoneContext"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import type { Place, Trip } from "../types/CoreSwaggerTypes.ts"
import type { Date as PlaceDate, Flight, Note } from "../types/CoreSwaggerTypes.ts"
import type { UseDevicesResults } from "../types/UseDevicesResult.ts"
import { getGoogleCalendarLink } from "../utils/navigationUtils.ts"
import { formatTimestamp, getTripDays, ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { getCalendarEvents, getTripCarRentals, getTripPublicHoliday, getTripStay } from "../utils/tripUtils.ts"
import CardGrid from "./CardGrid.tsx"
import DayCard from "./DayCard.tsx"

interface TripCalendarProps {
    trip: Trip | null
    places: Place[] | null
    onlineAgents: UseDevicesResults
    tripCandidates?: Trip[] | null
    displayWarnings?: boolean
    onTripMoved?: (start: number) => Promise<Trip>
    onTripLoaded?: (tripId: string) => Promise<Trip>
    onPhotosAdded?: (agentId: string, placeId: string, placeName: string, path: string, sendNotification: boolean, replaceExisting: boolean, albumId?: string, timestamp?: number, mainPhotoPosition?: number) => Promise<void>
    onNoteAdded?: (content: string) => Promise<Note>
    onNoteRemoved?: (noteId: string) => Promise<void>
}

export default function TripCalendar({ trip, places, onlineAgents, tripCandidates, displayWarnings, onTripMoved, onTripLoaded, onPhotosAdded, onNoteAdded, onNoteRemoved }: TripCalendarProps) {
    const { t } = useTranslation()
    const { configuration } = useConfiguration()
    const deviceTimezone = useTimezone()
    const { showMoveTripToast, showLoadTripToast, showCopyTripItineraryToast } = usePredefinedUserInput()

    const [timezone, setTimezone] = useState<string | undefined>(undefined)

    const handleTripMoved = () => {
        if (onTripMoved) {
            showMoveTripToast(start => onTripMoved(Math.round(fromZonedTime(start.toISOString().slice(0, -1), configuration?.homeLocation?.timezone ?? "").getTime() / 1000)))
        }
    }

    const handleTripLoaded = () => {
        if (onTripLoaded) {
            showLoadTripToast(tripCandidates ?? [], onTripLoaded)
        }
    }

    const handleTripItineraryCopied = () => {
        const getItineraryPart = (title: string, items: string[]) => items.length > 0 && `## ${title}\n${items.map(item => `- ${item}`).join("\n")}`

        const convertedPlaces = (places ?? []).flatMap(place => (place.dates ?? []).map(date => ({ text: `${place.name} (${formatTimestamp(date.start, t("general.format.datetime.year.excluded"), place.timezone)} - ${formatTimestamp(date.end, t("general.format.datetime.year.excluded"), place.timezone)})`, start: date.start }))).sort((a, b) => a.start - b.start).map(item => item.text)
        const convertedFlights = [...((trip?.flights ?? [])), ...((trip?.watchedFlights ?? []))].map(flight => `${flight.from.shortName} - ${flight.to.shortName} (${formatTimestamp(flight.start, t("general.format.datetime.year.excluded"), flight.from.timezone ?? deviceTimezone)} - ${formatTimestamp(flight.end, t("general.format.datetime.year.excluded"), flight.to.timezone ?? deviceTimezone)})`)
        const convertedStays = (trip?.stays ?? []).map(stay => `${stay.address} (${formatTimestamp(stay.start, t("general.format.date.year.excluded"), configuration?.homeLocation?.timezone ?? deviceTimezone)} - ${formatTimestamp(stay.end - ONE_DAY_SECONDS, t("general.format.date.year.excluded"), configuration?.homeLocation?.timezone ?? deviceTimezone)})`)
        const convertedCarRentals = (trip?.carRentals ?? []).map(carRental => `${carRental.model} (${formatTimestamp(carRental.start, t("general.format.date.year.excluded"), configuration?.homeLocation?.timezone ?? deviceTimezone)} - ${formatTimestamp(carRental.end - ONE_DAY_SECONDS, t("general.format.date.year.excluded"), configuration?.homeLocation?.timezone ?? deviceTimezone)})`)
        const convertedNotes = (trip?.notes ?? []).map(note => note.content)

        const itineraryParts = [
            getItineraryPart(t("trip.itinerary.places"), convertedPlaces),
            getItineraryPart(t("trip.itinerary.flights"), convertedFlights),
            getItineraryPart(t("trip.itinerary.stays"), convertedStays),
            getItineraryPart(t("trip.itinerary.carRentals"), convertedCarRentals),
            getItineraryPart(t("trip.itinerary.notes"), convertedNotes)
        ]

        showCopyTripItineraryToast(() => navigator.clipboard.writeText(itineraryParts.filter(Boolean).join("\n\n")))
    }

    return (
        <div className="relative w-full my-4">
            <CardGrid rowSize={4}>
                {getTripDays(trip ?? undefined, places ?? undefined, configuration?.homeLocation?.timezone ?? deviceTimezone)?.map((day, index) => (
                    <DayCard
                        key={day.getTime()}
                        day={day}
                        onlineAgents={onlineAgents}
                        events={(places && getCalendarEvents(day, trip?.flights, trip?.watchedFlights, places, timezone) as (Flight | (Place & PlaceDate))[]) ?? null}
                        stay={trip ? getTripStay(trip, day, configuration?.homeLocation?.timezone ?? deviceTimezone) : undefined}
                        carRentals={trip ? getTripCarRentals(trip, day, configuration?.homeLocation?.timezone ?? deviceTimezone) : undefined}
                        noteSelector={prefix => trip?.notes?.filter(note => note.content.startsWith(prefix))?.map(note => ({ ...note, content: note.content.substring(prefix.length) })) ?? []}
                        fitness={trip?.fitness && trip.fitness[index] || undefined}
                        publicHoliday={trip ? getTripPublicHoliday(trip, day) : undefined}
                        timezone={timezone}
                        displayWarnings={displayWarnings}
                        onNoteAdded={onNoteAdded}
                        onNoteRemoved={onNoteRemoved}
                        onPhotosAdded={onPhotosAdded} />
                ))}
            </CardGrid>
            <div className="absolute bottom-3 right-3 flex items-center gap-2 z-50">
                <button
                    onClick={handleTripItineraryCopied}
                    className="btn-chip">
                    <Copy size={16} />
                </button>
                {onTripMoved && (
                    <button
                        onClick={handleTripMoved}
                        className="btn-chip">
                        <ArrowRightLeft size={16} />
                    </button>
                )}
                {onTripLoaded && (
                    <button
                        onClick={handleTripLoaded}
                        className="btn-chip">
                        <Upload size={16} />
                    </button>
                )}
                {onTripMoved && (
                    <button
                        onClick={() => window.open(getGoogleCalendarLink(fromUnixTime(trip?.start ?? 0)), "_blank")}
                        className="btn-chip">
                        <Calendar size={16} />
                    </button>
                )}
                <button
                    onClick={() => setTimezone(previous => previous ? undefined : configuration?.homeLocation?.timezone)}
                    className="btn-chip">
                    {timezone ? (
                        <House size={16} />
                    ) : (
                        <Earth size={16} />
                    )}
                </button>
            </div>
        </div>
    )
}
