import {
    createAirline,
    createAirlineCode,
    removeAirline,
    removeAirlineCode,
    updateAirlineLogo,
    updateAirlineName
} from "../clients/coreClient.ts"
import { airlinesQuery } from "../queries/airlinesQuery.ts"
import type { UseAirlinesResult } from "../types/UseAirlinesResult.ts"
import { useQuery } from "./useQuery.ts"

export const useAirlines = (): UseAirlinesResult => {
    const { response, revalidateResponse } = useQuery({
        ...airlinesQuery(),
    })

    return {
        airlines: response,
        createAirline: (name: string) => createAirline(name).then(revalidateResponse),
        createAirlineCode: (airlineId: string, code: string) => createAirlineCode(airlineId, code).then(revalidateResponse),
        updateAirlineName: (airlineId: string, name: string) => updateAirlineName(airlineId, name).then(revalidateResponse),
        updateAirlineLogo: (airlineId: string, logo: string) => updateAirlineLogo(airlineId, logo).then(revalidateResponse),
        removeAirline: (airlineId: string) => removeAirline(airlineId).then(revalidateResponse),
        removeAirlineCode: (airlineId: string, code: string) => removeAirlineCode(airlineId, code).then(revalidateResponse)
    }
}
