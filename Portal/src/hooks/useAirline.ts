import { removeAirline, updateAirlineLogo, updateAirlineName } from "../clients/coreClient.ts"
import { airlineQuery } from "../queries/airlineQuery.ts"
import type { UseAirlineResult } from "../types/UseAirlineResult.ts"
import { useQuery } from "./useQuery.ts"

export const useAirline = (airlineId?: string): UseAirlineResult => {
    const { response, revalidateResponse } = useQuery({
        ...airlineQuery(airlineId),
    })

    return {
        airline: response,
        updateAirlineName: name => updateAirlineName(airlineId!, name).then(revalidateResponse),
        updateAirlineLogo: logo => updateAirlineLogo(airlineId!, logo).then(revalidateResponse),
        removeAirline: () => removeAirline(airlineId!)
    }
}