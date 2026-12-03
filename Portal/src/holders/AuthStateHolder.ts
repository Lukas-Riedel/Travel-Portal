let accessTokenResolver: () => string | undefined = () => undefined

export const setAccessTokenResolver = (resolver: () => string | undefined) => {
    accessTokenResolver = resolver
}

export const getAuthAccessToken = (): string | undefined => accessTokenResolver()
