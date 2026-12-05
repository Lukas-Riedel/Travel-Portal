import { format, isWeekend } from "date-fns"
import { useCallback } from "react"

import { useConfiguration } from "../contexts/ConfigContext.jsx"
import { publicHolidaysQuery } from "../queries/publicHolidaysQuery.ts"
import type { UsePublicHolidaysResult } from "../types/UsePublicHolidaysResult.ts"
import { ONE_MONTH_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

export const usePublicHolidays = (maxYear?: number): UsePublicHolidaysResult => {
    const { configuration } = useConfiguration()

    const countryCode = configuration?.homeLocation?.countryCode

    const { response, isLoading } = useQuery({
        ...publicHolidaysQuery({ countryCode, maxYear }),
        staleTime: ONE_MONTH_SECONDS * 1000,
        enabled: !!countryCode,
        refetchOnWindowFocus: false
    })

    const isPublicHoliday = useCallback((date: Date) => {
        if (isLoading) {
            return false
        }

        const localDateString = formatLocalDate(date)
        return (response ?? []).some(publicHoliday => publicHoliday.date === localDateString)
    }, [isLoading, response])

    const isFreeDay = useCallback((date: Date) => {
        if (isLoading) {
            return false
        }

        return isWeekend(date) || isPublicHoliday(date)
    }, [isLoading, isPublicHoliday])

    return {
        isPublicHoliday,
        isFreeDay
    }
}

function formatLocalDate(date: Date): string {
    // This format matches the one used by the API.
    return format(date, "yyyy-MM-dd")
}
