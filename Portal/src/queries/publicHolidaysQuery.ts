import { listAllPublicHolidays, type PublicHoliday } from "../clients/publicHolidaysClient.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"
import { getCurrentYear } from "../utils/timeUtils.ts"

interface PublicHolidaysQueryProps {
    countryCode?: string
    maxYear?: number
}

export const publicHolidaysQuery = ({ countryCode, maxYear }: PublicHolidaysQueryProps): QueryDefinition<PublicHoliday[]> => ({
    queryKey: ["publicHolidays", countryCode, `${getCurrentYear()}`, `${maxYear}`],
    queryFn: () => listAllPublicHolidays(countryCode!, maxYear)
})
