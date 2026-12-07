import { startOfDay, subDays } from "date-fns"
import { useMemo } from "react"

import LifestyleDashboard from "../components/LifestyleDashboard.tsx"
import LifestyleEventSummary from "../components/LifestyleEventSummary.tsx"
import LifestyleSummary from "../components/LifestyleSummary.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useConfiguration } from "../contexts/ConfigContext.tsx"
import { useLifestyleEvents } from "../hooks/useLifestyleEvents.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getCurrentTimestamp, ONE_DAY_SECONDS } from "../utils/timeUtils.ts"

const MONITORED_PERIOD_DAYS = 30
const RECENT_PERIOD_DAYS = 10

export { loader } from "../loaders/lifestyleLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.label.lifestyle" } as const }

export default function LifestylePage() {
    const { hasRole } = useAuth()
    const { configuration } = useConfiguration()
    const { events, createLifestyleEvent, updateLifestyleEventContent, removeLifestyleEvent } = useLifestyleEvents(getCurrentTimestamp() - MONITORED_PERIOD_DAYS * ONE_DAY_SECONDS)

    const recentUserEvents = useMemo(() => {
        const cutoff = Math.floor(startOfDay(subDays(new Date(), RECENT_PERIOD_DAYS - 1)).getTime() / 1000)
        return [...(events ?? [])]
            .filter(e => e.timestamp >= cutoff)
            .sort((a, b) => b.timestamp - a.timestamp)
    }, [events])

    return hasRole(UserRole.LifestyleRead) && configuration?.lifestyle?.trackingEnabled && (
        <div className="space-y-4 md:space-y-8">
            <LifestyleSummary
                events={events}
                monitoredPeriodDays={MONITORED_PERIOD_DAYS}
                onLifestyleEventCreated={hasRole(UserRole.LifestyleEdit) ? createLifestyleEvent : undefined} />
            <LifestyleDashboard
                events={events}
                monitoredPeriodDays={MONITORED_PERIOD_DAYS}
                recentPeriodDays={RECENT_PERIOD_DAYS} />
            <LifestyleEventSummary
                events={events ? recentUserEvents : null}
                onLifestyleEventCreated={hasRole(UserRole.LifestyleEdit) ? createLifestyleEvent : undefined}
                onLifestyleEventContentUpdated={hasRole(UserRole.LifestyleEdit) ? updateLifestyleEventContent : undefined}
                onLifestyleEventDeleted={hasRole(UserRole.LifestyleEdit) ? removeLifestyleEvent : undefined} />
        </div>
    )
}
