import { Plus } from "lucide-react"
import { useTranslation } from "react-i18next"
import { useParams } from "react-router"

import { createCandidatePlace } from "../clients/coreClient.ts"
import FloatingButton from "../components/FloatingButton.js"
import PageHeader from "../components/PageHeader.tsx"
import PlaceCardGrid from "../components/PlaceCardGrid.tsx"
import PlaceMap from "../components/PlaceMap.tsx"
import StaticMapFrame from "../components/StaticMapFrame.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useAppNavigate } from "../hooks/useAppNavigate.ts"
import { useCandidatePlaces } from "../hooks/useCandidatePlaces.ts"
import { useIsDataLanguage } from "../hooks/useIsDataLanguage.ts"
import { useLabel } from "../hooks/useLabel.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { CategoryCategory, PlaceIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getPlaceCategory } from "../utils/placeUtils.ts"

export { loader } from "../loaders/candidateLabelLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Entity, queryKey: ["getLabel", "$labelId"], nameField: "name" } as const }

export default function CandidateLabelPage() {
    const { labelId } = useParams()
    const { i18n } = useTranslation()
    const { showCreatePlaceToast } = usePredefinedUserInput()
    const navigate = useAppNavigate()
    const { hasRole } = useAuth()
    const isDataLanguage = useIsDataLanguage()

    const { label, updateLabelName } = useLabel(labelId)
    const { candidatePlaces, removeCandidatePlace } = useCandidatePlaces({ labelId, include: [PlaceIncludedEntity.Categories] })

    const countryCategoriesMap = new Map(candidatePlaces?.map(place => getPlaceCategory(place, CategoryCategory.Country))
        ?.filter((c): c is NonNullable<typeof c> => c != null)?.map(category => [category.name, category]))

    const handleCandidatePlaceCreated = () => {
        showCreatePlaceToast((name, address) => createCandidatePlace(name, address).then(place => (navigate(place), place)))
    }

    return hasRole(UserRole.LabelRead) && (
        <>
            <PageHeader
                name={label?.name ?? null}
                onNameChanged={hasRole(UserRole.LabelEdit) && isDataLanguage ? updateLabelName : undefined}
                categories={[...countryCategoriesMap.values()].sort((a, b) => a.name.localeCompare(b.name, i18n.language))} />
            <StaticMapFrame>
                <PlaceMap
                    places={candidatePlaces}
                    placeMainCategorySelector={place => countryCategoriesMap.get(place.country ?? "") ?? null}
                />
            </StaticMapFrame>
            <PlaceCardGrid
                places={candidatePlaces}
                rowSize={5}
                onPlaceRemoved={hasRole(UserRole.PlaceEdit) ? removeCandidatePlace : undefined} />
            {hasRole(UserRole.PlaceEdit) && isDataLanguage && (
                <FloatingButton
                    icon={Plus}
                    onClick={handleCandidatePlaceCreated} />
            )}
        </>
    )
}
