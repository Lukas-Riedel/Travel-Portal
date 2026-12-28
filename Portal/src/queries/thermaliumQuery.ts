import type { QueryDefinition } from "../types/QueryDefinition.ts"
import type { ThermaliumRecord } from "../types/ThermaliumRecord.ts"

export const thermaliumQuery = (): QueryDefinition<ThermaliumRecord[]> => ({
    queryKey: ["thermaliumRecords"],
    queryFn: () => Promise.resolve([])
})
