import { redisClient } from "./redis.js"

export const createCache = namespace => {
    const getKey = key => `${namespace}:${key}`

    return {
        get: async key => {
            const rawValue = await redisClient.get(getKey(key))
            if (rawValue === null) {
                return null
            }

            try {
                return JSON.parse(rawValue)
            }
            catch {
                return null
            }
        },
        set: async (key, value, ttlSeconds) => {
            await redisClient.set(getKey(key), JSON.stringify(value), "EX", ttlSeconds)
        },
        delete: async key => {
            await redisClient.del(getKey(key))
        },
    }
}
