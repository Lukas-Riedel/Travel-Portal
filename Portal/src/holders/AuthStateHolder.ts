let accessTokenResolver: () => string | undefined = () => undefined
let accessTokenRefresher: (() => Promise<string | undefined>) | undefined
let pendingRefresh: Promise<string | undefined> | undefined

export const setAccessTokenResolver = (resolver: () => string | undefined) => {
    accessTokenResolver = resolver
}

export const setAccessTokenRefresher = (refresher: (() => Promise<string | undefined>) | undefined) => {
    accessTokenRefresher = refresher
}

export const getAuthAccessToken = (): string | undefined => accessTokenResolver()

export const refreshAuthAccessToken = (): Promise<string | undefined> => {
    if (!accessTokenRefresher) {
        return Promise.resolve(undefined)
    }

    pendingRefresh ??= accessTokenRefresher().finally(() => {
        pendingRefresh = undefined
    })

    return pendingRefresh
}
