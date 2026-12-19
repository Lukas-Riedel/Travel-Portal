import { useState } from "react"
import { useTranslation } from "react-i18next"

import CategoryCardGrid from "../components/CategoryCardGrid.tsx"
import PlaceMap from "../components/PlaceMap.tsx"
import Slider from "../components/Slider.tsx"
import StaticMapFrame from "../components/StaticMapFrame.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useCountryCategoriesMap } from "../hooks/useCountryCategoriesMap.ts"
import { useTimeFilteredRegularPlaces } from "../hooks/useTimeFilteredRegularPlaces.ts"
import type { Place } from "../types/CoreSwaggerTypes.ts"
import { PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"

const DEFAULT_MAX_QUALITY = 80

export { loader } from "../loaders/planVisitedPlacesLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.visitedPlaces" } as const }

export default function PlanVisitedPlacesPage() {
    const { hasRole } = useAuth()
    const { t } = useTranslation()

    const { places: visitedPlaces } = useTimeFilteredRegularPlaces({ include: [PlaceIncludedEntity.Categories], sort: PlaceSortingStrategy.Quality, maxEnd: getCurrentOrMaximumAllowedTimestamp() })
    const countryCategoriesMap = useCountryCategoriesMap()

    const [maxQuality, setMaxQuality] = useState(DEFAULT_MAX_QUALITY)

    const groupPlacesByKey = (places: Place[] | null | undefined, getKey: (place: Place) => string | undefined): Record<string, Place[]> =>
        (places ?? []).reduce<Record<string, Place[]>>((acc, place) => {
            const key = getKey(place)
            return key ? { ...acc, [key]: [...(acc[key] ?? []), place] } : acc
        }, {})

    const filteredVisitedPlaces = visitedPlaces?.filter(place => !place.quality || place.quality <= maxQuality) ?? null
    const lowestQualityPlace = visitedPlaces?.filter((place): place is Place & { quality: number } => place.quality != null)?.reduce((min, place) => !min || place.quality < min.quality ? place : min, undefined as (Place & { quality: number }) | undefined)
    const countriesVisitedPlaces = groupPlacesByKey(filteredVisitedPlaces, place => place.country)

    return hasRole(UserRole.PlaceRead) && hasRole(UserRole.PortalFutureRead) && (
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
    )
}
