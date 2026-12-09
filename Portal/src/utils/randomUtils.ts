const FNV_OFFSET_BASIS = 2166136261
const FNV_PRIME = 16777619

/**
 * Shuffles the items in an order that depends only on the key, so the server and the client render the same markup.
 * Math.random() must not be used for the initial render, because it makes hydration fail.
 */
export function shuffleDeterministically<T>(items: readonly T[], key: string): T[] {
    const shuffled = [...items]
    let seed = hashString(key)

    for (let index = shuffled.length - 1; index > 0; index--) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        const swapIndex = seed % (index + 1)
        const current = shuffled[index]!
        shuffled[index] = shuffled[swapIndex]!
        shuffled[swapIndex] = current
    }

    return shuffled
}

function hashString(value: string): number {
    let hash = FNV_OFFSET_BASIS
    for (let index = 0; index < value.length; index++) {
        hash ^= value.charCodeAt(index)
        hash = Math.imul(hash, FNV_PRIME)
    }

    return hash >>> 0
}
