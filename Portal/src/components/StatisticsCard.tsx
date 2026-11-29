import type { LucideIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"

import { useConfiguration } from "../contexts/ConfigContext.tsx"
import { useFormatters } from "../hooks/useFormatters.ts"
import type { Statistics, StatisticsUnit, Year } from "../types/CoreSwaggerTypes.ts"
import { StatisticsCardVariant } from "../types/StatisticsCardVariant.ts"
import { cn } from "../utils/formattingUtils.ts"
import { getCurrentYear } from "../utils/timeUtils.ts"
import Card from "./Card.tsx"
import LoadingCard from "./LoadingCard.tsx"
import HoverTooltip from "./Tooltip.tsx"

const getPieColor = (index: number, count: number) => `hsl(${(index * 360) / count}, 65%, 55%)`

interface StatisticsCardProps {
    statistics: Statistics | null
    years?: Year[] | null
    variant?: StatisticsCardVariant
    icon?: LucideIcon
}

interface ChartValue {
    name: string
    value: number
}

interface ChartProps {
    values: ChartValue[]
    unit: StatisticsUnit
}

interface TooltipProps {
    active?: boolean
    payload?: Array<{ payload: ChartValue }>
    unit: StatisticsUnit
}

export default function StatisticsCard({ statistics, years, variant = StatisticsCardVariant.Bars, icon: Icon }: StatisticsCardProps) {
    const { t } = useTranslation()
    const { configuration } = useConfiguration()
    const { formatStatisticsUnit } = useFormatters()

    if (!statistics) {
        return (
            <LoadingCard />
        )
    }

    const name = t(`statistics.name.${statistics.name}`)
    const mainCurrency = configuration?.expensify?.mainCurrency

    if (Array.isArray(statistics.value)) {
        const values = statistics.value.map(value => ({ name: value.key, value: Number(value.value) }))
        const maxValue = Math.max(...values.map(value => value.value))
        const pie = variant === StatisticsCardVariant.Pie
        const hasBars = variant === StatisticsCardVariant.Bars

        return (
            <Card>
                <div className="text-lg text-center font-semibold mb-4">
                    {name}
                </div>
                {pie && (
                    <StandingStatisticsPieChart
                        values={values}
                        unit={statistics.unit} />
                )}
                <ol className="space-y-2 text-sm">
                    {values.map((value, index) => (
                        <li key={index}>
                            <div className="flex items-center justify-between gap-3">
                                <span className="flex items-center gap-2 min-w-0">
                                    {pie ? (
                                        <span
                                            className="w-2.5 h-2.5 rounded-full shrink-0"
                                            style={{ backgroundColor: getPieColor(index, values.length) }} />
                                    ) : (
                                        <span className="text-gray-400 w-5 shrink-0 text-right">
                                            {index + 1}.
                                        </span>
                                    )}
                                    <span className="relative group min-w-0">
                                        <span className="block truncate">
                                            {value.name}
                                        </span>
                                        <HoverTooltip>
                                            {Icon && <Icon size={14} />}
                                            {value.name}
                                        </HoverTooltip>
                                    </span>
                                </span>
                                <span className="text-gray-500 whitespace-nowrap">
                                    {formatStatisticsUnit(statistics.unit, value.value, mainCurrency)}
                                </span>
                            </div>
                            {hasBars && (
                                <div className="h-1.5 mt-1 ml-7 rounded-full bg-gray-100">
                                    <div
                                        className={cn("h-full rounded-full", index === 0 ? "bg-blue-700" : "bg-blue-400")}
                                        style={{ width: `${(value.value / maxValue) * 100}%` }} />
                                </div>
                            )}
                        </li>
                    ))}
                </ol>
            </Card>
        )
    }

    const yearValues = (years ?? [])
        .filter(year => year.id <= getCurrentYear())
        .map(year => ({ name: `${year.id}`, value: Number(year.statistics?.find(item => item.name === statistics.name)?.value) }))
        .filter(year => year.value)

    return (
        <Card className="flex flex-col justify-between min-w-0 overflow-hidden">
            <div className="text-xs uppercase tracking-wide text-gray-500 text-center">
                {name}
            </div>
            <div className="text-base font-semibold text-center my-2 break-words">
                {formatStatisticsUnit(statistics.unit, Number(statistics.value), mainCurrency ?? "")}
            </div>
            {yearValues.length > 1 && (
                <StatisticsSparkline
                    values={yearValues}
                    unit={statistics.unit} />
            )}
        </Card>
    )
}

function StatisticsSparkline({ values, unit }: ChartProps) {
    return (
        <ResponsiveContainer
            width="100%"
            height={48}>
            <BarChart data={values}>
                <Tooltip
                    content={<CustomTooltip unit={unit} />}
                    cursor={{ fill: "rgba(0, 0, 0, 0.05)" }} />
                <Bar
                    dataKey="value"
                    fill="#1d4ed8"
                    radius={[3, 3, 0, 0]} />
            </BarChart>
        </ResponsiveContainer>
    )
}

function StandingStatisticsPieChart({ values, unit }: ChartProps) {
    return (
        <ResponsiveContainer
            width="100%"
            height={220}>
            <PieChart>
                <Pie
                    data={values}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={2}>
                    {values.map((_, index) => (
                        <Cell
                            key={index}
                            fill={getPieColor(index, values.length)} />
                    ))}
                </Pie>
                <Tooltip content={<CustomTooltip unit={unit} />} />
            </PieChart>
        </ResponsiveContainer>
    )
}

function CustomTooltip({ active, payload, unit }: TooltipProps) {
    const { configuration } = useConfiguration()
    const { formatStatisticsUnit } = useFormatters()

    const first = payload?.[0]
    return active && first && (
        <div className="bg-white/90 bg-white border shadow px-3 py-2 rounded">
            <div className="font-semibold">
                {first.payload.name}
            </div>
            <div>
                {formatStatisticsUnit(unit, first.payload.value, configuration?.expensify?.mainCurrency)}
            </div>
        </div>
    )
}
