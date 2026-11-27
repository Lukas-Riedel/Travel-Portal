import type { Feature, GeoJSON } from "geojson"
import { Bookmark, Map as MapIcon, MapPinCheck, Plus, Route } from "lucide-react"
import { useCallback, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import CategoryCardGrid from "../components/CategoryCardGrid"
import FloatingButton from "../components/FloatingButton"
import PlaceMap from "../components/PlaceMap"
import RegionMap from "../components/RegionMap.jsx"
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
import { useRegions } from "../hooks/useRegions.ts"
import { useTimeFilteredRegularPlaces } from "../hooks/useTimeFilteredRegularPlaces"
import type { Place } from "../types/CoreSwaggerTypes.ts"
import { CategoryCategory, type CompositeRegion, type GeographicalRegion, PlaceIncludedEntity, PlaceQualityTier, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PlansMenuTabName } from "../types/PlansMenuTabName.ts"
import { getPlaceCategory, PLACE_QUALITY_TIER_ORDER } from "../utils/placeUtils.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"

const DEFAULT_MAX_DISTANCE = 250
const DEFAULT_MAX_QUALITY = 80

const INSUFFICIENT_QUALITY_TIERS = [PlaceQualityTier.D, PlaceQualityTier.E]
const AVERAGE_QUALITY_TIERS = [PlaceQualityTier.B, PlaceQualityTier.C]

const TAB_URL_QUERY_PARAM_NAME = "tab"

const isGeographicalRegion = (region: GeographicalRegion | CompositeRegion): region is GeographicalRegion => (region as GeographicalRegion)?.geoJson !== undefined
const isGeographicalFeature = (geoJson?: GeoJSON): geoJson is Feature => geoJson?.type === "Feature"

export default function PlansPage() {
    const { hasRole } = useAuth()
    const { t } = useTranslation()
    const { showCreatePlaceToast } = usePredefinedUserInput()
    const { formatKilometers } = useFormatters()
    const navigate = useAppNavigate()

    const [selectedTab, setSelectedTab] = useQueryParamState(TAB_URL_QUERY_PARAM_NAME, PlansMenuTabName.ConsideredPlaces)

    const { candidatePlaces, changeCurrentLocation, createCandidatePlace, removeCandidatePlace } = useCandidatePlaces({ include: [PlaceIncludedEntity.Categories] })
    const { places: visitedPlaces } = useTimeFilteredRegularPlaces({ include: [PlaceIncludedEntity.Categories], sort: PlaceSortingStrategy.Quality, maxEnd: getCurrentOrMaximumAllowedTimestamp() })
    const { trips, removeTrip } = useCandidateTrips()
    const { regions } = useRegions()
    const countryCategoriesMap = useCountryCategoriesMap()

    const [maxDistance, setMaxDistance] = useState(DEFAULT_MAX_DISTANCE)
    const [maxQuality, setMaxQuality] = useState(DEFAULT_MAX_QUALITY)

    const getRegionColor = useCallback((region: GeographicalRegion) => {
        const containsRegion = (place: Place) => place.categories?.some(category => category.id === region.category.id)

        const candidatePlacesInRegion = candidatePlaces?.filter(containsRegion) || []
        const visitedPlacesInRegion = visitedPlaces?.filter(containsRegion) || []

        const lowestTier = visitedPlacesInRegion
            .map(place => place.quality?.tier)
            .filter((tier): tier is PlaceQualityTier => tier != null)
            .reduce<PlaceQualityTier | undefined>((min, tier) => !min || PLACE_QUALITY_TIER_ORDER.indexOf(tier) > PLACE_QUALITY_TIER_ORDER.indexOf(min) ? tier : min, undefined)

        if (lowestTier && INSUFFICIENT_QUALITY_TIERS.includes(lowestTier)) {
            return "#FF0000"
        }

        if (lowestTier && AVERAGE_QUALITY_TIERS.includes(lowestTier)) {
            return "#FFFF00"
        }

        if (candidatePlacesInRegion.length > 0) {
            return "#9ACD32"
        }

        return "#008000"
    }, [candidatePlaces, visitedPlaces])

    const groupPlacesByKey = (places: Place[] | null | undefined, getKey: (place: Place) => string | undefined): Record<string, Place[]> =>
        (places ?? []).reduce<Record<string, Place[]>>((acc, place) => {
            const key = getKey(place)
            return key ? { ...acc, [key]: [...(acc[key] ?? []), place] } : acc
        }, {})

    // TODO: Add the filter to the API endpoint.
    const regionGeojsonsWithMetadata = useMemo(() => regions?.filter(isGeographicalRegion)
        ?.filter(region => {
            const geoJson = region.geoJson as GeoJSON
            return isGeographicalFeature(geoJson) && geoJson.geometry?.type !== "Point"
        })
        ?.filter(region => region.category.category === CategoryCategory.Administrative)
        ?.filter(region => (visitedPlaces ?? []).some(place => place.categories?.some(c => c.id === region.category.id)))
        ?.map(region => ({
            ...region,
            geoJson: {
                ...region.geoJson,
                properties: {
                    ...(region.geoJson as Feature).properties,
                    id: region.category.id,
                    color: getRegionColor(region)
                }
            }
        })), [regions, getRegionColor, visitedPlaces])

    const filteredCandidatePlaces = candidatePlaces?.filter(place => !place.distance || place.distance <= maxDistance) ?? null
    const filteredVisitedPlaces = visitedPlaces?.filter(place => !place.quality?.rating || place.quality.rating <= maxQuality) ?? null

    const furthestPlace = candidatePlaces?.filter((place): place is Place & { distance: number } => place.distance != null)?.reduce((max, place) => !max || place.distance > max.distance ? place : max, undefined as (Place & { distance: number }) | undefined)
    const lowestQualityPlace = visitedPlaces?.filter((place): place is Place & { quality: { rating: number } } => place.quality?.rating != null)?.reduce((min, place) => !min || place.quality.rating < min.quality.rating ? place : min, undefined as (Place & { quality: { rating: number } }) | undefined)

    const countriesCandidatePlaces = groupPlacesByKey(filteredCandidatePlaces, place => place.country)
    const countriesVisitedPlaces = groupPlacesByKey(filteredVisitedPlaces, place => place.country)
    const regionsVisitedPlaces = groupPlacesByKey(filteredVisitedPlaces, place => getPlaceCategory(place, CategoryCategory.Administrative)?.name)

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
            name: PlansMenuTabName.VisitedRegions,
            label: t("menu.tab.label.visitedRegions"),
            icon: MapIcon,
            enabled: hasRole(UserRole.RegionRead) && hasRole(UserRole.PortalFutureRead)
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
                        minValue={Math.ceil(lowestQualityPlace?.quality.rating ?? 0)}
                        maxValue={100}
                        onValueChanged={setMaxQuality} />
                    <CategoryCardGrid
                        rowSize={5}
                        categories={[...(countryCategoriesMap ?? new Map()).values()]}
                        categoriesPlaces={countriesVisitedPlaces} />
                </>
            )}
            {hasRole(UserRole.RegionRead) && hasRole(UserRole.PortalFutureRead) && activeTab === PlansMenuTabName.VisitedRegions && (
                <>
                    <StaticMapFrame>
                        <RegionMap
                            regions={regionGeojsonsWithMetadata ?? null}
                            onClick={geographicalRegion => geographicalRegion != null ? Promise.resolve(navigate(geographicalRegion.category)) : Promise.resolve()} />
                    </StaticMapFrame>
                    <CategoryCardGrid
                        rowSize={5}
                        categories={regionGeojsonsWithMetadata?.map(region => region.category) ?? null}
                        categoriesPlaces={regionsVisitedPlaces} />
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
