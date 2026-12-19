import { Outlet } from "react-router"

import TabMenu from "../components/TabMenu.tsx"
import { useStatisticsMenuTabs } from "../hooks/useStatisticsMenuTabs.ts"

export default function StatisticsLayout() {
    const tabs = useStatisticsMenuTabs()

    return (
        <>
            <TabMenu tabs={tabs} />
            <Outlet />
        </>
    )
}
