import { labelsQuery } from "../queries/labelsQuery.ts"
import type { UseLabelsResult } from "../types/UseLabelsResult.ts"
import { useQuery } from "./useQuery.ts"

export const useLabels = (): UseLabelsResult => {
    const { response } = useQuery({
        ...labelsQuery(),
    })

    return response
}
