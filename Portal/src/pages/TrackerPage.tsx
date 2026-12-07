import TimeOffBalanceSummary from "../components/TimeOffBalanceSummary"
import TrackerCalendar from "../components/TrackerCalendar"
import TripTable from "../components/TripTable"
import { useAuth } from "../contexts/AuthContext"
import { usePublicHolidays } from "../hooks/usePublicHolidays"
import { useRegularTrips } from "../hooks/useRegularTrips"
import { useTimeTrackingEvents } from "../hooks/useTimeTrackingEvents"
import { TimeTrackingEventType, TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { isFutureTrip } from "../utils/tripUtils.ts"

const TRACKED_EVENT_TYPES = [TimeTrackingEventType.Overtime, TimeTrackingEventType.Vacation, TimeTrackingEventType.Selfcare, TimeTrackingEventType.Bonus, TimeTrackingEventType.PlannedWork]

export { loader } from "../loaders/trackerLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.label.tracker" } as const }

export default function TrackerPage() {
    const { hasRole } = useAuth()

    const { trips } = useRegularTrips({ include: [TripIncludedEntity.Flights] })
    const { timeTrackingEvents, createTimeTrackingEvent, removeTimeTrackingEvent } = useTimeTrackingEvents(TRACKED_EVENT_TYPES)
    const futureTrips = trips?.filter(trip => trip && isFutureTrip(trip)) ?? null
    const { isFreeDay } = usePublicHolidays(futureTrips?.at(-1)?.year)

    return hasRole(UserRole.TrackerRead) && (
        <>
            <TimeOffBalanceSummary timeTrackingEvents={timeTrackingEvents} />
            <TrackerCalendar
                trips={trips}
                isFreeDay={isFreeDay}
                timeTrackingEvents={timeTrackingEvents}
                onEventCreated={hasRole(UserRole.TrackerEdit) ? createTimeTrackingEvent : undefined}
                onEventRemoved={hasRole(UserRole.TrackerEdit) ? removeTimeTrackingEvent : undefined} />
            {hasRole(UserRole.PortalFutureRead) && (
                <TripTable
                    trips={futureTrips}
                    isFreeDay={isFreeDay}
                    timeTrackingEvents={timeTrackingEvents} />
            )}
        </>
    )
}
