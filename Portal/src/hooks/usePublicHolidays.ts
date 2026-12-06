import { format, isWeekend } from "date-fns"
import { useCallback } from "react"

import { useConfiguration } from "../contexts/ConfigContext.jsx"
import { publicHolidaysQuery } from "../queries/publicHolidaysQuery.ts"
import type { UsePublicHolidaysResult } from "../types/UsePublicHolidaysResult.ts"
import { useQuery } from "./useQuery.ts"

export const usePublicHolidays = (maxYear?: number): UsePublicHolidaysResult => {
    const { configuration } = useConfiguration()

    const countryCode = configuration?.homeLocation?.countryCode

    const { response } = useQuery({
        ...publicHolidaysQuery({ countryCode, maxYear }),
    })

    const isPublicHoliday = useCallback((date: Date) => {
        const localDateString = formatLocalDate(date)
        return (response ?? []).some(publicHoliday => publicHoliday.date === localDateString)
    }, [response])

    const isFreeDay = useCallback((date: Date) => {
        return isWeekend(date) || isPublicHoliday(date)
    }, [isPublicHoliday])

    return {
        isPublicHoliday,
        isFreeDay
    }
}

function formatLocalDate(date: Date): string {
    // This format matches the one used by the API.
    return format(date, "yyyy-MM-dd")
}
