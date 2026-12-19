import { Outlet } from "react-router"

import TabMenu from "../components/TabMenu.tsx"
import { usePlansMenuTabs } from "../hooks/usePlansMenuTabs.ts"

export default function PlansLayout() {
    const tabs = usePlansMenuTabs()

    return (
        <>
            <TabMenu tabs={tabs} />
            <Outlet />
        </>
    )
}
