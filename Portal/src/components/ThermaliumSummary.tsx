import { DoorOpen, Users } from "lucide-react"

import { useTimezone } from "../contexts/TimezoneContext.tsx"
import { FactCardAccent } from "../types/FactCardAccent.ts"
import type { ThermaliumRecord } from "../types/ThermaliumRecord.ts"
import { formatTimestamp } from "../utils/timeUtils.ts"
import CardGrid from "./CardGrid.tsx"
import FactCard from "./FactCard.tsx"

interface ThermaliumSummaryProps {
    records: ThermaliumRecord[] | null
}

export default function ThermaliumSummary({ records }: ThermaliumSummaryProps) {
    const deviceTimezone = useTimezone()

    if (!records || records.length === 0) {
        return (
            <div className="space-y-4 md:space-y-8">
                <CardGrid rowSize={4}>
                    <FactCard
                        icon={DoorOpen}
                        label="Volná místa (Dámy)"
                        value={null} />
                    <FactCard
                        icon={DoorOpen}
                        label="Volná místa (Páni)"
                        value={null} />
                    <FactCard
                        icon={Users}
                        label="Čekající na vstup (Dámy)"
                        value={null} />
                    <FactCard
                        icon={Users}
                        label="Čekající na vstup (Páni)"
                        value={null} />
                </CardGrid>
            </div>
        )
    }

    const latest = [...records].sort((a, b) => b.timestamp - a.timestamp)[0]!

    const lastMeasuredDescription = `Poslední měření: ${formatTimestamp(latest.timestamp, "d.M.yyyy HH:mm", deviceTimezone)}`

    const freeWomenAccent = latest.freeWomen > 0
        ? FactCardAccent.Positive
        : FactCardAccent.Neutral

    const freeMenAccent = latest.freeMen > 0
        ? FactCardAccent.Positive
        : FactCardAccent.Neutral

    const waitingWomenAccent = latest.waitingWomen > 0
        ? FactCardAccent.Negative
        : FactCardAccent.Positive

    const waitingMenAccent = latest.waitingMen > 0
        ? FactCardAccent.Negative
        : FactCardAccent.Positive

    return (
        <div className="space-y-4 md:space-y-8">
            <CardGrid rowSize={4}>
                <FactCard
                    icon={DoorOpen}
                    label="Volná místa (Dámy)"
                    value={String(latest.freeWomen)}
                    description={lastMeasuredDescription}
                    accent={freeWomenAccent} />
                <FactCard
                    icon={DoorOpen}
                    label="Volná místa (Páni)"
                    value={String(latest.freeMen)}
                    description={lastMeasuredDescription}
                    accent={freeMenAccent} />
                <FactCard
                    icon={Users}
                    label="Čekající na vstup (Dámy)"
                    value={String(latest.waitingWomen)}
                    description={lastMeasuredDescription}
                    accent={waitingWomenAccent} />
                <FactCard
                    icon={Users}
                    label="Čekající na vstup (Páni)"
                    value={String(latest.waitingMen)}
                    description={lastMeasuredDescription}
                    accent={waitingMenAccent} />
            </CardGrid>
        </div>
    )
}
