export interface Cache {
    get<T>(key: string): Promise<T | null>
    set(key: string, value: unknown, ttlSeconds: number): Promise<void>
    delete(key: string): Promise<void>
}

export function createCache(namespace: string): Cache
