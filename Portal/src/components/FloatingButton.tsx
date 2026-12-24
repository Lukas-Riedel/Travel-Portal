import type { LucideIcon } from "lucide-react"

import { cn } from "../utils/formattingUtils.ts"

interface FloatingButtonProps {
    icon: LucideIcon
    onClick: () => void
    index?: number
    active?: boolean
}

export default function FloatingButton({ icon: Icon, onClick, index, active }: FloatingButtonProps) {
    return (
        <button
            onClick={onClick}
            style={{ bottom: `calc(2rem + ${index ?? 0} * 4rem)` }}
            className="fixed right-8 bg-white hover:bg-gray-100 text-black p-3 rounded-full shadow-md transition-colors duration-200">
            <Icon className={cn("w-6 h-6", active && "text-blue-500 fill-blue-500")} />
        </button>
    )
}
