import type { AxiosError } from "axios"

let coreErrorLogger: ((error: AxiosError) => void) | undefined

export const setCoreErrorLogger = (logger: (error: AxiosError) => void) => {
    coreErrorLogger = logger
}

export const logCoreError = (error: AxiosError) => coreErrorLogger?.(error)
