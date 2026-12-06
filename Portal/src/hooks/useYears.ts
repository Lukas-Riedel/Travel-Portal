import { yearsQuery } from "../queries/yearsQuery.ts"
import type { YearIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { UseYearsResult } from "../types/UseYearsResult.ts"
import { useQuery } from "./useQuery.ts"

interface UseYearsProps {
    include?: YearIncludedEntity[]
}

export const useYears = ({ include }: UseYearsProps = {}): UseYearsResult => {
    const { response } = useQuery({
        ...yearsQuery({ include }),
    })

    return response
}
