import { updateAirportCountry, updateAirportLongName } from "../clients/coreClient.ts"
import { airportQuery } from "../queries/airportQuery.ts"
import type { UseAirportResult } from "../types/UseAirportResult.ts"
import { useQuery } from "./useQuery.ts"

export const useAirport = (airportId?: string): UseAirportResult => {
    const { response, revalidateResponse } = useQuery({
        ...airportQuery(airportId),
    })

    return {
        airport: response,
        updateAirportLongName: (name: string) => updateAirportLongName(airportId!, name).then(revalidateResponse),
        updateAirportCountry: (country: string) => updateAirportCountry(airportId!, country).then(revalidateResponse)
    }
}