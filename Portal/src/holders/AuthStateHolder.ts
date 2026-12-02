let accessToken: string | undefined

export const setAuthAccessToken = (token: string | null | undefined) => {
    accessToken = token ?? undefined
}

export const getAuthAccessToken = (): string | undefined => accessToken
