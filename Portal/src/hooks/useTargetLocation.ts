import { targetLocationQuery } from "../queries/targetLocationQuery.ts"
import type { UseTargetLocationResult } from "../types/UseTargetLocationResult.ts"
import { useQuery } from "./useQuery.ts"

export const useTargetLocation = (): UseTargetLocationResult => {
    const { response } = useQuery({
        ...targetLocationQuery()
    })

    return response
}
