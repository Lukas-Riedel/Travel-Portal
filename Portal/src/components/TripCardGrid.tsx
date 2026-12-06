import type { Place, Trip } from "../types/CoreSwaggerTypes.ts"
import CardGrid from "./CardGrid.tsx"
import TripCard from "./TripCard.tsx"

interface TripCardGridProps {
    trips: Trip[] | null
    tripsPlaces: Record<string, Place[] | null>
    rowSize: number
    columnSize?: number
    onTripRemoved?: (tripId: string) => Promise<void>
}

export default function TripCardGrid({ trips, tripsPlaces, rowSize, columnSize, onTripRemoved }: TripCardGridProps) {
    return (
        <CardGrid
            rowSize={rowSize}
            columnSize={columnSize}>
            {trips?.map(trip => (
                <TripCard
                    key={trip.id}
                    trip={trip}
                    tripPlaces={tripsPlaces[trip.id] ?? null}
                    onTripRemoved={onTripRemoved} />
            ))}
        </CardGrid>
    )
}
