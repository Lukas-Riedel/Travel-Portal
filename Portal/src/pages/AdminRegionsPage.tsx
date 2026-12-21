import { Plus } from "lucide-react"

import FloatingButton from "../components/FloatingButton.tsx"
import RegionEditor from "../components/RegionEditor.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useCategories } from "../hooks/useCategories.ts"
import { useIsDataLanguage } from "../hooks/useIsDataLanguage.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { useQueryParamState } from "../hooks/useQueryParamState.ts"
import { useRegions } from "../hooks/useRegions.ts"
import { CategoryCategory, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getGeoFeatures, getGeoJson } from "../utils/geocodingUtils.ts"

const KEY_URL_QUERY_PARAM_NAME = "key"

export { loader } from "../loaders/adminRegionsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.regions" } as const }

export default function AdminRegionsPage() {
    const { hasRole } = useAuth()
    const isDataLanguage = useIsDataLanguage()
    const { showCreateSelectedRegionToast } = usePredefinedUserInput()

    const [selectedKey, setSelectedKey] = useQueryParamState(KEY_URL_QUERY_PARAM_NAME)

    const categories = useCategories()
    const countryCategories = useCategories({ categories: [CategoryCategory.Country] })
    const { regions, createGeographicalRegion, createCompositeRegion, createOrUpdateGeographicalRegion, createOrUpdateCompositeRegion } = useRegions({ name: selectedKey ?? undefined })

    const categoriesWithRegions = categories?.filter(category => category.category !== CategoryCategory.Country) ?? null

    const handleRegionCreated = () => {
        showCreateSelectedRegionToast(countryCategories ?? [], getGeoJson, getGeoFeatures,
            (name, category, geoJson, country, radius) => {
                const geoFeatures = getGeoFeatures(geoJson)
                if (geoFeatures.length !== 1) {
                    return Promise.reject("There must be exactly one feature in the GeoJSON, but there are " + geoFeatures.length + " features.")
                }

                return createGeographicalRegion(name, country, category, radius ?? 0, geoJson)
            },
            (name, category, includedCategories, excludedCategories) => createCompositeRegion(name, category, includedCategories, excludedCategories))
    }

    return hasRole(UserRole.RegionEdit) && (
        <>
            <RegionEditor
                categories={categoriesWithRegions}
                regions={regions}
                selectedKey={selectedKey ?? undefined}
                onKeySelected={setSelectedKey}
                onGeographicalRegionUpdated={isDataLanguage ? createOrUpdateGeographicalRegion : undefined}
                onCompositeRegionUpdated={isDataLanguage ? createOrUpdateCompositeRegion : undefined} />
            {isDataLanguage && (
                <FloatingButton
                    icon={Plus}
                    onClick={handleRegionCreated} />
            )}
        </>
    )
}
