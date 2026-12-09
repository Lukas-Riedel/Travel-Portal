import { addDays, eachDayOfInterval, endOfDay, format, fromUnixTime, getDay, isSameDay, startOfDay } from "date-fns"
import { fromZonedTime, toZonedTime } from "date-fns-tz"

import { getCoordinates } from "../clients/coreClient.ts"
import type { Place, Trip } from "../types/CoreSwaggerTypes.ts"
import { getEnv } from "./envUtils.ts"

export const ONE_MINUTE_SECONDS = 60
export const ONE_HOUR_SECONDS = 60 * ONE_MINUTE_SECONDS
export const ONE_DAY_SECONDS = 24 * ONE_HOUR_SECONDS
export const ONE_WEEK_SECONDS = 7 * ONE_DAY_SECONDS
export const ONE_MONTH_SECONDS = 30 * ONE_DAY_SECONDS

const TIMEZONE_COOKIE_NAME = "portalTimezone"
const TIMEZONE_COOKIE_MAX_AGE_SECONDS = 365 * ONE_DAY_SECONDS
const FALLBACK_TIMEZONE = "UTC"

export function storeTimezoneCookie(timezone: string): void {
    document.cookie = `${TIMEZONE_COOKIE_NAME}=${encodeURIComponent(timezone)}; Path=/; SameSite=Lax; Secure; Max-Age=${TIMEZONE_COOKIE_MAX_AGE_SECONDS}`
}

export function getCurrentYear(): number {
    return new Date().getFullYear()
}

export function getCurrentTimestamp(): number {
    return Math.floor(Date.now() / 1000)
}

export function getMaximumAllowedTimetamp(): number {
    const val = getEnv("MAXIMUM_ALLOWED_TIMESTAMP")
    return val ? Number(val) : 0
}

export function getCurrentOrMaximumAllowedTimestamp(): number {
    return Math.min(getCurrentTimestamp(), getMaximumAllowedTimetamp())
}

export function getStartOfTodayOrMaximumAllowedTimestamp(timezone?: string): number {
    const startOfToday = timezone
        ? fromZonedTime(startOfDay(toZonedTime(new Date(), timezone)), timezone)
        : startOfDay(new Date())
    return Math.min(startOfToday.getTime() / 1000, getMaximumAllowedTimetamp())
}

export function getEndOfTodayOrMaximumAllowedTimestamp(timezone?: string): number {
    const endOfToday = timezone
        ? fromZonedTime(endOfDay(toZonedTime(new Date(), timezone)), timezone)
        : endOfDay(new Date())
    return Math.min(endOfToday.getTime() / 1000, getMaximumAllowedTimetamp())
}

export function getZonedDate(dateOrTimestamp: number | Date, timezone: string): Date {
    return typeof dateOrTimestamp === "number"
        ? toZonedTime(fromUnixTime(dateOrTimestamp), timezone)
        : toZonedTime(dateOrTimestamp, timezone)
}

export function getTimezoneOrDefault(timezone?: string): string {
    return timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || FALLBACK_TIMEZONE
}

export function formatTimestamp(dateOrTimestamp: number | Date, timestampFormat: string, timezone: string) {
    return format(getZonedDate(typeof dateOrTimestamp === "number" ? dateOrTimestamp : (dateOrTimestamp.getTime() / 1000), timezone), timestampFormat)
}

export function formatDateRange(startDateOrTimestamp: number | Date, endDateOrTimestamp: number | Date, timestampFormat: string, timezone: string): string {
    const startFormatted = formatTimestamp(startDateOrTimestamp, timestampFormat, timezone)
    const endFormatted = formatTimestamp(endDateOrTimestamp, timestampFormat, timezone)

    if (startFormatted === endFormatted) {
        return startFormatted
    }

    const delimiter = startFormatted.match(/[^a-zA-Z0-9]/)?.[0]
    if (!delimiter) {
        return `${startFormatted} - ${endFormatted}`
    }

    const startParts = startFormatted.split(delimiter)
    const endParts = endFormatted.split(delimiter)

    while (startParts.length > 1 && startParts[startParts.length - 1] === endParts[startParts.length - 1]) {
        startParts.pop()
    }

    const shortStart = startParts.join(delimiter) + (delimiter === "." ? delimiter : "")
    return `${shortStart} - ${endFormatted}`
}

export function getDate(dateOrTimestamp: number | Date): Date {
    return typeof dateOrTimestamp === "number" ? new Date(dateOrTimestamp * 1000) : dateOrTimestamp
}

export function getDayIndex(dateOrTimestamp: number | Date): number {
    return (typeof dateOrTimestamp === "number" ? Math.floor(dateOrTimestamp / ONE_DAY_SECONDS) : Math.floor(dateOrTimestamp.getTime() / (1000 * ONE_DAY_SECONDS))) + 2
}

export async function getAirportTimezone(airportName: string): Promise<string> {
    return (await getCoordinates(airportName))?.timezone
}

export async function getAirportLocalTime(airportName: string, datetime: Date): Promise<number> {
    return Math.round(fromZonedTime(datetime, await getAirportTimezone(airportName))?.getTime() / 1000)
}

export function isToday(timestamp: number, timezone: string): boolean {
    return isSameDay(getZonedDate(timestamp, timezone), toZonedTime(new Date(), timezone))
}

export function getDaysFromTodayThrough(end: number, timezone: string, offsetDays?: number): Date[] {
    const today = toZonedTime(new Date(), timezone)
    return eachDayOfInterval({
        start: startOfDay(offsetDays ? addDays(today, 1) : today),
        end: startOfDay(getZonedDate(end, timezone))
    })
}

// TODO: Move to Trip?
export function getTripDays(trip?: Trip, places?: Place[], timezone?: string): Date[] | undefined {
    const realTripStart = trip?.start ?? (places && places.length > 0 ? Math.min(...places.flatMap(place => place?.dates ?? []).map(date => date.start)) : undefined)
    const realTripEnd = trip?.end ?? (places && places.length > 0 ? Math.max(...places.flatMap(place => place?.dates ?? []).map(date => date.end)) : undefined)

    if (!realTripStart || !realTripEnd) {
        return undefined
    }

    return eachDayOfInterval({
        start: startOfDay(getZonedDate(realTripStart, getTimezoneOrDefault(timezone))),
        end: startOfDay(getZonedDate(realTripEnd - 1, getTimezoneOrDefault(timezone)))
    })
}

export function isTodayOrFutureDay(date: Date, timezone?: string): boolean {
    const todayStart = startOfDay(toZonedTime(new Date(), getTimezoneOrDefault(timezone)))
    return date >= todayStart
}

export function getCurrentHour(timezone?: string): number {
    return toZonedTime(new Date(), getTimezoneOrDefault(timezone)).getHours()
}

export function isBeginningOfCurrentYear(date: Date): boolean {
    return date.getDate() === 1 && date.getMonth() === 0 && date.getFullYear() !== new Date().getFullYear()
}

export function getWeekday(date: Date): number {
    return (getDay(date) + 6) % 7
}

export function getNoonTimestamp(date: Date): number {
    const newDate = new Date(date)
    newDate.setHours(12, 0, 0, 0)
    return Math.floor(newDate.getTime() / 1000)
}

// TODO: There's a date-fns implementation of this method. Should we use it?
export function getDayOfYear(date: Date): number {
    return Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 1)) / (ONE_DAY_SECONDS * 1000))
}
