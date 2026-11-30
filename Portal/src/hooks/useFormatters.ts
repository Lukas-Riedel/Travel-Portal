import { useTranslation } from "react-i18next"

import { StatisticsUnit } from "../types/CoreSwaggerTypes.ts"
import type { UseFormattersResult } from "../types/UseFormattersResult.ts"
import {
    getCurrentTimestamp,
    ONE_DAY_SECONDS,
    ONE_HOUR_SECONDS,
    ONE_MINUTE_SECONDS,
    ONE_WEEK_SECONDS
} from "../utils/timeUtils.ts"

type UnitFormatter = (value: number) => string

export function useFormatters(): UseFormattersResult {
    const { t } = useTranslation()

    const formatDuration = (value: number, includeSeconds?: boolean, forceHours?: boolean) => {
        const w = Math.floor(value / ONE_WEEK_SECONDS)
        const d = Math.floor((value % ONE_WEEK_SECONDS) / ONE_DAY_SECONDS)
        const h = Math.floor((value % (forceHours ? Number.MAX_VALUE : ONE_DAY_SECONDS)) / ONE_HOUR_SECONDS)
        const m = Math.floor((value % ONE_HOUR_SECONDS) / ONE_MINUTE_SECONDS)
        const s = Math.round(value % ONE_MINUTE_SECONDS)

        const parts: string[] = []

        if (!forceHours && w > 0) {
            parts.push(t("general.unit.week", { count: w }))
        }

        if (!forceHours && d > 0) {
            parts.push(t("general.unit.day", { count: d }))
        }

        if (h > 0) {
            parts.push(t("general.unit.hour", { count: h }))
        }

        if (m > 0) {
            parts.push(t("general.unit.minute", { count: m }))
        }

        if (includeSeconds && (s > 0 || (w === 0 && d === 0 && h === 0 && m === 0))) {
            parts.push(t("general.unit.second", { count: s }))
        }

        return parts.join(" ") || t("general.unit.hour", { count: 0 })
    }

    const formatEvents = (v: number) => t("general.unit.event", { count: v })
    const formatKilometers = (v: number) => t("general.unit.kilometer", { count: Math.round(v) })
    const formatMillimeters = (v: number) => t("general.unit.millimeter", { count: Math.round(v) })
    const formatMeters = (v: number) => t("general.unit.meter", { count: Math.round(v) })
    const formatElevationMeters = (v: number) => t("general.unit.elevation", { count: Math.round(v) })
    const formatPhotos = (v: number) => t("general.unit.photo", { count: v })
    const formatNewProblems = (v: number) => t("general.unit.problem", { count: v })
    const formatCountries = (v: number) => t("general.unit.country", { count: v })
    const formatPlaces = (v: number) => t("general.unit.place", { count: v })
    const formatDays = (v: number) => t("general.unit.day", { count: v })
    const formatFlights = (v: number) => t("general.unit.flight", { count: v })
    const formatKilograms = (v: number) => t("general.unit.kilogram", { count: Math.round(v * 10) / 10 })
    const formatSteps = (v: number) => t("general.unit.step", { count: v })
    const formatCalories = (v: number) => t("general.unit.calorie", { count: Math.round(v) })
    const formatVisits = (v: number) => t("general.unit.visit", { count: v })
    const formatAirports = (v: number) => t("general.unit.airport", { count: v })
    const formatNights = (v: number) => t("general.unit.night", { count: v })
    const formatTrips = (v: number) => t("general.unit.trip", { count: v })
    const formatChars = (v: number) => t("general.unit.char", { count: v })

    const formatLatitude = (value: number) => {
        const abs = Math.abs(value)
        const d = Math.floor(abs)
        const m = Math.floor((abs - d) * 60)
        const s = Math.round((abs - d - m / 60) * 3600)
        return `${d}° ${m}' ${s}" ${value >= 0 ? "N" : "S"}`
    }

    const formatLongitude = (value: number) => {
        const abs = Math.abs(value)
        const d = Math.floor(abs)
        const m = Math.floor((abs - d) * 60)
        const s = Math.round((abs - d - m / 60) * 3600)
        return `${d}° ${m}' ${s}" ${value >= 0 ? "E" : "W"}`
    }

    const formatTimeAgo = (timestamp: number) => {
        const seconds = Math.floor(getCurrentTimestamp() - timestamp)
        if (seconds < 60) {
            return t("general.time.ago.seconds")
        }

        const minutes = Math.floor(seconds / 60)
        if (minutes < 60) {
            return t("general.time.ago.minute", { count: minutes })
        }

        const hours = Math.floor(minutes / 60)
        if (hours < 24) {
            return t("general.time.ago.hour", { count: hours })
        }

        const days = Math.floor(hours / 24)
        return t("general.time.ago.day", { count: days })
    }

    const formatRefreshedBefore = (timestamp: number) => {
        const seconds = Math.floor(getCurrentTimestamp() - timestamp)
        if (seconds < 60) {
            return t("general.time.refreshed.ago.seconds")
        }

        const minutes = Math.floor(seconds / 60)
        if (minutes < 60) {
            return t("general.time.refreshed.ago.minute", { count: minutes })
        }

        const hours = Math.floor(minutes / 60)
        if (hours < 24) {
            return t("general.time.refreshed.ago.hour", { count: hours })
        }

        const days = Math.floor(hours / 24)
        return t("general.time.refreshed.ago.day", { count: days })
    }

    const formatStatisticsUnit = (unit: StatisticsUnit, value: number, mainCurrency?: string) => {
        const unitFormatters: Record<StatisticsUnit, UnitFormatter> = {
            [StatisticsUnit.Kilometers]: formatKilometers,
            [StatisticsUnit.ElevationMeters]: formatElevationMeters,
            [StatisticsUnit.Photos]: formatPhotos,
            [StatisticsUnit.Duration]: value => formatDuration(value, false, true),
            [StatisticsUnit.Countries]: formatCountries,
            [StatisticsUnit.Places]: formatPlaces,
            [StatisticsUnit.MainCurrency]: value => `${value} ${mainCurrency || ""}`.trim(),
            [StatisticsUnit.Days]: formatDays,
            [StatisticsUnit.Flights]: formatFlights,
            [StatisticsUnit.Steps]: formatSteps,
            [StatisticsUnit.BeforeDaysTimestamp]: formatTimeAgo,
            [StatisticsUnit.Visits]: formatVisits,
            [StatisticsUnit.Airports]: formatAirports,
            [StatisticsUnit.Nights]: formatNights,
            [StatisticsUnit.Trips]: formatTrips,
            [StatisticsUnit.Latitude]: formatLatitude,
            [StatisticsUnit.Longitude]: formatLongitude
        }

        return unitFormatters[unit] ? unitFormatters[unit](value) : `${value} ${unit}`
    }

    return {
        formatDuration,
        formatEvents,
        formatMillimeters,
        formatKilometers,
        formatMeters,
        formatElevationMeters,
        formatPhotos,
        formatNewProblems,
        formatCountries,
        formatPlaces,
        formatDays,
        formatFlights,
        formatKilograms,
        formatSteps,
        formatCalories,
        formatVisits,
        formatAirports,
        formatNights,
        formatTrips,
        formatChars,
        formatLatitude,
        formatLongitude,
        formatTimeAgo,
        formatRefreshedBefore,
        formatStatisticsUnit
    }
}
