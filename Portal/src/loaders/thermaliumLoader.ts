import { redisClient } from "../../server/redis.js"
import { thermaliumQuery } from "../queries/thermaliumQuery.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import type { ThermaliumRecord } from "../types/ThermaliumRecord.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"

export async function loader(): Promise<PageLoaderResult> {
    const query = thermaliumQuery()
    let records: ThermaliumRecord[] = []

    try {
        const raw = await redisClient.get("Thermalium:Records")
        if (raw) {
            const parsed = typeof raw === "string" ? JSON.parse(raw) : raw
            if (Array.isArray(parsed)) {
                records = parsed
            }
        }
    }
    catch {
        records = []
    }

    return {
        queries: {
            [getQueryDataKey(query.queryKey)]: records
        }
    }
}
