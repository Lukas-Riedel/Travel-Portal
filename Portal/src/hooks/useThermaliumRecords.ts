import { thermaliumQuery } from "../queries/thermaliumQuery.ts"
import type { ThermaliumRecord } from "../types/ThermaliumRecord.ts"
import { useQuery } from "./useQuery.ts"

export const useThermaliumRecords = (): ThermaliumRecord[] | null => {
    const query = thermaliumQuery()
    const { response } = useQuery<ThermaliumRecord[]>({ queryKey: query.queryKey })
    return response
}
