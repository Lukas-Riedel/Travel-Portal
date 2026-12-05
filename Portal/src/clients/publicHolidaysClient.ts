import type { AxiosInstance } from "axios"
import axios from "axios"

import { getCurrentYear } from "../utils/timeUtils.ts"

export interface PublicHoliday {
    date: string
}

// TODO: Cache results to Redis.
export const listAllPublicHolidays = async (countryCode: string, maxYear?: number): Promise<PublicHoliday[]> => {
    const currentYear = getCurrentYear()
    const years = [...Array((maxYear ?? currentYear) - currentYear + 2)].map((_, i) => currentYear - 1 + i)
    return (await Promise.all(years.map(year => listPublicHolidays(year, countryCode)))).flat()
}

export const listPublicHolidays = async (year: number, countryCode: string): Promise<PublicHoliday[]> =>
    publicHolidaysClient.get<PublicHoliday[]>(`PublicHolidays/${year}/${countryCode}`).then(response => response.data)

const publicHolidaysClient: AxiosInstance = axios.create({
    baseURL: "https://date.nager.at/api/v3",
    headers: {
        "Content-Type": "application/json"
    }
})
