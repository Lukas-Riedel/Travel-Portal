import { listYears } from "../clients/coreClient.ts"
import type { YearIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

interface YearsQueryProps {
    include?: YearIncludedEntity[]
}

export const yearsQuery = ({ include }: YearsQueryProps = {}): QueryDefinition<Awaited<ReturnType<typeof listYears>>> => ({
    queryKey: ["listYears", ...(include ?? [])],
    queryFn: () => listYears({ include })
})
