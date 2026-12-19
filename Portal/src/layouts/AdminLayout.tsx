import { Outlet } from "react-router"

import TabMenu from "../components/TabMenu.tsx"
import { useAdminMenuTabs } from "../hooks/useAdminMenuTabs.ts"

export default function AdminLayout() {
    const tabs = useAdminMenuTabs()

    return (
        <>
            <TabMenu tabs={tabs} />
            <Outlet />
        </>
    )
}
