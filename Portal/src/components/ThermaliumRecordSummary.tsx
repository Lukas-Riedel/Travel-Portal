import { Activity, ArrowLeft, ArrowRight, Mars, Venus } from "lucide-react"
import { useMemo, useState } from "react"
import { TailSpin } from "react-loader-spinner"

import { useTimezone } from "../contexts/TimezoneContext.tsx"
import type { ThermaliumRecord } from "../types/ThermaliumRecord.ts"
import { formatTimestamp } from "../utils/timeUtils.ts"

const PAGE_SIZE = 20

interface ThermaliumRecordSummaryProps {
    records: ThermaliumRecord[] | null
}

export default function ThermaliumRecordSummary({ records }: ThermaliumRecordSummaryProps) {
    const deviceTimezone = useTimezone()
    const [currentPage, setCurrentPage] = useState(1)

    const sortedRecords = useMemo(() => {
        if (!records) {
            return []
        }
        return [...records].sort((a, b) => b.timestamp - a.timestamp)
    }, [records])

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

    const totalPages = Math.max(1, Math.ceil(sortedRecords.length / PAGE_SIZE))
    const safeCurrentPage = Math.min(currentPage, totalPages)
    const startIndex = (safeCurrentPage - 1) * PAGE_SIZE
    const pageRecords = sortedRecords.slice(startIndex, startIndex + PAGE_SIZE)

    const renderPageNumbers = () => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1)
        }

        const pages = new Set<number>([1, totalPages, safeCurrentPage])
        if (safeCurrentPage > 1) {
            pages.add(safeCurrentPage - 1)
        }
        if (safeCurrentPage < totalPages) {
            pages.add(safeCurrentPage + 1)
        }

        return Array.from(pages).sort((a, b) => a - b)
    }

    return (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                <div>
                    <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                        Dnešní záznamy
                    </div>
                    <div className="text-sm font-medium text-gray-700 mt-0.5">
                        Přehled stavu od půlnoci ({sortedRecords.length} záznamů)
                    </div>
                </div>
                <div className="text-gray-400">
                    <Activity size={18} />
                </div>
            </div>

            {pageRecords.length > 0 ? (
                <>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm table-fixed">
                            <colgroup>
                                <col className="w-1/4 min-w-[140px]" />
                                <col className="w-[37.5%]" />
                                <col className="w-[37.5%]" />
                            </colgroup>
                            <thead className="bg-gray-50 text-xs text-gray-500 uppercase font-semibold">
                                <tr>
                                    <th className="p-4">Čas</th>
                                    <th className="p-4">
                                        <div className="flex items-center gap-1.5">
                                            <Venus size={15} className="text-pink-500" />
                                            <span>Dámská šatna</span>
                                        </div>
                                    </th>
                                    <th className="p-4">
                                        <div className="flex items-center gap-1.5">
                                            <Mars size={15} className="text-blue-500" />
                                            <span>Pánská šatna</span>
                                        </div>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 text-gray-700">
                                {pageRecords.map(record => {
                                    const womenIsFree = record.freeWomen > 0
                                    const womenIsWaiting = record.waitingWomen > 0
                                    const menIsFree = record.freeMen > 0
                                    const menIsWaiting = record.waitingMen > 0

                                    return (
                                        <tr
                                            key={record.timestamp}
                                            className="hover:bg-gray-50 transition-colors">
                                            <td className="p-4 font-medium text-gray-900 whitespace-nowrap">
                                                {formatTimestamp(record.timestamp, "d.M.yyyy HH:mm", deviceTimezone)}
                                            </td>
                                            <td className="p-4 whitespace-nowrap">
                                                {womenIsFree ? (
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                                                        Volná místa: {record.freeWomen}
                                                    </span>
                                                ) : womenIsWaiting ? (
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium bg-red-100 text-red-800">
                                                        Čeká: {record.waitingWomen} dam
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium bg-gray-100 text-gray-600">
                                                        Obsazeno (0 volných / 0 čeká)
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-4 whitespace-nowrap">
                                                {menIsFree ? (
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                                                        Volná místa: {record.freeMen}
                                                    </span>
                                                ) : menIsWaiting ? (
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium bg-red-100 text-red-800">
                                                        Čeká: {record.waitingMen} pánů
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium bg-gray-100 text-gray-600">
                                                        Obsazeno (0 volných / 0 čeká)
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className="p-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
                            <div>
                                Zobrazeno {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, sortedRecords.length)} z {sortedRecords.length} záznamů
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={safeCurrentPage === 1}
                                    className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                                    <ArrowLeft size={14} />
                                </button>
                                {renderPageNumbers().map((pageNumber, idx, arr) => (
                                    <span key={pageNumber} className="flex items-center">
                                        {idx > 0 && pageNumber - (arr[idx - 1] ?? 0) > 1 && (
                                            <span className="px-1 text-gray-400">…</span>
                                        )}
                                        <button
                                            onClick={() => setCurrentPage(pageNumber)}
                                            className={`px-2.5 py-1 rounded font-medium transition-colors ${
                                                pageNumber === safeCurrentPage
                                                    ? "bg-blue-700 text-white"
                                                    : "text-gray-700 hover:bg-gray-100"
                                            }`}>
                                            {pageNumber}
                                        </button>
                                    </span>
                                ))}
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={safeCurrentPage === totalPages}
                                    className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            ) : (
                <div className="py-12 text-center text-sm text-gray-400">
                    Zatím nejsou k dispozici žádné dnešní záznamy. Data se automaticky ukládají každých 15 minut.
                </div>
            )}
        </div>
    )
}
