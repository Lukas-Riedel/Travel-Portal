import { updateAirportCountry, updateAirportLongName } from "../clients/coreClient.ts"
import { airportsQuery } from "../queries/airportsQuery.ts"
import type { UseAirportsResult } from "../types/UseAirportsResult.ts"
import { useQuery } from "./useQuery.ts"

export const useAirports = (): UseAirportsResult => {
    const { response, revalidateResponse } = useQuery({
        ...airportsQuery(),
    })

    return {
        airports: response,
        updateAirportLongName: (airportId: string, longName: string) => updateAirportLongName(airportId, longName).then(revalidateResponse),
        updateAirportCountry: (airportId: string, country: string) => updateAirportCountry(airportId, country).then(revalidateResponse)
    }
}
