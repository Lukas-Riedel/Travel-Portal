import { startOfDay } from "date-fns"
import { Battery, Bed, Clock, Earth, House, LocateFixedIcon, LocateOffIcon, Moon, Sun, SunMoon } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { TailSpin } from "react-loader-spinner"

import { useConfiguration } from "../contexts/ConfigContext"
import { useCachedCoordinates } from "../hooks/useCachedCoordinates.ts"
import { useFormatters } from "../hooks/useFormatters.ts"
import type { BridgeXDeviceData } from "../types/BridgeXDeviceData.ts"
import type { Coordinates } from "../types/Coordinates.ts"
import type { Trip } from "../types/CoreSwaggerTypes.ts"
import { type Date as PlaceDate, type Flight, type Note, type Place } from "../types/CoreSwaggerTypes.ts"
import { CategoryCategory } from "../types/CoreSwaggerTypes.ts"
import type { SpecificDevice } from "../types/SpecificDevice.ts"
import type { UseDevicesResults } from "../types/UseDevicesResult.ts"
import { getHaversineDistance } from "../utils/geocodingUtils.ts"
import { getMapLink } from "../utils/navigationUtils.ts"
import { getPlaceCategory } from "../utils/placeUtils.ts"
import { getSunAltitude } from "../utils/sunUtils.ts"
import {
    formatDateRange,
    formatTimestamp,
    getCurrentHour,
    getCurrentTimestamp,
    getTimezoneOrDefault,
    getTripDays,
    getZonedDate,
    isTodayOrFutureDay,
    ONE_DAY_SECONDS
} from "../utils/timeUtils.ts"
import {
    getCalendarEvents,
    getTripCarRentals,
    getTripPublicHoliday,
    getTripStay,
    isCurrentTrip
} from "../utils/tripUtils.ts"
import AppLink from "./AppLink.tsx"
import CategoryFlag from "./CategoryFlag.tsx"
import DayCard from "./DayCard.tsx"

const SUNSET_OR_SUNRISE_SUN_ALTITUDE_THRESHOLD = 10
const HOTEL_STANDARD_CHECK_OUT_HOUR = 10
const TRIP_PROGRESS_THRESHOLD_PERCENT = 10
const LOCATION_UNAVAILABLE_THRESHOLD_SECONDS = 1800

interface TripSummaryProps {
    trip: Trip | null
    places: Place[] | null
    onlineAgents: UseDevicesResults
    lastSeenBridgeXDevice?: SpecificDevice<BridgeXDeviceData>
    displayDeviceData?: boolean
    displayWarnings?: boolean
    onNoteAdded?: (content: string) => Promise<Note>
    onNoteRemoved?: (noteId: string) => Promise<void>
    onPhotosAdded?: (agentId: string, placeId: string, placeName: string, path: string, sendNotification: boolean, albumId?: string, timestamp?: number, mainPhotoPosition?: number) => Promise<void>
}

export default function TripSummary({ trip, places, onlineAgents, lastSeenBridgeXDevice, displayDeviceData, displayWarnings, onNoteAdded, onNoteRemoved, onPhotosAdded }: TripSummaryProps) {
    const { configuration } = useConfiguration()
    const { t } = useTranslation()
    const { formatRefreshedBefore } = useFormatters()
    const getCachedCoordinates = useCachedCoordinates()

    const currentSunAltitude = lastSeenBridgeXDevice?.data?.latitude && lastSeenBridgeXDevice?.data?.longitude ? Math.round(getSunAltitude(getCurrentTimestamp(), lastSeenBridgeXDevice.data as Coordinates)) : undefined
    const SunAltitudeIcon = currentSunAltitude && currentSunAltitude > SUNSET_OR_SUNRISE_SUN_ALTITUDE_THRESHOLD ? Sun : currentSunAltitude && currentSunAltitude < (-1) * SUNSET_OR_SUNRISE_SUN_ALTITUDE_THRESHOLD ? Moon : SunMoon

    const [timezone, setTimezone] = useState<string | undefined>(undefined)

    const [dayCardsCount, setDayCardsCount] = useState(3)
    const summaryRef = useRef<HTMLDivElement | null>(null)

    const hasTrip = !!trip

    useEffect(() => {
        const summary = summaryRef.current
        if (!summary) {
            return
        }

        const updateDayCardsCount = () => {
            const width = summary.getBoundingClientRect().width
            setDayCardsCount(width < 696 ? 1 : width < 968 ? 2 : 3)
        }
        const resizeObserver = new ResizeObserver(updateDayCardsCount)

        resizeObserver.observe(summary)
        updateDayCardsCount()

        return () => resizeObserver.disconnect()
    }, [hasTrip])

    const days = trip && getTripDays(trip, places ?? undefined, configuration?.homeLocation?.timezone)?.filter(date => isTodayOrFutureDay(date, timezone ?? configuration?.homeLocation?.timezone))

    const tripPlacesWithoutLayover = trip && places?.filter(place => !place.dates?.some(date => date?.layover))
    const countryCategories = [...new Map(tripPlacesWithoutLayover?.map(place => getPlaceCategory(place, CategoryCategory.Country))
        ?.filter((c): c is NonNullable<typeof c> => c != null)?.map(category => [category.name, category])).values()].sort((a, b) => a.name.localeCompare(b.name))

    const [targetLocation, setTargetLocation] = useState<Coordinates | null>(null)

    // TODO: Make this expression more readable.
    const targetAddress = useMemo(() => trip ? getTripStay(trip, startOfDay(getZonedDate(new Date(Date.now() - 1000 * (getCurrentHour(lastSeenBridgeXDevice?.data?.timezone) < HOTEL_STANDARD_CHECK_OUT_HOUR ? ONE_DAY_SECONDS : 0)), getTimezoneOrDefault(configuration?.homeLocation?.timezone))), configuration?.homeLocation?.timezone)?.address : undefined,
        [trip, lastSeenBridgeXDevice?.data?.timezone, configuration?.homeLocation?.timezone])

    useEffect(() => {
        if (!targetAddress) {
            setTargetLocation(null)
            return
        }

        let isMounted = true
        getCachedCoordinates(targetAddress).then(coordinates => {
            if (isMounted) {
                setTargetLocation(coordinates)
            }
        })

        return () => {
            isMounted = false
        }
    }, [targetAddress])

    const tripProgress = trip && isCurrentTrip(trip, configuration?.homeLocation?.timezone) ? Math.min(Math.max(((getCurrentTimestamp() - (trip.start ?? 0)) / ((trip.end ?? 1) - (trip.start ?? 0))) * 100, 0), 100) : undefined

    if (!trip) {
        return (
            <div className="flex justify-center items-center min-h-[200px]">
                <TailSpin
                    color="black"
                    height={64}
                    width={64} />
            </div>
        )
    }

    return (
        <div
            ref={summaryRef}
            className="relative w-full grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] items-center gap-4 bg-white p-3 my-4 text-sm">
            <div className="flex flex-col items-center justify-center text-center">
                {countryCategories && (
                    <div className="flex">
                        {countryCategories.map(category => (
                            <CategoryFlag
                                key={category.id}
                                category={category}
                                className="w-7 object-cover mx-1.5 flex-shrink-0" />
                        ))}
                    </div>
                )}
                <AppLink
                    to={trip}
                    className="my-2 text-2xl font-semibold">
                    {trip.name}
                </AppLink>
                {trip.start && trip.end && (
                    <div className="text-xl text-gray-700">
                        {formatDateRange(trip.start, trip.end - 1, t("general.format.date.year.included"), configuration?.homeLocation?.timezone)}
                    </div>
                )}
                {lastSeenBridgeXDevice && (displayDeviceData || isCurrentTrip(trip, configuration?.homeLocation?.timezone)) && (
                    <>
                        {lastSeenBridgeXDevice.lastSeen + LOCATION_UNAVAILABLE_THRESHOLD_SECONDS > getCurrentTimestamp() ? (
                            <div className="flex items-center justify-center w-full text-green-600 space-x-1 mt-4 link-hover hover:text-green-400">
                                <LocateFixedIcon size={16} />
                                {lastSeenBridgeXDevice.data.address?.address ? (
                                    <a
                                        className="text-xs truncate"
                                        href={getMapLink(lastSeenBridgeXDevice.data.address?.address)}
                                        target="_blank"
                                        rel="noopener noreferrer">
                                        {lastSeenBridgeXDevice?.data?.address?.name}
                                    </a>
                                ) : (
                                    <span className="text-xs truncate">
                                        {lastSeenBridgeXDevice?.data?.address?.name}
                                    </span>
                                )}
                            </div>
                        ) : (
                            <div className="flex items-center justify-center w-full text-red-600 space-x-1 mt-6 link-hover hover:text-red-400">
                                <LocateOffIcon size={16} />
                                {lastSeenBridgeXDevice.data.address?.address ? (
                                    <a
                                        className="text-xs truncate"
                                        href={getMapLink(lastSeenBridgeXDevice.data.address?.address)}
                                        target="_blank"
                                        rel="noopener noreferrer">
                                        {lastSeenBridgeXDevice?.data?.address?.name}
                                    </a>
                                ) : (
                                    <span className="text-xs truncate">
                                        {lastSeenBridgeXDevice?.data?.address?.name}
                                    </span>
                                )}
                            </div>
                        )}
                        <ul className="text-[10px] text-gray-500 mt-2 space-y-0.5">
                            {/** TODO: Rewrite to a list of components being joined by a delimiter component. */}
                            <li className="flex justify-center items-center space-x-1.5">
                                {lastSeenBridgeXDevice.data.timezone && (
                                    <div className="flex items-center space-x-1">
                                        <Clock className="w-3 h-3" />
                                        <span className="whitespace-nowrap">
                                            {formatTimestamp(getCurrentTimestamp(), t("general.format.time"), lastSeenBridgeXDevice.data.timezone)}
                                        </span>
                                    </div>
                                )}
                                {currentSunAltitude != null && (
                                    <>
                                        <span>|</span>
                                        <div className="flex items-center space-x-1">
                                            <SunAltitudeIcon className="w-3 h-3" />
                                            <span className="whitespace-nowrap">
                                                {currentSunAltitude}°
                                            </span>
                                        </div>
                                    </>
                                )}
                                {lastSeenBridgeXDevice.data.battery && (
                                    <>
                                        <span>|</span>
                                        <div className="flex items-center space-x-1">
                                            <Battery className="w-3 h-3" />
                                            <span className="whitespace-nowrap">
                                                {Math.round(lastSeenBridgeXDevice.data.battery)}%
                                            </span>
                                        </div>
                                    </>
                                )}
                                {targetLocation && lastSeenBridgeXDevice.data.latitude && lastSeenBridgeXDevice.data.longitude && (
                                    <>
                                        <span>|</span>
                                        <Bed className="w-3 h-3" />
                                        <span className="whitespace-nowrap">
                                            {Math.round(getHaversineDistance(targetLocation, lastSeenBridgeXDevice.data as Coordinates))} km
                                        </span>
                                    </>
                                )}
                                {configuration?.homeLocation && lastSeenBridgeXDevice.data.latitude && lastSeenBridgeXDevice.data.longitude && (
                                    <>
                                        <span>|</span>
                                        <House className="w-3 h-3" />
                                        <span className="whitespace-nowrap">
                                            {Math.round(getHaversineDistance(configuration.homeLocation, lastSeenBridgeXDevice.data as Coordinates))} km
                                        </span>
                                    </>
                                )}
                            </li>
                            <li className="text-center">
                                {formatRefreshedBefore(lastSeenBridgeXDevice.lastSeen)}
                            </li>
                        </ul>
                        {tripProgress !== undefined && (
                            <div className="w-full mt-4">
                                <div className="w-full h-4 bg-gray-200 rounded-full dark:bg-gray-700 relative">
                                    <div
                                        className="h-4 bg-blue-500 rounded-full transition-all duration-500 ease-out flex items-center justify-center"
                                        style={{ width: `${tripProgress}%` }}>
                                        {tripProgress > TRIP_PROGRESS_THRESHOLD_PERCENT && (
                                            <span className="text-[10px] text-white leading-none">
                                                {Math.round(tripProgress)}%
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
            {days?.map((day, index) => (
                <DayCard
                    key={index}
                    day={day}
                    onlineAgents={onlineAgents}
                    events={(places && getCalendarEvents(day, trip?.flights, trip?.watchedFlights, places, timezone) as (Flight | (Place & PlaceDate))[]) ?? null}
                    stay={trip ? getTripStay(trip, day, configuration?.homeLocation?.timezone) : undefined}
                    carRentals={trip ? getTripCarRentals(trip, day, configuration?.homeLocation?.timezone) : undefined}
                    fitness={trip?.fitness?.[(day.getTime() - startOfDay(getZonedDate(trip?.start ?? 0, getTimezoneOrDefault(configuration?.homeLocation?.timezone))).getTime()) / (ONE_DAY_SECONDS * 1000)]}
                    noteSelector={prefix => trip?.notes?.filter(note => note.content.startsWith(prefix))?.map(note => ({ ...note, content: note.content.substring(prefix.length) })) ?? []}
                    publicHoliday={getTripPublicHoliday(trip, day)}
                    timezone={timezone}
                    displayWarnings={displayWarnings}
                    onNoteAdded={onNoteAdded}
                    onNoteRemoved={onNoteRemoved}
                    onPhotosAdded={onPhotosAdded} />
            ))?.filter(Boolean)?.slice(0, dayCardsCount)}
            <button
                onClick={() => setTimezone(previous => previous ? undefined : configuration?.homeLocation?.timezone)}
                className="absolute bottom-5 right-5 btn-chip">
                {timezone ? (
                    <Earth size={16} />
                ) : (
                    <House size={16} />
                )}
            </button>
        </div>
    )
}
