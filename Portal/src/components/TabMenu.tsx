import { useLocation } from "react-router"

import type { TabMenuTab } from "../types/TabMenuTab.ts"
import { getPath } from "../utils/navigationUtils.ts"
import AppLink from "./AppLink.tsx"

interface TabMenuProps {
    tabs: TabMenuTab[]
    selectedTab?: string
    onTabSelected?: (tab: string) => void
    className?: string
}

export default function TabMenu({ tabs, selectedTab, onTabSelected, className }: TabMenuProps) {
    const location = useLocation()
    const activeTabs = tabs.filter(tab => tab.enabled !== false)

    if (activeTabs.length <= 1) {
        return null
    }

    return (
        <nav className={`flex flex-wrap border-b border-gray-200 ${className ?? ""}`}>
            {activeTabs.map(({ name, label, icon: Icon, to, allowedPrefixes, onClick }, index) => {
                const targetPath = to ? getPath(to) : undefined
                const isActive = allowedPrefixes?.some(prefix => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`))
                    ?? (targetPath ? location.pathname === targetPath : (selectedTab !== undefined && name !== undefined && selectedTab === name))

                const itemClassName = `flex-1 relative flex justify-center whitespace-nowrap mt-2 py-4 px-6 font-medium transition-colors duration-200 ${
                    isActive
                        ? "text-blue-700 after:absolute after:left-0 after:bottom-0 after:h-0.5 after:w-full after:bg-blue-700"
                        : "text-gray-700 hover:text-blue-700 hover:after:absolute hover:after:left-0 hover:after:bottom-0 hover:after:h-0.5 hover:after:w-full hover:after:bg-blue-600"
                }`

                return to ? (
                    <AppLink
                        key={name ?? label ?? index}
                        to={to}
                        onClick={onClick}
                        title={label}
                        className={itemClassName}>
                        <Icon size={19} />
                    </AppLink>
                ) : (
                    <button
                        key={name ?? label ?? index}
                        title={label}
                        onClick={() => {
                            if (onClick) {
                                onClick()
                            }
                            if (name && onTabSelected) {
                                onTabSelected(name)
                            }
                        }}
                        className={`${itemClassName} cursor-pointer`}>
                        <Icon size={19} />
                    </button>
                )
            })}
        </nav>
    )
}