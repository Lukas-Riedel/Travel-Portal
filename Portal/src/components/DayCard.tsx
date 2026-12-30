import { format, isSameDay } from "date-fns"
import { toZonedTime } from "date-fns-tz"
import {
    Bed,
    Car,
    Copy,
    Footprints,
    ImagePlus,
    MapPin,
    NotebookPen,
    OctagonAlert,
    PartyPopper,
    Plane,
    PlaneTakeoff,
    Ship,
    Sunrise,
    Sunset,
    Trash2,
    Upload
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import ReactMarkdown from "react-markdown"

import { useTimezone } from "../contexts/TimezoneContext.tsx"
import { useFormatters } from "../hooks/useFormatters.ts"
import { useLocale } from "../hooks/useLocale.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import type { Coordinates } from "../types/Coordinates.ts"
import {
    type Album,
    type CarRental,
    type Date as PlaceDate,
    type Fitness,
    type Flight,
    type Note,
    type Place,
    type PublicHoliday,
    type Stay,
    type TripIdentifier
} from "../types/CoreSwaggerTypes.ts"
import type { UseDevicesResults } from "../types/UseDevicesResult.ts"
import { getEntityPrettyName } from "../utils/formattingUtils.ts"
import { getFlightLink, getMapLink, getSatelliteLink } from "../utils/navigationUtils.ts"
import { getSunAltitude, getSunrise, getSunset } from "../utils/sunUtils.ts"
import { formatTimestamp, getCurrentTimestamp, getDayIndex } from "../utils/timeUtils.ts"
import AppLink from "./AppLink.tsx"
import Card from "./Card.tsx"
import ClientOnly from "./ClientOnly.tsx"
import LoadingCard from "./LoadingCard.tsx"
import Tooltip from "./Tooltip.jsx"
import WeatherSummary from "./WeatherSummary.tsx"

const SUN_ALTITUDE_THRESHOLD = 20
const PRECIPITATION_PROBABILITY_THRESHOLD = 50
const PRECIPITATION_TOTAL_THRESHOLD = 0.1

type DayEvent = Flight | (Place & PlaceDate)

const isFlight = (event: DayEvent): event is Flight => "from" in event && "to" in event
const isPlace = (event: DayEvent): event is Place & PlaceDate => "name" in event && !("from" in event)

interface DayCardProps {
    day: globalThis.Date | null
    events: DayEvent[] | null
    onlineAgents: UseDevicesResults
    stay?: Stay
    carRentals?: CarRental[]
    fitness?: Fitness
    publicHoliday?: PublicHoliday
    timezone?: string
    displayWarnings?: boolean
    noteSelector?: (prefix: string) => Note[]
    onPhotosAdded?: (agentId: string, placeId: string, placeName: string, path: string, sendNotification: boolean, replaceExisting: boolean, albumId?: string, timestamp?: number, mainPhotoPosition?: number) => Promise<void>
    onNoteRemoved?: (noteId: string) => Promise<void>
    onNoteAdded?: (content: string) => Promise<Note>
}

export default function DayCard({ day, events, onlineAgents, stay, carRentals, fitness, publicHoliday, timezone, displayWarnings, noteSelector, onPhotosAdded, onNoteRemoved, onNoteAdded }: DayCardProps) {
    const { t } = useTranslation()
    const locale = useLocale()
    const deviceTimezone = useTimezone()
    const { formatDuration, formatSteps, formatKilometers } = useFormatters()
    const { showCreateNoteToast, showRemoveNoteToast, showUploadPhotosToast, showCopyDayItineraryToast } = usePredefinedUserInput()

    const notePrefix = day ? `${format(day, t("general.format.date.year.excluded"), { locale: locale })} ` : ""
    const notes = noteSelector && notePrefix ? noteSelector(notePrefix) : []

    const isExactDate = day ? day.getFullYear() > 1970 : false

    const doFormatTimestamp = (timestamp: number, timestampTimezone: string) => formatTimestamp(timestamp, t("general.format.time"), timezone || timestampTimezone)

    const getSunriseTime = () => {
        if (!events) {
            return null
        }

        const sunrise = events.filter(event => isPlace(event)).filter(event => event.start > getCurrentTimestamp()).map(event => {
            const sunriseTimestamp = getSunrise(event.start, event)
            if (!sunriseTimestamp) {
                return null
            }

            return doFormatTimestamp(sunriseTimestamp, event.timezone)
        }).filter(Boolean)[0]

        return sunrise
    }

    const getSunsetTime = () => {
        if (!events) {
            return null
        }

        const sunset = events.filter(event => isPlace(event)).filter(event => event.start > getCurrentTimestamp()).map(event => {
            const sunsetTimestamp = getSunset(event.start, event)
            if (!sunsetTimestamp) {
                return null
            }

            return doFormatTimestamp(sunsetTimestamp, event.timezone)
        }).filter(Boolean).at(-1)

        return sunset
    }

    const getDayLabel = () => {
        if (!day) {
            return null
        }

        return isExactDate
            ? format(day, t("general.format.day.year.excluded"), { locale: locale })
            : `${t("general.label.day")} ${getDayIndex(day)}`
    }

    const sunriseTime = getSunriseTime()
    const sunsetTime = getSunsetTime()
    const dayLabel = getDayLabel()

    const handleNoteRemoved = (note: Note) => {
        if (onNoteRemoved) {
            showRemoveNoteToast(() => onNoteRemoved(note.id))
        }
    }

    const handleNoteCreated = () => {
        if (onNoteAdded) {
            showCreateNoteToast((content: string) => onNoteAdded(notePrefix + content))
        }
    }

    const handleDayItineraryCopied = () => {
        const formatDayEvent = (dayEvent: DayEvent): string | null => {
            if (isPlace(dayEvent)) {
                return `${dayEvent.name} (${formatTimestamp(dayEvent.start, t("general.format.datetime.year.excluded"), timezone || dayEvent.timezone)} - ${formatTimestamp(dayEvent.end, t("general.format.datetime.year.excluded"), timezone || dayEvent.timezone)})`
            }
            if (isFlight(dayEvent)) {
                return `${dayEvent.from.shortName} - ${dayEvent.to.shortName} (${formatTimestamp(dayEvent.start, t("general.format.datetime.year.excluded"), timezone || dayEvent.from.timezone || deviceTimezone)} - ${formatTimestamp(dayEvent.end, t("general.format.datetime.year.excluded"), timezone || dayEvent.to.timezone || deviceTimezone)})`
            }
            return null
        }

        showCopyDayItineraryToast(() => navigator.clipboard.writeText((events ?? []).map(formatDayEvent).filter(Boolean).join("\n")))
    }

    const handlePhotosAdded = (placeId: string, placeName: string, albumId?: string, placeTimezone?: string, timestamp?: number, sendNotification?: boolean, trip?: TripIdentifier) => {
        if (onPhotosAdded && onlineAgents) {
            showUploadPhotosToast(onlineAgents, (path: string, agentId: string, sendNotification: boolean, replaceExisting: boolean, mainPhotoPosition?: number) =>
                onPhotosAdded(agentId, placeId, placeName, path, sendNotification, replaceExisting, albumId, timestamp, mainPhotoPosition), !!albumId, sendNotification, trip && timestamp ? `${trip.year}/${trip.name} ${trip.year}/${placeName} ${formatTimestamp(timestamp, t("general.format.date.year.included"), placeTimezone ?? deviceTimezone)}` : undefined)
        }
    }

    const renderDescriptionRow = (color: string, items: (string | React.ReactElement | false | null | undefined)[]) => {
        const filteredItems = items.filter(Boolean)
        return filteredItems.length > 0 && (
            <div className={`flex items-center text-xs ${color} space-x-1`}>
                {filteredItems.map((value, index) => (
                    <span key={index}>
                        {index > 0 && <span> • </span>}
                        <span>
                            {value}
                        </span>
                    </span>
                ))}
            </div>
        )
    }

    const requiresAttention = (event: DayEvent) => {
        if (!displayWarnings || event.start <= getCurrentTimestamp()) {
            return false
        }

        if (isFlight(event)) {
            if (!event.flight) {
                return true
            }
        }

        if (isPlace(event)) {
            if (getSunAltitude(event.start, event) < SUN_ALTITUDE_THRESHOLD ||
                getSunAltitude(event.end, event) < SUN_ALTITUDE_THRESHOLD) {
                return true
            }

            if (event.weather?.some(w => (w.precipitation?.probability ?? 0) > PRECIPITATION_PROBABILITY_THRESHOLD && (w.precipitation?.total ?? 0) > PRECIPITATION_TOTAL_THRESHOLD)) {
                return true
            }
        }

        return false
    }

    const getColor = (event: DayEvent, color: string) => requiresAttention(event) ? "text-red-600" : color
    const getHoverColor = (event: DayEvent, hoverColor: string) => requiresAttention(event) ? "hover:text-red-300" : hoverColor

    if (!day || !events) {
        return (
            <LoadingCard />
        )
    }

    // TODO: Split to smaller components (like WeatherSummary)?
    return (
        <Card className={`h-full flex flex-col ${day && isSameDay(day, toZonedTime(new Date(), deviceTimezone)) && "bg-gray-100 border border-gray-400 text-gray-900 shadow-lg"}`}>
            <div className="mb-4">
                <div className="flex justify-between items-start">
                    <div className="group relative inline-flex items-center shrink-0">
                        {dayLabel && (
                            <span className={`font-bold whitespace-nowrap leading-none transition-opacity duration-200 text-gray-900 ${isExactDate && "group-hover:opacity-0"}`}>
                                {dayLabel}
                            </span>
                        )}
                        {isExactDate && (
                            <div className="absolute inset-0 flex items-center space-x-1 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity duration-200">
                                {onNoteAdded && (
                                    <button
                                        onClick={handleNoteCreated}
                                        className="p-1 btn-icon" >
                                        <NotebookPen size={15} />
                                    </button>
                                )}
                                <button
                                    onClick={handleDayItineraryCopied}
                                    className="p-1 btn-icon" >
                                    <Copy size={15} />
                                </button>
                            </div>
                        )}
                    </div>
                    {(stay || (carRentals && carRentals.length > 0)) && (
                        <div className="flex flex-col items-end min-w-0 ml-4 space-y-1">
                            {stay && (stay.address ? (
                                <a
                                    href={getMapLink(stay.address)}
                                    className="text-amber-900 text-xs leading-tight text-right break-words hover:underline hover:text-amber-600 transition-colors duration-200"
                                    target="_blank"
                                    rel="noopener noreferrer">
                                    <Bed
                                        size={14}
                                        className="inline mr-1 relative top-[-1px]" />
                                    <span className="whitespace-nowrap mr-1">
                                        {stay.name.split(" ")[0]}
                                        <span className="no-underline text-[0px]"> </span>
                                    </span>
                                    {stay.name.split(" ").slice(1).join(" ")}
                                </a>
                            ) : (
                                <div className="text-cyan-600 text-xs leading-tight text-right break-words">
                                    <Ship
                                        size={14}
                                        className="inline mr-1 relative top-[-1px]" />
                                    <span className="whitespace-nowrap mr-1">
                                        {stay.name.split(" ")[0]}
                                        <span className="no-underline text-[0px]"> </span>
                                    </span>
                                    {stay.name.split(" ").slice(1).join(" ")}
                                </div>
                            ))}
                            {carRentals?.map((carRental, index) => (
                                <div
                                    key={index}
                                    className="text-slate-600 text-xs leading-tight text-right break-words">
                                    <Car
                                        size={14}
                                        className="inline mr-1 relative top-[-1px]" />
                                    {carRental.model}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            <ul className="flex-1 space-y-2">
                {events.map((event, index) => (
                    <li
                        key={index}
                        className="space-y-1">
                        <div className="flex items-center space-x-2">
                            {isFlight(event) && (
                                <>
                                    <span className={getColor(event, "text-sky-600")}>
                                        <PlaneTakeoff size={16} />
                                    </span>
                                    <span className={`font-medium ${getColor(event, "text-sky-600")}`}>
                                        {doFormatTimestamp(event.start, event.from.timezone ?? deviceTimezone)}
                                    </span>
                                    <span className={`whitespace-nowrap ${getColor(event, "text-sky-600")}`}>
                                        {event.from.id ? (
                                            <AppLink
                                                to={event.from}
                                                className={`hover:underline ${getHoverColor(event, "hover:text-sky-300")} transition-colors duration-200`}>
                                                {event.from.shortName}
                                            </AppLink>
                                        ) : (
                                            <a
                                                href={getMapLink(t("airport.format", { name: event.from.shortName }))}
                                                className={`hover:underline ${getHoverColor(event, "hover:text-sky-300")} transition-colors duration-200`}
                                                target="_blank"
                                                rel="noopener noreferrer">
                                                {event.from.shortName}
                                            </a>
                                        )}
                                        {" → "}
                                        {event.to.id ? (
                                            <AppLink
                                                to={event.to}
                                                className={`hover:underline ${getHoverColor(event, "hover:text-sky-300")} transition-colors duration-200`}>
                                                {event.to.shortName}
                                            </AppLink>
                                        ) : (
                                            <a
                                                href={getMapLink(t("airport.format", { name: event.to.shortName }))}
                                                className={`hover:underline ${getHoverColor(event, "hover:text-sky-300")} transition-colors duration-200`}
                                                target="_blank"
                                                rel="noopener noreferrer">
                                                {event.to.shortName}
                                            </a>
                                        )}
                                    </span>
                                    {requiresAttention(event) && (
                                        <span className="text-red-600">
                                            <OctagonAlert size={16} />
                                        </span>
                                    )}
                                </>
                            )}
                            {isPlace(event) && (
                                <>
                                    <a
                                        href={getSatelliteLink(event)}
                                        className={getColor(event, "text-indigo-600")}
                                        target="_blank"
                                        rel="noopener noreferrer">
                                        <MapPin size={16} />
                                    </a>
                                    <div className={`font-medium ${getColor(event, "text-indigo-600")} relative group inline-block`}>
                                        {doFormatTimestamp(event.start, event.timezone)}
                                    </div>
                                    <AppLink
                                        to={event}
                                        className={`${getColor(event, "text-indigo-600")} hover:underline ${getHoverColor(event, "hover:text-indigo-300")} transition-colors duration-200`}>
                                        {getEntityPrettyName(event.name)}
                                    </AppLink>
                                    {requiresAttention(event) && (
                                        <span className="text-red-600">
                                            <OctagonAlert size={16} />
                                        </span>
                                    )}
                                    {onPhotosAdded && (
                                        <button
                                            className={`btn-icon ${getColor(event, "text-indigo-600")}`}
                                            onClick={() => handlePhotosAdded(event.id, event.name, event.album?.id, event.timezone, event.start, event.trip !== undefined, event.trip)}>
                                            <ImagePlus size={16} />
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                        {isFlight(event) && renderDescriptionRow(getColor(event, "text-sky-600"), [
                            formatDuration(event.end - event.start),
                            event.flight && (
                                <a
                                    href={getFlightLink(event.flight)}
                                    className={`hover:underline ${getHoverColor(event, "hover:text-sky-300")} transition-colors duration-200`}
                                    target="_blank"
                                    rel="noopener noreferrer">
                                    {event.flight}
                                </a>
                            ),
                            event.aircraft && (
                                <div className="relative group inline-block hover:cursor-help">
                                    {event.aircraft}
                                    {event.registration && (
                                        <Tooltip>
                                            <Plane size={16} />
                                            {event.registration}
                                        </Tooltip>
                                    )}
                                </div>
                            )
                        ])}
                        {isPlace(event) && event.weather?.length && (
                            <WeatherSummary
                                weather={event.weather}
                                coordinates={event as Coordinates}
                                start={event.start}
                                end={event.end}
                                timezone={timezone || event.timezone} />
                        )}
                        {isPlace(event) && onPhotosAdded && !!event.album?.uploadingStart && !!event.album?.uploadingProgress && (
                            <div className="relative group inline-block hover:cursor-help">
                                {renderDescriptionRow("text-yellow-500", [
                                    (
                                        <>
                                            <div className="flex items-center space-x-1">
                                                <Upload className="w-4 h-4 mr-1 shrink-0" />
                                                <ClientOnly>
                                                    <RemainingUploadTime album={event.album} />
                                                </ClientOnly>
                                            </div>
                                            <Tooltip>
                                                <Upload size={16} />
                                                {t("album.upload.active", { progress: event.album.uploadingProgress })}
                                            </Tooltip>
                                        </>
                                    )
                                ])}
                            </div>
                        )}
                        {isPlace(event) && event.notes && event.notes.length > 0 && getCurrentTimestamp() < event.end && (
                            <ul className="mt-3 text-xs text-gray-500 space-y-2 leading-5">
                                {event.notes.map(note => (
                                    <li
                                        key={note.id}
                                        className="clear-left flex items-center space-x-2">
                                        <NotebookPen className="w-4 h-4 shrink-0" />
                                        <div className="relative group inline-block flex-1 min-w-0 hover:cursor-help">
                                            <div className="truncate [&>p]:inline [&>p]:truncate">
                                                <ReactMarkdown>
                                                    {note.content}
                                                </ReactMarkdown>
                                            </div>
                                            <Tooltip>
                                                <NotebookPen size={16} />
                                                <ReactMarkdown>
                                                    {note.content}
                                                </ReactMarkdown>
                                            </Tooltip>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </li>
                ))}
            </ul>
            {notes && notes.length > 0 && (
                <ul className="mt-3 text-xs text-gray-500 space-y-2 leading-5">
                    {notes.map(note => (
                        <li
                            key={note.id}
                            className="clear-left flex items-center space-x-2">
                            <NotebookPen className="w-4 h-4 shrink-0" />
                            <div className="relative group inline-block flex-1 min-w-0 hover:cursor-help">
                                <div className="truncate [&>p]:inline [&>p]:truncate">
                                    <ReactMarkdown>
                                        {note.content}
                                    </ReactMarkdown>
                                </div>
                                <Tooltip>
                                    <NotebookPen size={16} />
                                    <ReactMarkdown>
                                        {note.content}
                                    </ReactMarkdown>
                                </Tooltip>
                            </div>
                            {onNoteRemoved && (
                                <button
                                    className="btn-icon"
                                    onClick={() => handleNoteRemoved(note)}>
                                    <Trash2 size={16} />
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {fitness && (fitness?.steps ?? 0) > 0 && (
                <>
                    <div className="mt-3 flex items-center text-green-600 space-x-1">
                        <Footprints
                            className="mr-1"
                            size={16} />
                        <span>
                            {formatSteps(fitness.steps)}
                        </span>
                    </div>
                    {renderDescriptionRow("text-green-600", [
                        fitness.distance != null ? formatKilometers(Math.round(fitness.distance) / 1000) : undefined,
                        fitness.seconds != null ? formatDuration(fitness.seconds) : undefined
                    ])}
                </>
            )}
            {publicHoliday && (
                <div className="mt-3 flex items-center text-red-500 text-xs space-x-1">
                    <PartyPopper
                        className="mr-1"
                        size={16} />
                    <span>
                        {publicHoliday.name}
                    </span>
                </div>
            )}
            <div className="mt-3 flex justify-between items-center">
                {sunriseTime && (
                    <div className="flex items-center space-x-1 text-cyan-400">
                        <Sunrise
                            className="mr-1"
                            size={16} />
                        <span>
                            {sunriseTime}
                        </span>
                    </div>
                )}
                {sunsetTime && (
                    <div className="flex items-center space-x-1 text-rose-400">
                        <Sunset
                            className="mr-1"
                            size={16} />
                        <span>
                            {sunsetTime}
                        </span>
                    </div>
                )}
            </div>
        </Card>
    )
}

interface RemainingUploadTimeProps {
    album: Album
}

function RemainingUploadTime({ album }: RemainingUploadTimeProps) {
    const { t } = useTranslation()
    const { formatDuration } = useFormatters()

    const computedRemaining = useMemo(() => {
        const progress = album.uploadingProgress ?? 0
        if (progress > 0 && progress < 100) {
            const elapsed = getCurrentTimestamp() - (album.uploadingStart ?? 0)
            return elapsed * 100 / progress - elapsed
        }
        return null
    }, [album.uploadingProgress, album.uploadingStart])

    const [remaining, setRemaining] = useState(computedRemaining)

    useEffect(() => {
        setRemaining(computedRemaining)
    }, [computedRemaining])

    useEffect(() => {
        const interval = setInterval(() => setRemaining(prev => !prev ? prev : Math.max(0, prev - 1)), 1000)
        return () => clearInterval(interval)
    }, [])

    return remaining ? (
        <span>
            {t("general.time.remaining", { duration: formatDuration(Math.max(0, remaining), true) })}
        </span>
    ) : (
        <span>
            {t("album.upload.finishing")}
        </span>
    )
}
