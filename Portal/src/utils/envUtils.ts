export const IS_SERVER = import.meta.env.SSR

export const getEnv = (key: string): string | undefined => {
    if (typeof window !== "undefined") {
        return (window as unknown as { env?: Record<string, string | undefined> }).env?.[key]
    }
    return process.env[key]
}
