import { Backpack, Camera, Car, Footprints, Hotel, MapPin, Plane, Wallet } from "lucide-react"
import { useTranslation } from "react-i18next"

import PlaceMapAndFlightMapToggle from "../components/PlaceMapAndFlightMapToggle"
import StaticMapFrame from "../components/StaticMapFrame.tsx"
import StatisticsCardGrid from "../components/StatisticsCardGrid"
import TabMenu from "../components/TabMenu.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useCountryCategoriesMap } from "../hooks/useCountryCategoriesMap.ts"
import { useQueryParamState } from "../hooks/useQueryParamState.ts"
import { useRegularTrips } from "../hooks/useRegularTrips.ts"
import { useStatistics } from "../hooks/useStatistics"
import { useTimeFilteredRegularPlaces } from "../hooks/useTimeFilteredRegularPlaces"
import { useYears } from "../hooks/useYears.ts"
import { PlaceSortingStrategy, StatisticsName, TripIncludedEntity, UserRole, YearIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { StatisticsMenuTabName } from "../types/StatisticsMenuTabName.ts"

const TAB_URL_QUERY_PARAM_NAME = "tab"

export { loader } from "../loaders/statisticsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.label.statistics" } as const }

const STATISTICS_TABS: Record<StatisticsName, StatisticsMenuTabName> = {
    [StatisticsName.TOTAL_VISITED_COUNTRIES_COUNT]: StatisticsMenuTabName.Places,
    [StatisticsName.TOTAL_VISITED_PLACES_COUNT]: StatisticsMenuTabName.Places,
    [StatisticsName.FURTHEST_PLACES]: StatisticsMenuTabName.Places,
    [StatisticsName.FURTHEST_COUNTRIES]: StatisticsMenuTabName.Places,
    [StatisticsName.LOWEST_PLACES]: StatisticsMenuTabName.Places,
    [StatisticsName.HIGHEST_PLACES]: StatisticsMenuTabName.Places,
    [StatisticsName.VISITED_PLACES_PER_COUNTRY]: StatisticsMenuTabName.Places,
    [StatisticsName.VISITED_PLACES_PER_CONTINENT]: StatisticsMenuTabName.Places,
    [StatisticsName.VISITED_PLACES_PER_CATEGORY]: StatisticsMenuTabName.Places,
    [StatisticsName.WESTERNMOST_PLACES]: StatisticsMenuTabName.Places,
    [StatisticsName.EASTERNMOST_PLACES]: StatisticsMenuTabName.Places,
    [StatisticsName.NORTHERNMOST_PLACES]: StatisticsMenuTabName.Places,
    [StatisticsName.SOUTHERNMOST_PLACES]: StatisticsMenuTabName.Places,
    [StatisticsName.LEAST_RECENTLY_VISITED_PLACES]: StatisticsMenuTabName.Places,
    [StatisticsName.TOTAL_TRAVEL_DAYS_COUNT]: StatisticsMenuTabName.Places,
    [StatisticsName.TOTAL_TRAVEL_DAYS_PER_COUNTRY]: StatisticsMenuTabName.Places,
    [StatisticsName.TOTAL_TRAVEL_DAYS_PER_CONTINENT]: StatisticsMenuTabName.Places,
    [StatisticsName.LAST_VISIT]: StatisticsMenuTabName.Places,
    [StatisticsName.MOST_VISITED_PLACES]: StatisticsMenuTabName.Places,

    [StatisticsName.TOTAL_EXPENSES]: StatisticsMenuTabName.Expenses,
    [StatisticsName.AVERAGE_EXPENSES_PER_DAY]: StatisticsMenuTabName.Expenses,
    [StatisticsName.MOST_EXPENSIVE_TRIPS]: StatisticsMenuTabName.Expenses,
    [StatisticsName.MOST_EXPENSIVE_TRIPS_PER_DAY]: StatisticsMenuTabName.Expenses,
    [StatisticsName.LEAST_EXPENSIVE_TRIPS_PER_DAY]: StatisticsMenuTabName.Expenses,
    [StatisticsName.MOST_EXPENSIVE_HOTEL_STAYS_PER_NIGHT]: StatisticsMenuTabName.Expenses,
    [StatisticsName.LEAST_EXPENSIVE_HOTEL_STAYS_PER_NIGHT]: StatisticsMenuTabName.Expenses,
    [StatisticsName.CHEAPEST_FLIGHTS_PER_KILOMETER]: StatisticsMenuTabName.Expenses,
    [StatisticsName.MOST_EXPENSIVE_FLIGHTS_PER_KILOMETER]: StatisticsMenuTabName.Expenses,

    [StatisticsName.TOTAL_STEPS_COUNT]: StatisticsMenuTabName.Fitness,
    [StatisticsName.AVERAGE_STEPS_PER_DAY]: StatisticsMenuTabName.Fitness,
    [StatisticsName.TOTAL_TIME_IN_MOTION]: StatisticsMenuTabName.Fitness,
    [StatisticsName.AVERAGE_TIME_IN_MOTION_PER_DAY]: StatisticsMenuTabName.Fitness,
    [StatisticsName.MOST_STEPS_PER_DAY]: StatisticsMenuTabName.Fitness,
    [StatisticsName.LEAST_STEPS_PER_DAY]: StatisticsMenuTabName.Fitness,
    [StatisticsName.MOST_TIME_IN_MOTION_PER_DAY]: StatisticsMenuTabName.Fitness,
    [StatisticsName.LEAST_TIME_IN_MOTION_PER_DAY]: StatisticsMenuTabName.Fitness,
    [StatisticsName.MOST_AVERAGE_STEPS_PER_DAY_TRIPS]: StatisticsMenuTabName.Fitness,
    [StatisticsName.LEAST_AVERAGE_STEPS_PER_DAY_TRIPS]: StatisticsMenuTabName.Fitness,
    [StatisticsName.MOST_AVERAGE_TIME_IN_MOTION_PER_DAY_TRIPS]: StatisticsMenuTabName.Fitness,
    [StatisticsName.LEAST_AVERAGE_TIME_IN_MOTION_PER_DAY_TRIPS]: StatisticsMenuTabName.Fitness,

    [StatisticsName.TOTAL_FLIGHTS_COUNT]: StatisticsMenuTabName.Flights,
    [StatisticsName.TOTAL_AIRBORNE_DISTANCE]: StatisticsMenuTabName.Flights,
    [StatisticsName.TOTAL_AIRBORNE_TIME]: StatisticsMenuTabName.Flights,
    [StatisticsName.AVERAGE_FLIGHT_DURATION]: StatisticsMenuTabName.Flights,
    [StatisticsName.TOTAL_VISITED_AIRPORTS_COUNT]: StatisticsMenuTabName.Flights,
    [StatisticsName.MOST_USED_AIRCRAFTS]: StatisticsMenuTabName.Flights,
    [StatisticsName.MOST_USED_AIRLINES]: StatisticsMenuTabName.Flights,
    [StatisticsName.SHORTEST_FLIGHTS]: StatisticsMenuTabName.Flights,
    [StatisticsName.LONGEST_FLIGHTS]: StatisticsMenuTabName.Flights,
    [StatisticsName.MOST_USED_AIRPORTS]: StatisticsMenuTabName.Flights,
    [StatisticsName.MOST_USED_FLIGHTS]: StatisticsMenuTabName.Flights,
    [StatisticsName.MOST_USED_AIRCRAFT_REGISTRATIONS]: StatisticsMenuTabName.Flights,
    [StatisticsName.MOST_DELAYED_FLIGHTS]: StatisticsMenuTabName.Flights,
    [StatisticsName.TOTAL_AIRBORNE_TIME_PER_AIRCRAFT]: StatisticsMenuTabName.Flights,
    [StatisticsName.TOTAL_AIRBORNE_TIME_PER_AIRLINE]: StatisticsMenuTabName.Flights,
    [StatisticsName.TOTAL_AIRBORNE_DISTANCE_PER_AIRCRAFT]: StatisticsMenuTabName.Flights,
    [StatisticsName.TOTAL_AIRBORNE_DISTANCE_PER_AIRLINE]: StatisticsMenuTabName.Flights,

    [StatisticsName.TOTAL_PHOTOS_COUNT]: StatisticsMenuTabName.Photos,
    [StatisticsName.AVERAGE_PHOTOS_PER_ALBUM]: StatisticsMenuTabName.Photos,
    [StatisticsName.MOST_PHOTOS_PER_PLACE]: StatisticsMenuTabName.Photos,
    [StatisticsName.MOST_PHOTOS_PER_DAY]: StatisticsMenuTabName.Photos,
    [StatisticsName.MOST_PHOTOS_PER_COUNTRY]: StatisticsMenuTabName.Photos,
    [StatisticsName.MOST_PHOTOS_PER_CATEGORY]: StatisticsMenuTabName.Photos,
    [StatisticsName.MOST_PHOTOS_PER_TRIP]: StatisticsMenuTabName.Photos,
    [StatisticsName.MOST_USED_CAMERAS]: StatisticsMenuTabName.Photos,

    [StatisticsName.LONGEST_CAR_RENTALS]: StatisticsMenuTabName.Transport,
    [StatisticsName.AVERAGE_CAR_RENTAL_LENGTH]: StatisticsMenuTabName.Transport,
    [StatisticsName.TOTAL_CAR_RENTAL_DAYS]: StatisticsMenuTabName.Transport,
    [StatisticsName.TOTAL_HOTEL_NIGHTS_COUNT]: StatisticsMenuTabName.Stays,
    [StatisticsName.AVERAGE_NIGHTS_PER_HOTEL]: StatisticsMenuTabName.Stays,
    [StatisticsName.LONGEST_HOTEL_STAYS]: StatisticsMenuTabName.Stays,

    [StatisticsName.TOTAL_TRIPS_COUNT]: StatisticsMenuTabName.Trips,
    [StatisticsName.AVERAGE_TRIP_LENGTH]: StatisticsMenuTabName.Trips,
    [StatisticsName.LONGEST_TRIPS]: StatisticsMenuTabName.Trips
}

export default function StatisticsPage() {
    const { hasRole } = useAuth()
    const { t } = useTranslation()

    const [selectedTab, setSelectedTab] = useQueryParamState(TAB_URL_QUERY_PARAM_NAME)

    const statistics = useStatistics()
    const years = useYears({ include: [YearIncludedEntity.Statistics] })
    const { places } = useTimeFilteredRegularPlaces({ sort: PlaceSortingStrategy.ValueScore })
    const { trips } = useRegularTrips({ include: [TripIncludedEntity.Flights] })
    const countryCategoriesMap = useCountryCategoriesMap()

    const flights = (trips ?? []).flatMap(trip => trip.flights ?? []).filter(flight => flight.registration)

    const hasStatistics = (tab: StatisticsMenuTabName) => !!statistics?.some(item => STATISTICS_TABS[item.name] === tab)

    const tabs = [
        {
            name: StatisticsMenuTabName.Places,
            label: t("menu.tab.label.statisticsPlaces"),
            icon: MapPin,
            enabled: hasStatistics(StatisticsMenuTabName.Places)
        },
        {
            name: StatisticsMenuTabName.Flights,
            label: t("menu.tab.label.statisticsFlights"),
            icon: Plane,
            enabled: hasStatistics(StatisticsMenuTabName.Flights)
        },
        {
            name: StatisticsMenuTabName.Expenses,
            label: t("menu.tab.label.statisticsExpenses"),
            icon: Wallet,
            enabled: hasStatistics(StatisticsMenuTabName.Expenses)
        },
        {
            name: StatisticsMenuTabName.Fitness,
            label: t("menu.tab.label.statisticsFitness"),
            icon: Footprints,
            enabled: hasStatistics(StatisticsMenuTabName.Fitness)
        },
        {
            name: StatisticsMenuTabName.Photos,
            label: t("menu.tab.label.statisticsPhotos"),
            icon: Camera,
            enabled: hasStatistics(StatisticsMenuTabName.Photos)
        },
        {
            name: StatisticsMenuTabName.Trips,
            label: t("menu.tab.label.statisticsTrips"),
            icon: Backpack,
            enabled: hasStatistics(StatisticsMenuTabName.Trips)
        },
        {
            name: StatisticsMenuTabName.Stays,
            label: t("menu.tab.label.statisticsStays"),
            icon: Hotel,
            enabled: hasStatistics(StatisticsMenuTabName.Stays)
        },
        {
            name: StatisticsMenuTabName.Transport,
            label: t("menu.tab.label.statisticsTransport"),
            icon: Car,
            enabled: hasStatistics(StatisticsMenuTabName.Transport)
        }
    ]

    const activeTabItem = tabs.find(tab => tab.enabled && tab.name === selectedTab) ?? tabs.find(tab => tab.enabled)
    const activeTab = activeTabItem?.name

    const tabStatistics = statistics && statistics.filter(item => STATISTICS_TABS[item.name] === activeTab)

    return hasRole(UserRole.StatisticsRead) && (
        <>
            <StaticMapFrame>
                <PlaceMapAndFlightMapToggle
                    places={places}
                    flights={flights ?? null}
                    placeMainCategorySelector={place => countryCategoriesMap?.get(place.country ?? "") ?? null}
                    airportMainCategorySelector={airport => countryCategoriesMap?.get(airport.country ?? "") ?? null} />
            </StaticMapFrame>
            <TabMenu
                tabs={tabs}
                selectedTab={activeTab}
                onTabSelected={setSelectedTab} />
            <StatisticsCardGrid
                rowSize={3}
                statistics={tabStatistics}
                years={years}
                icon={activeTabItem?.icon} />
        </>
    )
}
