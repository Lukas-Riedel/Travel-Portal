import type { ShouldRevalidateFunctionArgs } from "react-router"

import { type AdminMenuTabName } from "../types/AdminMenuTabName.ts"
import type { AdminNavigationTarget } from "../types/AdminNavigationTarget.ts"
import { AppLinkTarget } from "../types/AppLinkTarget.ts"
import type { Coordinates } from "../types/Coordinates.ts"
import type {
    Airline,
    Airport,
    AirportIdentifier,
    Category,
    CategoryIdentifier,
    Flight,
    Label,
    Place,
    PlaceIdentifier,
    Trip,
    TripIdentifier,
    Year,
    YearIdentifier
} from "../types/CoreSwaggerTypes.ts"
import type { Navigable } from "../types/Navigable.ts"
import type { PlaceAlbum } from "../types/PlaceAlbum.ts"
import { PlansMenuTabName } from "../types/PlansMenuTabName.ts"
import type { PlansNavigationTarget } from "../types/PlansNavigationTarget.ts"
import { StaticNavigationTarget } from "../types/StaticNavigationTarget.ts"
import { type StatisticsMenuTabName } from "../types/StatisticsMenuTabName.ts"
import type { StatisticsNavigationTarget } from "../types/StatisticsNavigationTarget.ts"
import { getEnv } from "./envUtils.ts"
import { formatTimestamp } from "./timeUtils.ts"

const PLAN_PAGE_PREFIX = "/plan"
const YEAR_PAGE_PREFIX = "/year"
const AIRLINE_PAGE_PREFIX = "/airline"
const AIRPORT_PAGE_PREFIX = "/airport"
const CATEGORY_PAGE_PREFIX = "/category"
const PLACE_PAGE_PREFIX = "/place"
const TRIP_PAGE_PREFIX = "/trip"
const ALBUM_PAGE_PREFIX = "/album"
const LABEL_PAGE_PREFIX = "/label"
const ADMIN_PAGE_PREFIX = "/admin"
const CHAT_PAGE_PREFIX = "/chat"
const LIFESTYLE_PAGE_PREFIX = "/lifestyle"
const DEBT_PAGE_PREFIX = "/debt"
const HIGHLIGHT_PAGE_PREFIX = "/highlight"
const TRACKER_PAGE_PREFIX = "/tracker"
const FLIGHT_PAGE_PREFIX = "/flight"
const STATISTICS_PAGE_PREFIX = "/statistics"
const FEED_PAGE_PREFIX = "/feed"
const PLAN_CONSIDERED_PAGE_PREFIX = "/considered"
const PLAN_VISITED_PAGE_PREFIX = "/visited"
const PLAN_TRIPS_PAGE_PREFIX = "/trips"

export const RECENT_PLACES_LIMIT_STEP = 10
export const LIMIT_SEARCH_PARAM = "limit"

const isYearNumber = (to: Navigable): to is number => typeof to === "number" && (to as number) >= 1900
const isYearObject = (to: Navigable): to is Year | YearIdentifier => typeof to === "object" && typeof (to as Year).id === "number"
const isAirline = (to: Navigable): to is Airline => (to as Airline).codes !== undefined
const isAirport = (to: Navigable): to is Airport | AirportIdentifier => (to as Airport).shortName !== undefined || ((to as AirportIdentifier).code !== undefined && (to as AirportIdentifier).latitude !== undefined)
const isCategory = (to: Navigable): to is Category | CategoryIdentifier => (to as Category).category !== undefined
const isPlace = (to: Navigable): to is Place | PlaceIdentifier => (to as PlaceIdentifier).score !== undefined
// TODO: TripIdentifier without year is structurally identical to Label ({ id, name }) and cannot be distinguished at runtime. A TripIdentifier without year will fall through to isLabel.
const isTrip = (to: Navigable): to is Trip | TripIdentifier => (to as Trip).countries !== undefined || (to as TripIdentifier).year !== undefined
// TODO: AirlineIdentifier and Label are structurally identical ({ id, name }) and cannot be distinguished at runtime. AirlineIdentifier will fall through to isLabel and incorrectly route to /label/:id.
const isLabel = (to: Navigable): to is Label => (to as Label).name !== undefined && !isAirline(to) && !isCategory(to) && !isPlace(to) && !isTrip(to)
const isPlaceAlbum = (to: Navigable): to is PlaceAlbum => (to as PlaceAlbum).place !== undefined && (to as PlaceAlbum).album !== undefined
const isAdminNavigationTarget = (to: Navigable): to is AdminNavigationTarget => typeof to === "object" && to !== null && "adminTab" in to
const isPlansNavigationTarget = (to: Navigable): to is PlansNavigationTarget => typeof to === "object" && to !== null && "plansTab" in to
const isStatisticsNavigationTarget = (to: Navigable): to is StatisticsNavigationTarget => typeof to === "object" && to !== null && "statisticsTab" in to
const isStaticNavigationTarget = (to: Navigable): to is StaticNavigationTarget => typeof to === "number" && StaticNavigationTarget[to] !== undefined

export function getPath(to: Navigable, target: AppLinkTarget = AppLinkTarget.Default, currentPath?: string): string {
    const isPlanContext = target === AppLinkTarget.Plans || currentPath?.startsWith(PLAN_PAGE_PREFIX)
    const planPrefix = isPlanContext ? PLAN_PAGE_PREFIX : ""

    if (isYearNumber(to)) {
        return YEAR_PAGE_PREFIX + "/" + to
    }
    else if (isYearObject(to)) {
        return YEAR_PAGE_PREFIX + "/" + to.id
    }
    else if (isAirline(to)) {
        return AIRLINE_PAGE_PREFIX + "/" + to.id
    }
    else if (isAirport(to)) {
        return AIRPORT_PAGE_PREFIX + "/" + to.id
    }
    else if (isCategory(to)) {
        return planPrefix + CATEGORY_PAGE_PREFIX + "/" + to.id
    }
    else if (isPlace(to)) {
        return planPrefix + PLACE_PAGE_PREFIX + "/" + to.id
    }
    else if (isTrip(to)) {
        return planPrefix + TRIP_PAGE_PREFIX + "/" + to.id
    }
    else if (isLabel(to)) {
        return planPrefix + LABEL_PAGE_PREFIX + "/" + to.id
    }
    else if (isPlaceAlbum(to)) {
        return planPrefix + PLACE_PAGE_PREFIX + "/" + to.place.id + ALBUM_PAGE_PREFIX + "/" + to.album.id
    }
    else if (isAdminNavigationTarget(to)) {
        return ADMIN_PAGE_PREFIX + "/" + to.adminTab + (to.key ? `?key=${encodeURIComponent(to.key)}` : "")
    }
    else if (isPlansNavigationTarget(to)) {
        if (to.plansTab === PlansMenuTabName.ConsideredPlaces) {
            return PLAN_PAGE_PREFIX + PLAN_CONSIDERED_PAGE_PREFIX
        }
        else if (to.plansTab === PlansMenuTabName.VisitedPlaces) {
            return PLAN_PAGE_PREFIX + PLAN_VISITED_PAGE_PREFIX
        }
        else if (to.plansTab === PlansMenuTabName.ConsideredTrips) {
            return PLAN_PAGE_PREFIX + PLAN_TRIPS_PAGE_PREFIX
        }
    }
    else if (isStatisticsNavigationTarget(to)) {
        return STATISTICS_PAGE_PREFIX + "/" + to.statisticsTab
    }
    else if (isStaticNavigationTarget(to)) {
        if (to === StaticNavigationTarget.Highlights) {
            return currentPath + "/" + HIGHLIGHT_PAGE_PREFIX
        }
        else if (to === StaticNavigationTarget.Home) {
            return "/"
        }
        else if (to === StaticNavigationTarget.Feed) {
            return FEED_PAGE_PREFIX
        }
        else if (to === StaticNavigationTarget.Trips) {
            return TRIP_PAGE_PREFIX
        }
        else if (to === StaticNavigationTarget.Places) {
            return PLACE_PAGE_PREFIX
        }
        else if (to === StaticNavigationTarget.Flights) {
            return FLIGHT_PAGE_PREFIX
        }
        else if (to === StaticNavigationTarget.Statistics) {
            return STATISTICS_PAGE_PREFIX
        }
        else if (to === StaticNavigationTarget.Plan) {
            return PLAN_PAGE_PREFIX + PLAN_CONSIDERED_PAGE_PREFIX
        }
        else if (to === StaticNavigationTarget.Tracker) {
            return TRACKER_PAGE_PREFIX
        }
        else if (to === StaticNavigationTarget.Admin) {
            return ADMIN_PAGE_PREFIX
        }
        else if (to === StaticNavigationTarget.Chat) {
            return CHAT_PAGE_PREFIX
        }
        else if (to === StaticNavigationTarget.Lifestyle) {
            return LIFESTYLE_PAGE_PREFIX
        }
        else if (to === StaticNavigationTarget.Debts) {
            return DEBT_PAGE_PREFIX
        }
    }

    return ""
}

export function getMapLink(address: string): string {
    return `https://www.google.com/maps/search/${encodeURIComponent(address)}`
}

export function getSatelliteLink(coordinates: Coordinates): string {
    return `https://www.windy.com/${coordinates.latitude}/${coordinates.longitude}?satellite`
}

export function getFlightLink(flight: string): string {
    return `https://www.flightradar24.com/data/flights/${flight}`
}

export function getAircraftLink(registration: string): string {
    return `https://www.flightradar24.com/data/aircraft/${registration}`
}

export function getFlightPriceLink(flight: Flight, deviceTimezone: string): string {
    return `https://www.google.com/travel/flights?q=One way flight from ${flight.from.shortName} to ${flight.to.shortName} on ${formatTimestamp(flight.start, "d.M.yyyy", flight.from.timezone ?? deviceTimezone)}`
}

export function getGoogleCalendarLink(date: Date): string {
    return `https://calendar.google.com/calendar/u/0/r/week/${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`
}

export function getGoogleCloudAuthenticationLink(): string {
    return (getEnv("IAM_BASE_URL") || "") + "/google/auth"
}

export function getAdminNavigationTarget(adminTab: AdminMenuTabName, key?: string): AdminNavigationTarget {
    return { adminTab, key }
}

export function getPlansNavigationTarget(plansTab: PlansMenuTabName): PlansNavigationTarget {
    return { plansTab }
}

export function getStatisticsNavigationTarget(statisticsTab: StatisticsMenuTabName): StatisticsNavigationTarget {
    return { statisticsTab }
}

export function getRecentPlacesLimit(searchParams: URLSearchParams): number {
    const limit = Math.floor(Number(searchParams.get(LIMIT_SEARCH_PARAM)))
    return limit > 0 ? limit : RECENT_PLACES_LIMIT_STEP
}

export function shouldRevalidate({ currentUrl, nextUrl, formMethod, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs): boolean {
    if (!formMethod && currentUrl.pathname === nextUrl.pathname && currentUrl.search !== nextUrl.search) {
        return false
    }

    return defaultShouldRevalidate
}
