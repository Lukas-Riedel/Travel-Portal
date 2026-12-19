import TripCardGrid from "../components/TripCardGrid.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useCandidateTrips } from "../hooks/useCandidateTrips.ts"
import { useTripsPlaces } from "../hooks/useTripsPlaces.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"

export { loader } from "../loaders/planConsideredTripsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.consideredTrips" } as const }

export default function PlanConsideredTripsPage() {
    const { hasRole } = useAuth()

    const { trips, removeTrip } = useCandidateTrips()
    const tripsPlaces = useTripsPlaces(trips)

    return hasRole(UserRole.TripRead) && hasRole(UserRole.PortalFutureRead) && (
        <TripCardGrid
            rowSize={3}
            trips={trips}
            tripsPlaces={tripsPlaces}
            onTripRemoved={hasRole(UserRole.TripEdit) ? removeTrip : undefined} />
    )
}
