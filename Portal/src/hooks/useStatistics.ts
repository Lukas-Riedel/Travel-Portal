import { statisticsQuery } from "../queries/statisticsQuery.ts"
import type { UseStatisticsResult } from "../types/UseStatisticsResult.ts"
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

export const useStatistics = (): UseStatisticsResult => {
    const { response } = useQuery({
        ...statisticsQuery(),
        staleTime: ONE_DAY_SECONDS * 1000
    })

    return response
}
