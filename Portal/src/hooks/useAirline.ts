import { removeAirline, updateAirlineLogo, updateAirlineName } from "../clients/coreClient.ts"
import { airlineQuery } from "../queries/airlineQuery.ts"
import type { UseAirlineResult } from "../types/UseAirlineResult.ts"
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

export const useAirline = (airlineId?: string): UseAirlineResult => {
    const { response, setResponse } = useQuery({
        ...airlineQuery(airlineId),
        enabled: !!airlineId,
        staleTime: ONE_DAY_SECONDS * 1000
    })

    return {
        airline: response,
        updateAirlineName: name => updateAirlineName(airlineId!, name).then(setResponse),
        updateAirlineLogo: logo => updateAirlineLogo(airlineId!, logo).then(setResponse),
        removeAirline: () => removeAirline(airlineId!)
    }
}