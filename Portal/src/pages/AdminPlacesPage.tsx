import { Plus } from "lucide-react"

import FloatingButton from "../components/FloatingButton.tsx"
import PlaceCardGrid from "../components/PlaceCardGrid.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useIsDataLanguage } from "../hooks/useIsDataLanguage.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { useRegularPlaces } from "../hooks/useRegularPlaces.ts"
import { PlaceIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"

export { loader } from "../loaders/adminPlacesLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.places" } as const }

export default function AdminPlacesPage() {
    const { hasRole } = useAuth()
    const isDataLanguage = useIsDataLanguage()
    const { showCreatePlaceToast } = usePredefinedUserInput()

    const { places: permanentPlaces, createPermanentPlace, removePermanentPlace } = useRegularPlaces({ include: [PlaceIncludedEntity.Categories], minStart: 0, maxEnd: 0 })

    const handlePermanentPlaceCreated = () => {
        showCreatePlaceToast(createPermanentPlace)
    }

    return hasRole(UserRole.PlaceEdit) && (
        <>
            <PlaceCardGrid
                places={permanentPlaces}
                rowSize={5}
                onPlaceRemoved={removePermanentPlace} />
            {isDataLanguage && (
                <FloatingButton
                    icon={Plus}
                    onClick={handlePermanentPlaceCreated} />
            )}
        </>
    )
}
