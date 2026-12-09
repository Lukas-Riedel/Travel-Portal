import { AsyncLocalStorage } from "node:async_hooks"

import { logger } from "../../server/logger.js"
import { getRequestContext } from "../../server/requestContext.js"
import { listConfigurationEntries } from "../clients/coreClient.ts"
import { setAccessTokenResolver } from "../holders/AuthStateHolder.ts"
import { setCoreErrorLogger } from "../holders/CoreErrorLoggerHolder.ts"
import { setLanguageResolver } from "../holders/LanguageHolder.ts"
import { setTransactionIdResolver } from "../holders/TransactionIdHolder.ts"
import { type AppConfiguration, type RequestError, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import { hasRole } from "../utils/roleUtils.ts"

const accessTokenStorage = new AsyncLocalStorage<string | undefined>()
const configurationByContext = new WeakMap<LoaderContext, Promise<AppConfiguration | null>>()

setAccessTokenResolver(() => accessTokenStorage.getStore())
setTransactionIdResolver(() => getRequestContext()?.transactionId)
setLanguageResolver(() => getRequestContext()?.language)

setCoreErrorLogger(error => {
    const status = error.response?.status
    if (!status) {
        logger.error(`The '${error.config?.method?.toUpperCase()} ${error.config?.url}' request to Core failed without a response: ${error.code ?? error.message}`)
        return
    }

    const coreError = error.response?.data as Partial<RequestError> | undefined
    const reason = coreError?.message ? `: ${coreError.type ?? "Error"}: ${coreError.message}` : ""
    const message = `Core responded to the '${error.config?.method?.toUpperCase()} ${error.config?.url}' request with ${status}${reason}.`

    if (status >= 500) {
        logger.error(message)
    }
    else {
        logger.warn(message)
    }
})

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
