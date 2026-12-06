import { statisticsQuery } from "../queries/statisticsQuery.ts"
import type { UseStatisticsResult } from "../types/UseStatisticsResult.ts"
import { useQuery } from "./useQuery.ts"

export const useStatistics = (): UseStatisticsResult => {
    const { response } = useQuery({
        ...statisticsQuery(),
    })

    return response
}
