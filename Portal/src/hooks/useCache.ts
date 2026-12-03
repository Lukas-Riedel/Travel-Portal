import type { UseCacheResult } from "../types/UseCacheResult.ts"
import { IS_SERVER } from "../utils/envUtils.ts"
import { getCurrentTimestamp } from "../utils/timeUtils.ts"

export const useCache = <T>(key: string, storage?: Storage): UseCacheResult<T> => {
    if (IS_SERVER) {
        return {
            get: () => null,
            set: () => {},
            remove: () => {}
        }
    }

    const actualStorage = storage || localStorage
    return {
        get: () => {
            try {
                const rawItem = actualStorage.getItem(key)
                if (!rawItem) {
                    return null
                }

                const item: StoredItem<T> = JSON.parse(rawItem)
                if (item.expiration && item.expiration < getCurrentTimestamp()) {
                    actualStorage.removeItem(key)
                    return null
                }

                return item.value
            }
            catch {
                return null
            }
        },
        set: (value: T, ttl: number) => {
            try {
                const expiration = getCurrentTimestamp() + ttl
                const item: StoredItem<T> = { value, expiration }
                actualStorage.setItem(key, JSON.stringify(item))
            }
            catch {
                // Do nothing.
            }
        },
        remove: () => {
            actualStorage.removeItem(key)
        }
    }
}

interface StoredItem<T> {
    value: T
    expiration?: number
}