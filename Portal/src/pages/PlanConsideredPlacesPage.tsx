import { Plus } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import CategoryCardGrid from "../components/CategoryCardGrid.tsx"
import FloatingButton from "../components/FloatingButton.tsx"
import PlaceMap from "../components/PlaceMap.tsx"
import Slider from "../components/Slider.tsx"
import StaticMapFrame from "../components/StaticMapFrame.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useAppNavigate } from "../hooks/useAppNavigate.ts"
import { useCandidatePlaces } from "../hooks/useCandidatePlaces.ts"
import { useCountryCategoriesMap } from "../hooks/useCountryCategoriesMap.ts"
import { useFormatters } from "../hooks/useFormatters.ts"
import { useIsDataLanguage } from "../hooks/useIsDataLanguage.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import type { Place } from "../types/CoreSwaggerTypes.ts"
import { PlaceIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"

const DEFAULT_MAX_DISTANCE = 250

export { loader } from "../loaders/planConsideredPlacesLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.consideredPlaces" } as const }

export default function PlanConsideredPlacesPage() {
    const { hasRole } = useAuth()
    const isDataLanguage = useIsDataLanguage()
    const { t } = useTranslation()
    const { showCreatePlaceToast } = usePredefinedUserInput()
    const { formatKilometers } = useFormatters()
    const navigate = useAppNavigate()

    const { candidatePlaces, changeCurrentLocation, createCandidatePlace, removeCandidatePlace } = useCandidatePlaces({ include: [PlaceIncludedEntity.Categories] })
    const countryCategoriesMap = useCountryCategoriesMap()

    const [maxDistance, setMaxDistance] = useState(DEFAULT_MAX_DISTANCE)

    const groupPlacesByKey = (places: Place[] | null | undefined, getKey: (place: Place) => string | undefined): Record<string, Place[]> =>
        (places ?? []).reduce<Record<string, Place[]>>((acc, place) => {
            const key = getKey(place)
            return key ? { ...acc, [key]: [...(acc[key] ?? []), place] } : acc
        }, {})

    const filteredCandidatePlaces = candidatePlaces?.filter(place => !place.distance || place.distance <= maxDistance) ?? null
    const furthestPlace = candidatePlaces?.filter((place): place is Place & { distance: number } => place.distance != null)?.reduce((max, place) => !max || place.distance > max.distance ? place : max, undefined as (Place & { distance: number }) | undefined)
    const countriesCandidatePlaces = groupPlacesByKey(filteredCandidatePlaces, place => place.country)

    const handleCandidatePlaceCreated = () => {
        showCreatePlaceToast((name, address) => createCandidatePlace(name, address).then(place => (navigate(place), place)))
    }

    return hasRole(UserRole.PlaceRead) && (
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
            {hasRole(UserRole.PlaceEdit) && isDataLanguage && (
                <FloatingButton
                    icon={Plus}
                    onClick={handleCandidatePlaceCreated} />
            )}
        </>
    )
}
