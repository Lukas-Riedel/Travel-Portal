import { createContext, type ReactNode, useContext, useEffect, useState } from "react"

import { getTimezoneOrDefault, storeTimezoneCookie } from "../utils/timeUtils.ts"

const TimezoneContext = createContext<string | undefined>(undefined)

interface TimezoneProviderProps {
    initialTimezone: string
    children: ReactNode
}

export function TimezoneProvider({ initialTimezone, children }: TimezoneProviderProps) {
    const [timezone, setTimezone] = useState(initialTimezone)

    useEffect(() => {
        const deviceTimezone = getTimezoneOrDefault()
        storeTimezoneCookie(deviceTimezone)
        setTimezone(deviceTimezone)
    }, [])

    return (
        <TimezoneContext.Provider value={timezone}>
            {children}
        </TimezoneContext.Provider>
    )
}

export const useTimezone = (): string => {
    const context = useContext(TimezoneContext)
    if (context === undefined) {
        throw new Error("The useTimezone hook must be used within TimezoneProvider.")
    }

    return context
}
