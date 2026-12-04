import type { Airline, Flight } from "../types/CoreSwaggerTypes.ts"
import CardGrid from "./CardGrid.tsx"
import FlightCard from "./FlightCard.tsx"

interface FlightCardGridProps {
    flights: Flight[] | null
    airlines: Airline[] | null
    rowSize: number
    columnSize?: number
}

export default function FlightCardGrid({ flights, airlines, rowSize, columnSize }: FlightCardGridProps) {
    const airlinesMap = airlines ? new Map(airlines.map(airline => [airline.id, airline])) : null

    return (
        <CardGrid
            rowSize={rowSize}
            columnSize={columnSize}>
            {flights?.map(flight => (
                <FlightCard
                    key={flight.start}
                    flight={flight}
                    airline={airlinesMap?.get(flight?.airline?.id ?? "") ?? null} />
            ))}
        </CardGrid>
    )
}