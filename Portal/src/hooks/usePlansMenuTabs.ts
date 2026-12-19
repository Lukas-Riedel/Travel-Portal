import { Bookmark, MapPinCheck, Route } from "lucide-react"
import { useTranslation } from "react-i18next"

import { useAuth } from "../contexts/AuthContext.tsx"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { PlansMenuTabName } from "../types/PlansMenuTabName.ts"
import type { UsePlansMenuTabsResult } from "../types/UsePlansMenuTabsResult.ts"
import { getPlansNavigationTarget } from "../utils/navigationUtils.ts"

export function usePlansMenuTabs(): UsePlansMenuTabsResult {
    const { hasRole } = useAuth()
    const { t } = useTranslation()

    return [
        {
            name: PlansMenuTabName.ConsideredPlaces,
            label: t("menu.tab.label.consideredPlaces"),
            icon: Bookmark,
            to: getPlansNavigationTarget(PlansMenuTabName.ConsideredPlaces),
            enabled: hasRole(UserRole.PlaceRead)
        },
        {
            name: PlansMenuTabName.VisitedPlaces,
            label: t("menu.tab.label.visitedPlaces"),
            icon: MapPinCheck,
            to: getPlansNavigationTarget(PlansMenuTabName.VisitedPlaces),
            enabled: hasRole(UserRole.PlaceRead) && hasRole(UserRole.PortalFutureRead)
        },
        {
            name: PlansMenuTabName.ConsideredTrips,
            label: t("menu.tab.label.consideredTrips"),
            icon: Route,
            to: getPlansNavigationTarget(PlansMenuTabName.ConsideredTrips),
            enabled: hasRole(UserRole.TripRead) && hasRole(UserRole.PortalFutureRead)
        }
    ]
}
