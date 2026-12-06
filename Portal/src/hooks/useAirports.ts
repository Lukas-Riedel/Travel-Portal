import { updateAirportCountry, updateAirportLongName } from "../clients/coreClient.ts"
import { airportsQuery } from "../queries/airportsQuery.ts"
import type { UseAirportsResult } from "../types/UseAirportsResult.ts"
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

interface UseAirportsProps {
    enabled?: boolean
}

export const useAirports = ({ enabled }: UseAirportsProps = {}): UseAirportsResult => {

    const { response, refetchResponse } = useQuery({
        ...airportsQuery(),
        staleTime: ONE_DAY_SECONDS * 1000,
        enabled
    })

    return {
        airports: response,
        updateAirportLongName: (airportId: string, longName: string) => updateAirportLongName(airportId, longName).then(refetchResponse),
        updateAirportCountry: (airportId: string, country: string) => updateAirportCountry(airportId, country).then(refetchResponse)
    }
}
