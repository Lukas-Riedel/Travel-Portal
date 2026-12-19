import type { AdminMenuTabName } from "./AdminMenuTabName.ts"

export interface AdminNavigationTarget {
    adminTab: AdminMenuTabName
    key?: string
}
