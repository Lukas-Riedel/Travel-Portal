import { debtorCandidatesQuery } from "../queries/debtorCandidatesQuery.ts"
import type { User } from "../types/CoreSwaggerTypes.ts"
import { useQuery } from "./useQuery.ts"

export const useDebtorCandidates = (): { debtorCandidates: User[] | null } => {
    const { response } = useQuery({
        ...debtorCandidatesQuery()
    })

    return { debtorCandidates: response }
}
