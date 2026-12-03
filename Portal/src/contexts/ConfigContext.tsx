import { createContext, type ReactNode, useContext } from "react"
import { useRevalidator, useRouteLoaderData } from "react-router"
import { v4 as uuidv4 } from "uuid"

import { replaceConfigurationEntry } from "../clients/coreClient.ts"
import { useCache } from "../hooks/useCache.ts"
import type { RootLoaderResult } from "../types/RootLoaderResult.ts"
import type { UseConfigurationResult } from "../types/UseConfigurationResult.ts"

const ConfigContext = createContext<UseConfigurationResult | undefined>(undefined)

// eslint-disable-next-line react-hooks/rules-of-hooks
const deviceIdCache = useCache<string>("ConfigContext:deviceId")

const deviceId = (() => {
    let id = deviceIdCache.get()
    if (!id) {
        id = uuidv4()
        deviceIdCache.set(id, Number.MAX_SAFE_INTEGER)
    }
    return id
})()

interface ConfigProviderProps {
    children: ReactNode
}

export function ConfigurationProvider({ children }: ConfigProviderProps) {
    const rootData = useRouteLoaderData<RootLoaderResult>("root")
    const { revalidate } = useRevalidator()

    const handleConfigurationEntryUpdated = async (key: string, value: unknown) => {
        const configuration = await replaceConfigurationEntry(key, value)
        await revalidate()
        return configuration
    }

    return (
        <ConfigContext.Provider value={{
            configuration: rootData?.configuration ?? null,
            deviceId,
            updateConfigurationEntry: handleConfigurationEntryUpdated
        }}>
            {children}
        </ConfigContext.Provider>
    )
}

export const useConfiguration = (): UseConfigurationResult => {
    const context = useContext(ConfigContext)
    if (!context) {
        throw new Error("The useConfiguration hook must be used within ConfigurationProvider.")
    }

    return context
}
