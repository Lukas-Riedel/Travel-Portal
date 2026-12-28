import PageHeader from "../components/PageHeader.tsx"
import ThermaliumDashboard from "../components/ThermaliumDashboard.tsx"
import ThermaliumRecordSummary from "../components/ThermaliumRecordSummary.tsx"
import ThermaliumSummary from "../components/ThermaliumSummary.tsx"
import { useThermaliumRecords } from "../hooks/useThermaliumRecords.ts"

export { loader } from "../loaders/thermaliumLoader.ts"

export default function ThermaliumPage() {
    const records = useThermaliumRecords()

    return (
        <div className="space-y-4 md:space-y-8">
            <PageHeader name="Thermalium Teplice" />
            <ThermaliumSummary records={records} />
            <ThermaliumDashboard records={records} />
            <ThermaliumRecordSummary records={records} />
        </div>
    )
}
