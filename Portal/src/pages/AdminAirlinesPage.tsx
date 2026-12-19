import { Plus } from "lucide-react"

import AirlineCardGrid from "../components/AirlineCardGrid.tsx"
import FloatingButton from "../components/FloatingButton.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useAirlines } from "../hooks/useAirlines.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"

export { loader } from "../loaders/adminAirlinesLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.airlines" } as const }

export default function AdminAirlinesPage() {
    const { hasRole } = useAuth()
    const { showCreateAirlineToast } = usePredefinedUserInput()

    const { airlines, createAirline, updateAirlineName, updateAirlineLogo, removeAirline, removeAirlineCode } = useAirlines()

    const handleAirlineCreated = () => {
        showCreateAirlineToast(createAirline)
    }

    return hasRole(UserRole.AirlineEdit) && (
        <>
            <AirlineCardGrid
                rowSize={6}
                columnSize={4}
                airlines={airlines}
                onAirlineRemoved={removeAirline}
                onAirlineNameUpdated={updateAirlineName}
                onAirlineLogoUpdated={updateAirlineLogo}
                onAirlineCodeRemoved={removeAirlineCode} />
            <FloatingButton
                icon={Plus}
                onClick={handleAirlineCreated} />
        </>
    )
}
