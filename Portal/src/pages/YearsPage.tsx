import PlaceMap from "../components/PlaceMap.jsx"
import StaticMapFrame from "../components/StaticMapFrame.tsx"
import TripTable from "../components/TripTable.jsx"
import YearTripTileGrid from "../components/YearTripTileGrid.jsx"
import { useAuth } from "../contexts/AuthContext.jsx"
import { useCountryCategoriesMap } from "../hooks/useCountryCategoriesMap.ts"
import { usePublicHolidays } from "../hooks/usePublicHolidays.ts"
import { useRegularTrips } from "../hooks/useRegularTrips.js"
import { useTimeFilteredRegularPlaces } from "../hooks/useTimeFilteredRegularPlaces.js"
import { useYears } from "../hooks/useYears.js"
import { PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getCurrentYear } from "../utils/timeUtils.ts"
import { isFutureTrip } from "../utils/tripUtils.ts"

export { loader } from "../loaders/yearsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.label.trips" } as const }

export default function YearsPage() {
    const { hasRole } = useAuth()

    const years = useYears()
    const { places } = useTimeFilteredRegularPlaces({ sort: PlaceSortingStrategy.ValueScore })
    const { trips } = useRegularTrips()
    const countryCategoriesMap = useCountryCategoriesMap()
    const futureTrips = trips?.filter(trip => trip && isFutureTrip(trip)) ?? null
    const { isFreeDay } = usePublicHolidays(futureTrips?.at(-1)?.year)

    return hasRole(UserRole.YearRead) && (
        <>
            <StaticMapFrame>
                <PlaceMap
                    places={places}
                    placeMainCategorySelector={place => countryCategoriesMap?.get(place.country ?? "") ?? null} />
            </StaticMapFrame>
            {hasRole(UserRole.PortalFutureRead) && (
                <TripTable
                    trips={futureTrips}
                    isFreeDay={isFreeDay} />
            )}
            {(years?.filter(year => year.mainHighlight)?.map(year => year.id) ?? [getCurrentYear()]).map(year => (
                <YearTripTileGrid
                    key={year}
                    year={year}
                    trips={trips} />
            ))}
        </>
    )
}
