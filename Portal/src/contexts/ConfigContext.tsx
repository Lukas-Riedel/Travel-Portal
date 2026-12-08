import { createContext, type ReactNode, useContext } from "react"
import { useRevalidator } from "react-router"

import { replaceConfigurationEntry } from "../clients/coreClient.ts"
import type { AppConfiguration } from "../types/CoreSwaggerTypes.ts"
import type { UseConfigurationResult } from "../types/UseConfigurationResult.ts"

const ConfigContext = createContext<UseConfigurationResult | undefined>(undefined)

interface ConfigProviderProps {
    children: ReactNode
    initialConfiguration: AppConfiguration | null
    deviceId: string
}

export function ConfigurationProvider({ children, initialConfiguration, deviceId }: ConfigProviderProps) {
    const { revalidate } = useRevalidator()

    const handleConfigurationEntryUpdated = async (key: string, value: unknown) => {
        const configuration = await replaceConfigurationEntry(key, value)
        await revalidate()
        return configuration
    }

    return (
        <ConfigContext.Provider value={{
            configuration: initialConfiguration,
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
