import type { LucideIcon } from "lucide-react"

import { type Statistics, StatisticsName, StatisticsUnit, type Year } from "../types/CoreSwaggerTypes.ts"
import { StatisticsCardVariant } from "../types/StatisticsCardVariant.ts"
import CardGrid from "./CardGrid.tsx"
import StatisticsCard from "./StatisticsCard.tsx"

const FACT_MAX_ROW_SIZE = 5

const STANDINGS_VARIANTS_ORDER = [StatisticsCardVariant.Pie, StatisticsCardVariant.Bars, StatisticsCardVariant.List]
const UNITS_WITHOUT_BARS = new Set<StatisticsUnit>([StatisticsUnit.Latitude, StatisticsUnit.Longitude, StatisticsUnit.ElevationMeters])

const PIE_CHART_STATISTICS = new Set<StatisticsName>([
    StatisticsName.VISITED_PLACES_PER_CATEGORY,
    StatisticsName.VISITED_PLACES_PER_COUNTRY,
    StatisticsName.VISITED_PLACES_PER_CONTINENT,
    StatisticsName.TOTAL_TRAVEL_DAYS_PER_CONTINENT,
    StatisticsName.TOTAL_TRAVEL_DAYS_PER_COUNTRY,
    StatisticsName.MOST_PHOTOS_PER_CATEGORY,
    StatisticsName.MOST_PHOTOS_PER_COUNTRY,
    StatisticsName.MOST_USED_AIRPORTS,
    StatisticsName.MOST_USED_AIRCRAFTS,
    StatisticsName.MOST_USED_AIRLINES,
    StatisticsName.MOST_USED_CAMERAS,
    StatisticsName.TOTAL_AIRBORNE_TIME_PER_AIRCRAFT,
    StatisticsName.TOTAL_AIRBORNE_TIME_PER_AIRLINE,
    StatisticsName.TOTAL_AIRBORNE_DISTANCE_PER_AIRCRAFT,
    StatisticsName.TOTAL_AIRBORNE_DISTANCE_PER_AIRLINE
])

interface StatisticsCardGridProps {
    statistics: Statistics[] | null
    rowSize: number
    columnSize?: number
    years?: Year[] | null
    icon?: LucideIcon
}

export default function StatisticsCardGrid({ statistics, rowSize, columnSize, years, icon }: StatisticsCardGridProps) {
    const facts = statistics?.filter(item => !Array.isArray(item.value))
    const standings = statistics?.filter(item => Array.isArray(item.value))

    const getStandingsVariant = (statistics: Statistics): StatisticsCardVariant => {
        if (PIE_CHART_STATISTICS.has(statistics.name)) {
            return StatisticsCardVariant.Pie
        }

        const values = Array.isArray(statistics.value) ? statistics.value.map(item => Number(item.value)) : []
        return !UNITS_WITHOUT_BARS.has(statistics.unit) && values.every(value => Number.isFinite(value) && value > 0)
            ? StatisticsCardVariant.Bars
            : StatisticsCardVariant.List
    }

    const orderedStandings = standings
        ?.map(item => ({ item, variant: getStandingsVariant(item) }))
        ?.sort((a, b) => STANDINGS_VARIANTS_ORDER.indexOf(a.variant) - STANDINGS_VARIANTS_ORDER.indexOf(b.variant))

    return (
        <>
            {facts && facts.length > 0 && (
                <CardGrid
                    rowSize={Math.min(facts.length, FACT_MAX_ROW_SIZE)}
                    className="mt-6 mb-0">
                    {facts.map(item => (
                        <StatisticsCard
                            key={item.name}
                            statistics={item}
                            years={years} />
                    ))}
                </CardGrid>
            )}
            {facts && facts.length > 0 && standings && standings.length > 0 && (
                <hr className="my-6 border-gray-200" />
            )}
            {(!orderedStandings || orderedStandings.length > 0) && (
                <CardGrid
                    rowSize={rowSize}
                    columnSize={columnSize}>
                    {orderedStandings?.map(({ item, variant }) => (
                        <StatisticsCard
                            key={item.name}
                            statistics={item}
                            variant={variant}
                            icon={icon} />
                    ))}
                </CardGrid>
            )}
        </>
    )
}
