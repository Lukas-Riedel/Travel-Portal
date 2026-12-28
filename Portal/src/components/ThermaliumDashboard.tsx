import { Mars, Venus } from "lucide-react"
import { useMemo } from "react"
import { TailSpin } from "react-loader-spinner"
import {
    CartesianGrid,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts"

import { useTimezone } from "../contexts/TimezoneContext.tsx"
import type { ThermaliumRecord } from "../types/ThermaliumRecord.ts"
import { formatTimestamp } from "../utils/timeUtils.ts"

interface ThermaliumDashboardProps {
    records: ThermaliumRecord[] | null
}

export default function ThermaliumDashboard({ records }: ThermaliumDashboardProps) {
    const deviceTimezone = useTimezone()

    const chartData = useMemo(() => {
        if (!records) {
            return []
        }
        return [...records]
            .sort((a, b) => a.timestamp - b.timestamp)
            .map(record => {
                const womenNet = record.freeWomen > 0 ? record.freeWomen : -record.waitingWomen
                const menNet = record.freeMen > 0 ? record.freeMen : -record.waitingMen

                return {
                    timestamp: record.timestamp,
                    womenNet,
                    menNet,
                    freeWomen: record.freeWomen,
                    waitingWomen: record.waitingWomen,
                    freeMen: record.freeMen,
                    waitingMen: record.waitingMen,
                }
            })
    }, [records])

    const womenDomain: [number, number] = useMemo(() => {
        if (!chartData.length) {
            return [-5, 10]
        }
        const values = chartData.map(d => d.womenNet)
        const min = Math.min(0, Math.min(...values))
        const max = Math.max(0, Math.max(...values))
        const padMin = min < 0 ? Math.ceil(Math.abs(min) * 0.2) + 1 : 2
        const padMax = max > 0 ? Math.ceil(max * 0.2) + 1 : 2
        return [min - padMin, max + padMax]
    }, [chartData])

    const menDomain: [number, number] = useMemo(() => {
        if (!chartData.length) {
            return [-5, 10]
        }
        const values = chartData.map(d => d.menNet)
        const min = Math.min(0, Math.min(...values))
        const max = Math.max(0, Math.max(...values))
        const padMin = min < 0 ? Math.ceil(Math.abs(min) * 0.2) + 1 : 2
        const padMax = max > 0 ? Math.ceil(max * 0.2) + 1 : 2
        return [min - padMin, max + padMax]
    }, [chartData])

    if (!records) {
        return (
            <div className="flex justify-center items-center rounded-xl shadow-md min-h-[400px]">
                <TailSpin
                    color="black"
                    height={80}
                    width={80} />
            </div>
        )
    }

    const formatTick = (value: number) => {
        if (value > 0) {
            return `+${value}`
        }
        if (value < 0) {
            return `${value}`
        }
        return "0"
    }

    return (
        <div className="space-y-4 md:space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                <div className="bg-white rounded-xl shadow-md p-5">
                    <div className="flex items-center gap-2 mb-1">
                        <Venus size={18} className="text-pink-500 shrink-0" />
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                            Dámská šatna — Volná místa / Čekající na vstup
                        </div>
                    </div>
                    {chartData.length > 0 ? (
                        <div className="w-full mt-4">
                            <ResponsiveContainer width="100%" height={260}>
                                <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                    <XAxis
                                        dataKey="timestamp"
                                        type="number"
                                        domain={["dataMin", "dataMax"]}
                                        tickFormatter={(value: number) => formatTimestamp(value, "HH:mm", deviceTimezone)}
                                        tick={{ fontSize: 10 }} />
                                    <YAxis
                                        tick={{ fontSize: 10 }}
                                        width={40}
                                        domain={womenDomain}
                                        tickFormatter={formatTick} />
                                    <ReferenceLine y={0} stroke="#9ca3af" strokeDasharray="3 3" />
                                    <Tooltip
                                        content={({ active, payload, label }) => {
                                            if (!active || !payload?.length) {
                                                return null
                                            }

                                            const data = payload[0]?.payload as (typeof chartData)[number] | undefined
                                            if (!data) {
                                                return null
                                            }

                                            const isFree = data.freeWomen > 0
                                            const isWaiting = data.waitingWomen > 0

                                            return (
                                                <div className="bg-white border border-gray-200 rounded-lg shadow p-2.5 text-xs space-y-1">
                                                    <div className="font-semibold text-gray-700 border-b border-gray-100 pb-1">
                                                        {formatTimestamp(Number(label), "d.M.yyyy HH:mm", deviceTimezone)}
                                                    </div>
                                                    {isFree && (
                                                        <div className="text-pink-600 font-semibold">
                                                            Volná místa: {data.freeWomen}
                                                        </div>
                                                    )}
                                                    {isWaiting && (
                                                        <div className="text-red-500 font-semibold">
                                                            Čeká na vstup: {data.waitingWomen} dam
                                                        </div>
                                                    )}
                                                    {!isFree && !isWaiting && (
                                                        <div className="text-gray-600 font-medium">
                                                            Kapacita naplněna (0 volných míst)
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        }} />
                                    <Line
                                        type="monotone"
                                        dataKey="womenNet"
                                        name="Dámy"
                                        stroke="#ec4899"
                                        strokeWidth={2.5}
                                        dot={{ r: 2.5, strokeWidth: 1 }}
                                        connectNulls={false} />
                                </LineChart>
                            </ResponsiveContainer>
                            <div className="flex flex-wrap gap-4 text-xs text-gray-500 mt-2">
                                <span className="flex items-center gap-1.5">
                                    <span className="inline-block w-4 h-0.5 bg-pink-500" />
                                    Kapacita dámské šatny (+ volná místa / − čekající)
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div className="py-12 text-center text-sm text-gray-400">
                            Zatím nejsou k dispozici žádná data pro graf
                        </div>
                    )}
                </div>

                <div className="bg-white rounded-xl shadow-md p-5">
                    <div className="flex items-center gap-2 mb-1">
                        <Mars size={18} className="text-blue-500 shrink-0" />
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                            Pánská šatna — Volná místa / Čekající na vstup
                        </div>
                    </div>
                    {chartData.length > 0 ? (
                        <div className="w-full mt-4">
                            <ResponsiveContainer width="100%" height={260}>
                                <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                    <XAxis
                                        dataKey="timestamp"
                                        type="number"
                                        domain={["dataMin", "dataMax"]}
                                        tickFormatter={(value: number) => formatTimestamp(value, "HH:mm", deviceTimezone)}
                                        tick={{ fontSize: 10 }} />
                                    <YAxis
                                        tick={{ fontSize: 10 }}
                                        width={40}
                                        domain={menDomain}
                                        tickFormatter={formatTick} />
                                    <ReferenceLine y={0} stroke="#9ca3af" strokeDasharray="3 3" />
                                    <Tooltip
                                        content={({ active, payload, label }) => {
                                            if (!active || !payload?.length) {
                                                return null
                                            }

                                            const data = payload[0]?.payload as (typeof chartData)[number] | undefined
                                            if (!data) {
                                                return null
                                            }

                                            const isFree = data.freeMen > 0
                                            const isWaiting = data.waitingMen > 0

                                            return (
                                                <div className="bg-white border border-gray-200 rounded-lg shadow p-2.5 text-xs space-y-1">
                                                    <div className="font-semibold text-gray-700 border-b border-gray-100 pb-1">
                                                        {formatTimestamp(Number(label), "d.M.yyyy HH:mm", deviceTimezone)}
                                                    </div>
                                                    {isFree && (
                                                        <div className="text-blue-600 font-semibold">
                                                            Volná místa: {data.freeMen}
                                                        </div>
                                                    )}
                                                    {isWaiting && (
                                                        <div className="text-red-500 font-semibold">
                                                            Čeká na vstup: {data.waitingMen} pánů
                                                        </div>
                                                    )}
                                                    {!isFree && !isWaiting && (
                                                        <div className="text-gray-600 font-medium">
                                                            Kapacita naplněna (0 volných míst)
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        }} />
                                    <Line
                                        type="monotone"
                                        dataKey="menNet"
                                        name="Páni"
                                        stroke="#3b82f6"
                                        strokeWidth={2.5}
                                        dot={{ r: 2.5, strokeWidth: 1 }}
                                        connectNulls={false} />
                                </LineChart>
                            </ResponsiveContainer>
                            <div className="flex flex-wrap gap-4 text-xs text-gray-500 mt-2">
                                <span className="flex items-center gap-1.5">
                                    <span className="inline-block w-4 h-0.5 bg-blue-500" />
                                    Kapacita pánské šatny (+ volná místa / − čekající)
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div className="py-12 text-center text-sm text-gray-400">
                            Zatím nejsou k dispozici žádná data pro graf
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
