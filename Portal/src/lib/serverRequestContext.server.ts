import { AsyncLocalStorage } from "node:async_hooks"

import { getRequestContext } from "../../server/requestContext.js"
import { listConfigurationEntries } from "../clients/coreClient.ts"
import { setAccessTokenResolver } from "../holders/AuthStateHolder.ts"
import { setTransactionIdResolver } from "../holders/TransactionIdHolder.ts"
import { type AppConfiguration, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import { hasRole } from "../utils/roleUtils.ts"

const accessTokenStorage = new AsyncLocalStorage<string | undefined>()
const configurationByContext = new WeakMap<LoaderContext, Promise<AppConfiguration | null>>()

setAccessTokenResolver(() => accessTokenStorage.getStore())
setTransactionIdResolver(() => getRequestContext()?.transactionId)

export const withAccessToken = <T>(accessToken: string | undefined, fn: () => Promise<T>): Promise<T> =>
    accessTokenStorage.run(accessToken, fn)

export const getConfiguration = (context: LoaderContext): Promise<AppConfiguration | null> => {
    let configuration = configurationByContext.get(context)
    if (!configuration) {
        configuration = hasRole(context.authSession?.roles ?? [], UserRole.ConfigurationRead)
            ? withAccessToken(context.authSession?.accessToken, () => listConfigurationEntries())
            : Promise.resolve(null)
        configurationByContext.set(context, configuration)
    }

    return configuration
}
