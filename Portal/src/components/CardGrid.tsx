import { ArrowLeft, ArrowRight } from "lucide-react"
import { Children, useCallback, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { cn } from "../utils/formattingUtils.ts"
import LoadingCard from "./LoadingCard.tsx"

interface CardGridProps {
    children?: React.ReactNode
    rowSize: number
    columnSize?: number
    limit?: number
    className?: string
}

export default function CardGrid({ children, rowSize, columnSize, limit, className = "my-6" }: CardGridProps) {
    const { t } = useTranslation()
    // TODO: Rewrite to CSS.
    const getRealRowSize = useCallback((width: number) => {
        if (width < 640) {
            return Math.min(1, rowSize)
        }
        if (width < 768) {
            return Math.min(2, rowSize)
        }
        if (width < 1024) {
            return Math.min(3, rowSize)
        }
        return rowSize
    }, [rowSize])

    const [gridTemplateColumns, setGridTemplateColumns] = useState(rowSize)
    const gridRef = useRef<HTMLDivElement | null>(null)
    const [currentPage, setCurrentPage] = useState(1)
    const [expanded, setExpanded] = useState(false)

    useEffect(() => {
        const gridElement = gridRef.current
        if (!gridElement) {
            return
        }

        const updateGridColumns = () => setGridTemplateColumns(getRealRowSize(gridElement.getBoundingClientRect().width))
        const resizeObserver = new ResizeObserver(updateGridColumns)

        resizeObserver.observe(gridElement)
        updateGridColumns()

        return () => resizeObserver.disconnect()
    }, [getRealRowSize])

    const childrenArray = Children.toArray(children)
    const totalPages = columnSize ? Math.ceil(childrenArray.length / (rowSize * columnSize)) : 1
    const hiddenCount = limit !== undefined && !columnSize && !expanded ? Math.max(0, childrenArray.length - limit) : 0

    useEffect(() => {
        setCurrentPage(1)
    }, [childrenArray.length, rowSize, columnSize])

    return (
        <>
            <div
                ref={gridRef}
                className={cn("grid gap-4 text-sm w-full", className)}
                style={{ gridTemplateColumns: `repeat(${gridTemplateColumns}, minmax(0, 1fr))` }}>
                {(columnSize && childrenArray.length > 0 ? childrenArray.slice((currentPage - 1) * rowSize * columnSize, currentPage * rowSize * columnSize) : hiddenCount > 0 ? childrenArray.slice(0, limit) : children) || Array.from({ length: gridTemplateColumns }, (_, index) => (
                    <LoadingCard key={index} />
                ))}
            </div>
            {hiddenCount > 0 && (
                <button
                    onClick={() => setExpanded(true)}
                    className="w-full py-1.5 rounded text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
                    {t("general.label.showMore", { count: hiddenCount })}
                </button>
            )}
            {columnSize && totalPages > 1 && (
                <div className="flex justify-center items-stretch gap-1 mt-4 flex-wrap">
                    <button
                        onClick={() => setCurrentPage(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="flex items-center px-3 rounded text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                        <ArrowLeft size={12} />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                        <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={cn(
                                "px-3 py-1.5 rounded text-sm font-medium transition-colors",
                                page === currentPage ? "bg-blue-700 text-white" : "text-gray-700 hover:bg-gray-100")}>
                            {page}
                        </button>
                    ))}
                    <button
                        onClick={() => setCurrentPage(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="flex items-center px-3 rounded text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                        <ArrowRight size={12} />
                    </button>
                </div>
            )}
        </>
    )
}
