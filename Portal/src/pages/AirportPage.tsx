import { useParams } from "react-router"

import FlightCardGrid from "../components/FlightCardGrid.tsx"
import FlightMap from "../components/FlightMap.tsx"
import PageHeader from "../components/PageHeader.tsx"
import StaticMapFrame from "../components/StaticMapFrame.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useAirlines } from "../hooks/useAirlines.ts"
import { useAirport } from "../hooks/useAirport.ts"
import { useCountryCategoriesMap } from "../hooks/useCountryCategoriesMap.ts"
import { useIsDataLanguage } from "../hooks/useIsDataLanguage.ts"
import { useRegularTrips } from "../hooks/useRegularTrips.ts"
import { TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"

export { loader } from "../loaders/airportLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Entity, queryKey: ["getAirport", "$airportId"], nameField: "longName" } as const }

export default function AirportPage() {
    const { airportId } = useParams()
    const { hasRole } = useAuth()
    const isDataLanguage = useIsDataLanguage()

    const { airport, updateAirportLongName } = useAirport(airportId)
    const { trips } = useRegularTrips({ include: [TripIncludedEntity.Flights] })
    const { airlines } = useAirlines()
    const countryCategoriesMap = useCountryCategoriesMap()

    const filteredFlights = trips?.flatMap(trip => trip.flights ?? [])
        ?.filter(flight => flight.registration)
        ?.filter(flight => flight.end < getCurrentOrMaximumAllowedTimestamp())
        ?.filter(flight => flight.from.id === airportId || flight.to.id === airportId)
    const flights = filteredFlights && [...filteredFlights].reverse()

    return hasRole(UserRole.AirportRead) && (
        <>
            <PageHeader
                name={airport ? (airport.longName ?? airport.code ?? null) : null}
                categories={airport?.country ? [countryCategoriesMap?.get(airport.country)].filter((c): c is NonNullable<typeof c> => c != null) : []}
                onNameChanged={hasRole(UserRole.AirportEdit) && isDataLanguage ? updateAirportLongName : undefined} />
            <StaticMapFrame>
                <FlightMap
                    flights={flights ?? null}
                    airportMainCategorySelector={airport => countryCategoriesMap?.get(airport.country ?? "") ?? null} />
            </StaticMapFrame>
            <FlightCardGrid
                rowSize={4}
                columnSize={6}
                flights={flights ?? null}
                airlines={airlines} />
        </>
    )
}
