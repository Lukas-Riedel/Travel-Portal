import type { LucideIcon } from "lucide-react"

import type { Navigable } from "./Navigable.ts"

export interface TabMenuTab {
    name?: string
    label: string
    icon: LucideIcon
    to?: Navigable
    enabled?: boolean
    allowedPrefixes?: string[]
    onClick?: () => void
}