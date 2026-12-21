import { Plus } from "lucide-react"
import { useTranslation } from "react-i18next"

import { createScheduledFlight, createWatchedFlight } from "../clients/coreClient.ts"
import FlightCardGrid from "../components/FlightCardGrid.tsx"
import FloatingButton from "../components/FloatingButton.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useAirlines } from "../hooks/useAirlines.ts"
import { useIsDataLanguage } from "../hooks/useIsDataLanguage.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { useRegularTrips } from "../hooks/useRegularTrips.ts"
import { FlightType, TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getAirportLocalTime } from "../utils/timeUtils.ts"

export { loader } from "../loaders/adminFlightsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.flights" } as const }

export default function AdminFlightsPage() {
    const { hasRole } = useAuth()
    const isDataLanguage = useIsDataLanguage()
    const { t } = useTranslation()
    const { showCreateFlightToast } = usePredefinedUserInput()

    const { airlines } = useAirlines()
    const { trips } = useRegularTrips({ include: [TripIncludedEntity.WatchedFlights] })

    const filteredWatchedFlights = trips?.flatMap(trip => trip.watchedFlights ?? [])
    const watchedFlights = filteredWatchedFlights ? [...filteredWatchedFlights].sort((a, b) => a.start - b.start) : null

    const doGetAirportLocalTime = async (airportName: string, time: Date) => getAirportLocalTime(t("airport.format", { name: airportName }), time)

    const handleFlightCreated = () => {
        showCreateFlightToast(async (flight, from, scheduledDeparture, to, scheduledArrival, type) => {
            if (type === FlightType.Scheduled || type === FlightType.Logged) {
                return createScheduledFlight(flight, from, to, await doGetAirportLocalTime(from, scheduledDeparture), await doGetAirportLocalTime(to, scheduledArrival))
            }
            else if (type === FlightType.Watched) {
                return createWatchedFlight(flight, from, to, await doGetAirportLocalTime(from, scheduledDeparture), await doGetAirportLocalTime(to, scheduledArrival))
            }
            else {
                return Promise.reject(`Unknown flight type '${type}'.`)
            }
        })
    }

    return hasRole(UserRole.TripFlightRead) && hasRole(UserRole.PortalFutureRead) && (
        <>
            <FlightCardGrid
                rowSize={4}
                flights={watchedFlights}
                airlines={airlines} />
            {isDataLanguage && (
                <FloatingButton
                    icon={Plus}
                    onClick={handleFlightCreated} />
            )}
        </>
    )
}
