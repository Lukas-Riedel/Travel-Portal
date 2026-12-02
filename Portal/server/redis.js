import Redis from "ioredis"

const redisConfig = {
    host: process.env.REDIS_HOST,
    port: parseInt(process.env.REDIS_PORT, 10),
    maxRetriesPerRequest: 1,
    connectTimeout: 5000,
}

if (process.env.REDIS_PASSWORD) {
    redisConfig.password = process.env.REDIS_PASSWORD
}

export const redisClient = new Redis(redisConfig)
