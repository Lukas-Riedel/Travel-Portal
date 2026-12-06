import { useEffect, useMemo, useRef } from "react"
import { TailSpin } from "react-loader-spinner"
import { useSearchParams } from "react-router"

import PlaceMap from "../components/PlaceMap.jsx"
import PlaceSummaryList from "../components/PlaceSummaryList.jsx"
import StaticMapFrame from "../components/StaticMapFrame.tsx"
import TripSummary from "../components/TripSummary.tsx"
import { useAuth } from "../contexts/AuthContext.jsx"
import { useConfiguration } from "../contexts/ConfigContext.tsx"
import { useCountryCategoriesMap } from "../hooks/useCountryCategoriesMap.ts"
import { useEvents } from "../hooks/useEvents.ts"
import { useLastSeenBridgeXDevice } from "../hooks/useLastSeenBridgeXDevice.ts"
import { useOnlineAgents } from "../hooks/useOnlineAgents.ts"
import { useRegularPlaces } from "../hooks/useRegularPlaces.ts"
import { useTimeFilteredRegularPlaces } from "../hooks/useTimeFilteredRegularPlaces.ts"
import { useUpcomingOrCurrentTrip } from "../hooks/useUpcomingOrCurrentTrip.js"
import { PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import { getHaversineDistance } from "../utils/geocodingUtils.ts"
import { getRecentPlacesLimit, LIMIT_SEARCH_PARAM, RECENT_PLACES_LIMIT_STEP } from "../utils/navigationUtils.ts"
import { getCurrentOrMaximumAllowedTimestamp, getMaximumAllowedTimetamp } from "../utils/timeUtils.ts"
import { isCurrentTrip } from "../utils/tripUtils.ts"

export { loader } from "../loaders/recentPlacesLoader.ts"

const MAX_DISTANCE = 2000

export default function RecentPlacesPage() {
    const { hasRole } = useAuth()
    const { configuration } = useConfiguration()
    const { publishPhotosUploadingTriggeredEvent } = useEvents()

    const [searchParams, setSearchParams] = useSearchParams()
    const currentLimit = getRecentPlacesLimit(searchParams)
    const isFetching = useRef(false)

    const { places } = useRegularPlaces({ include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Excerpt], limit: currentLimit, maxEnd: getCurrentOrMaximumAllowedTimestamp(), sort: PlaceSortingStrategy.ValueOldestWithTrip })
    const { places: allPlaces } = useTimeFilteredRegularPlaces({ sort: PlaceSortingStrategy.ValueScore })
    const countryCategoriesMap = useCountryCategoriesMap()
    const { trip: upcomingOrCurrentTrip, createTripNote, removeTripNote } = useUpcomingOrCurrentTrip()
    const { places: tripPlaces } = useRegularPlaces({ tripId: upcomingOrCurrentTrip?.id, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes] })
    const lastSeenBridgeXDevice = useLastSeenBridgeXDevice()
    const onlineAgents = useOnlineAgents()

    const displayedPlaces = useMemo(() => {
        if (!places?.length) {
            return null
        }

        if (places.length === RECENT_PLACES_LIMIT_STEP) {
            const breakIndex = places.findIndex((place, i) => {
                const prev = places[i - 1]
                return i === 0 || prev == null ? false : getHaversineDistance(place, prev) > MAX_DISTANCE
            })

            return breakIndex === -1 ? places : places.slice(0, breakIndex)
        }

        return places
    }, [places])

    useEffect(() => {
        const onScroll = () => {
            if (isFetching.current) {
                return
            }

            if (window.innerHeight + window.scrollY < document.body.offsetHeight - 100) {
                return
            }

            isFetching.current = true
            setSearchParams(previous => {
                const next = new URLSearchParams(previous)
                next.set(LIMIT_SEARCH_PARAM, String(getRecentPlacesLimit(previous) + RECENT_PLACES_LIMIT_STEP))
                return next
            }, { replace: true, preventScrollReset: true })
            setTimeout(() => {
                isFetching.current = false
            }, 300)
        }

        window.addEventListener("scroll", onScroll)
        return () => window.removeEventListener("scroll", onScroll)
    }, [setSearchParams])

    return hasRole(UserRole.PlaceRead) && (
        <>
            <StaticMapFrame>
                <PlaceMap
                    places={allPlaces}
                    placeMainCategorySelector={place => countryCategoriesMap?.get(place.country ?? "") ?? null}
                />
            </StaticMapFrame>
            {(hasRole(UserRole.PortalFutureRead) || (upcomingOrCurrentTrip && isCurrentTrip(upcomingOrCurrentTrip, configuration?.homeLocation?.timezone))) && (upcomingOrCurrentTrip?.end ?? 0) < getMaximumAllowedTimetamp() && (
                <TripSummary
                    trip={upcomingOrCurrentTrip}
                    places={tripPlaces}
                    onlineAgents={onlineAgents}
                    lastSeenBridgeXDevice={lastSeenBridgeXDevice}
                    displayDeviceData={hasRole(UserRole.PortalFutureRead)}
                    onNoteAdded={hasRole(UserRole.TripNoteEdit) ? createTripNote : undefined}
                    onNoteRemoved={hasRole(UserRole.TripNoteEdit) ? removeTripNote : undefined}
                    onPhotosAdded={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotosUploadingTriggeredEvent : undefined} />
            )}
            <PlaceSummaryList places={displayedPlaces} />
            {displayedPlaces && isFetching.current && (
                <div className="flex justify-center items-center min-h-[400px]">
                    <TailSpin
                        color="black"
                        height={80}
                        width={80} />
                </div>
            )}
        </>
    )
}
