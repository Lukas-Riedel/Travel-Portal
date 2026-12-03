import { AsyncLocalStorage } from "node:async_hooks"

import { setAccessTokenResolver } from "../holders/AuthStateHolder.ts"

const accessTokenStorage = new AsyncLocalStorage<string | undefined>()

setAccessTokenResolver(() => accessTokenStorage.getStore())

export const withAccessToken = <T>(accessToken: string | undefined, fn: () => Promise<T>): Promise<T> =>
    accessTokenStorage.run(accessToken, fn)
