import { Bookmark, MapPinCheck, Plus, Route } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import CategoryCardGrid from "../components/CategoryCardGrid"
import FloatingButton from "../components/FloatingButton"
import PlaceMap from "../components/PlaceMap"
import Slider from "../components/Slider"
import StaticMapFrame from "../components/StaticMapFrame.tsx"
import TabMenu from "../components/TabMenu"
import TripCardGrid from "../components/TripCardGrid"
import { useAuth } from "../contexts/AuthContext"
import { useAppNavigate } from "../hooks/useAppNavigate.ts"
import { useCandidatePlaces } from "../hooks/useCandidatePlaces"
import { useCandidateTrips } from "../hooks/useCandidateTrips"
import { useCountryCategoriesMap } from "../hooks/useCountryCategoriesMap.ts"
import { useFormatters } from "../hooks/useFormatters.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { useQueryParamState } from "../hooks/useQueryParamState.ts"
import { useTimeFilteredRegularPlaces } from "../hooks/useTimeFilteredRegularPlaces"
import type { Place } from "../types/CoreSwaggerTypes.ts"
import { PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PlansMenuTabName } from "../types/PlansMenuTabName.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"

export { loader } from "../loaders/plansLoader.ts"

const DEFAULT_MAX_DISTANCE = 250
const DEFAULT_MAX_QUALITY = 80

const TAB_URL_QUERY_PARAM_NAME = "tab"

export default function PlansPage() {
    const { hasRole } = useAuth()
    const { t } = useTranslation()
    const { showCreatePlaceToast } = usePredefinedUserInput()
    const { formatKilometers } = useFormatters()
    const navigate = useAppNavigate()

    const [selectedTab, setSelectedTab] = useQueryParamState(TAB_URL_QUERY_PARAM_NAME, PlansMenuTabName.ConsideredPlaces)
    const isConsideredPlacesTab = selectedTab === PlansMenuTabName.ConsideredPlaces
    const isVisitedPlacesTab = selectedTab === PlansMenuTabName.VisitedPlaces
    const isConsideredTripsTab = selectedTab === PlansMenuTabName.ConsideredTrips

    const { candidatePlaces, changeCurrentLocation, createCandidatePlace, removeCandidatePlace } = useCandidatePlaces({ include: [PlaceIncludedEntity.Categories], enabled: isConsideredPlacesTab })
    const { places: visitedPlaces } = useTimeFilteredRegularPlaces({ include: [PlaceIncludedEntity.Categories], sort: PlaceSortingStrategy.Quality, maxEnd: getCurrentOrMaximumAllowedTimestamp(), enabled: isVisitedPlacesTab })
    const { trips, removeTrip } = useCandidateTrips({ enabled: isConsideredTripsTab })
    const countryCategoriesMap = useCountryCategoriesMap()

    const [maxDistance, setMaxDistance] = useState(DEFAULT_MAX_DISTANCE)
    const [maxQuality, setMaxQuality] = useState(DEFAULT_MAX_QUALITY)

    const groupPlacesByKey = (places: Place[] | null | undefined, getKey: (place: Place) => string | undefined): Record<string, Place[]> =>
        (places ?? []).reduce<Record<string, Place[]>>((acc, place) => {
            const key = getKey(place)
            return key ? { ...acc, [key]: [...(acc[key] ?? []), place] } : acc
        }, {})

    const filteredCandidatePlaces = candidatePlaces?.filter(place => !place.distance || place.distance <= maxDistance) ?? null
    const filteredVisitedPlaces = visitedPlaces?.filter(place => !place.quality || place.quality <= maxQuality) ?? null

    const furthestPlace = candidatePlaces?.filter((place): place is Place & { distance: number } => place.distance != null)?.reduce((max, place) => !max || place.distance > max.distance ? place : max, undefined as (Place & { distance: number }) | undefined)
    const lowestQualityPlace = visitedPlaces?.filter((place): place is Place & { quality: number } => place.quality != null)?.reduce((min, place) => !min || place.quality < min.quality ? place : min, undefined as (Place & { quality: number }) | undefined)

    const countriesCandidatePlaces = groupPlacesByKey(filteredCandidatePlaces, place => place.country)
    const countriesVisitedPlaces = groupPlacesByKey(filteredVisitedPlaces, place => place.country)

    const tabs = [
        {
            name: PlansMenuTabName.ConsideredPlaces,
            label: t("menu.tab.label.consideredPlaces"),
            icon: Bookmark,
            enabled: hasRole(UserRole.PlaceRead)
        },
        {
            name: PlansMenuTabName.VisitedPlaces,
            label: t("menu.tab.label.visitedPlaces"),
            icon: MapPinCheck,
            enabled: hasRole(UserRole.PlaceRead) && hasRole(UserRole.PortalFutureRead)
        },
        {
            name: PlansMenuTabName.ConsideredTrips,
            label: t("menu.tab.label.consideredTrips"),
            icon: Route,
            enabled: hasRole(UserRole.TripRead) && hasRole(UserRole.PortalFutureRead)
        }
    ]

    const activeTab = tabs.find(tab => tab.name === selectedTab)?.name

    const handleCandidatePlaceCreated = () => {
        showCreatePlaceToast((name, address) => createCandidatePlace(name, address).then(place => (navigate(place), place)))
    }

    return tabs.some(label => label.enabled) && (
        <>
            <TabMenu
                tabs={tabs}
                selectedTab={selectedTab ?? undefined}
                onTabSelected={setSelectedTab} />
            {hasRole(UserRole.PlaceRead) && activeTab === PlansMenuTabName.ConsideredPlaces && (
                <>
                    <StaticMapFrame>
                        <PlaceMap
                            places={filteredCandidatePlaces}
                            placeMainCategorySelector={place => countryCategoriesMap?.get(place.country ?? "") ?? null} />
                    </StaticMapFrame>
                    {furthestPlace && (
                        <Slider
                            name={t("plan.slider.maxDistance")}
                            valueFormatter={formatKilometers}
                            value={maxDistance}
                            defaultValue={DEFAULT_MAX_DISTANCE}
                            minValue={1}
                            maxValue={furthestPlace.distance}
                            onValueChanged={setMaxDistance} />
                    )}
                    <CategoryCardGrid
                        rowSize={5}
                        categories={[...(countryCategoriesMap ?? new Map()).values()]}
                        categoriesPlaces={countriesCandidatePlaces}
                        onCurrentLocationChanged={changeCurrentLocation}
                        onMaximumDistanceChanged={setMaxDistance}
                        onPlaceRemoved={hasRole(UserRole.PlaceEdit) ? removeCandidatePlace : undefined} />
                </>
            )}
            {hasRole(UserRole.PlaceRead) && hasRole(UserRole.PortalFutureRead) && activeTab === PlansMenuTabName.VisitedPlaces && (
                <>
                    <StaticMapFrame>
                        <PlaceMap
                            places={filteredVisitedPlaces}
                            placeMainCategorySelector={place => countryCategoriesMap?.get(place.country ?? "") ?? null} />
                    </StaticMapFrame>
                    <Slider
                        name={t("plan.slider.maxQuality")}
                        valueFormatter={value => `${value}%`}
                        value={maxQuality}
                        defaultValue={DEFAULT_MAX_QUALITY}
                        minValue={Math.ceil(lowestQualityPlace?.quality ?? 0)}
                        maxValue={100}
                        onValueChanged={setMaxQuality} />
                    <CategoryCardGrid
                        rowSize={5}
                        categories={[...(countryCategoriesMap ?? new Map()).values()]}
                        categoriesPlaces={countriesVisitedPlaces} />
                </>
            )}
            {hasRole(UserRole.TripRead) && hasRole(UserRole.PortalFutureRead) && activeTab === PlansMenuTabName.ConsideredTrips && (
                <TripCardGrid
                    rowSize={3}
                    trips={trips}
                    onTripRemoved={hasRole(UserRole.TripEdit) ? removeTrip : undefined} />
            )}
            {hasRole(UserRole.PlaceEdit) && (
                <FloatingButton
                    icon={Plus}
                    onClick={handleCandidatePlaceCreated} />
            )}
        </>
    )
}
