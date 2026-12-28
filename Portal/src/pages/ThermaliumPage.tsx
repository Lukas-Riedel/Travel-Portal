import { useMemo } from "react"

import PageHeader from "../components/PageHeader.tsx"
import ThermaliumDashboard from "../components/ThermaliumDashboard.tsx"
import ThermaliumRecordSummary from "../components/ThermaliumRecordSummary.tsx"
import ThermaliumSummary from "../components/ThermaliumSummary.tsx"
import { useTimezone } from "../contexts/TimezoneContext.tsx"
import { useThermaliumRecords } from "../hooks/useThermaliumRecords.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { isToday } from "../utils/timeUtils.ts"

export { loader } from "../loaders/thermaliumLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "Thermalium" } as const }

export default function ThermaliumPage() {
    const records = useThermaliumRecords()
    const deviceTimezone = useTimezone()

    const todayRecords = useMemo(() => {
        if (!records) {
            return null
        }
        return records.filter(record => isToday(record.timestamp, deviceTimezone))
    }, [records, deviceTimezone])

    return (
        <div className="space-y-4 md:space-y-8">
            <PageHeader name="Thermalium Teplice" />
            <ThermaliumSummary records={records} />
            <ThermaliumDashboard records={todayRecords} />
            <ThermaliumRecordSummary records={todayRecords} />
        </div>
    )
}
