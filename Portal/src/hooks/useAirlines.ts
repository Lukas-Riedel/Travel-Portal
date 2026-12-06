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
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

interface UseAirlinesProps {
    enabled?: boolean
}

export const useAirlines = ({ enabled }: UseAirlinesProps = {}): UseAirlinesResult => {
    const { response, refetchResponse } = useQuery({
        ...airlinesQuery(),
        staleTime: ONE_DAY_SECONDS * 1000,
        enabled
    })

    return {
        airlines: response,
        createAirline: (name: string) => createAirline(name).then(refetchResponse),
        createAirlineCode: (airlineId: string, code: string) => createAirlineCode(airlineId, code).then(refetchResponse),
        updateAirlineName: (airlineId: string, name: string) => updateAirlineName(airlineId, name).then(refetchResponse),
        updateAirlineLogo: (airlineId: string, logo: string) => updateAirlineLogo(airlineId, logo).then(refetchResponse),
        removeAirline: (airlineId: string) => removeAirline(airlineId).then(refetchResponse),
        removeAirlineCode: (airlineId: string, code: string) => removeAirlineCode(airlineId, code).then(refetchResponse)
    }
}
