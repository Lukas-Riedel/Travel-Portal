import { redirect } from "react-router"

import { AdminMenuTabName } from "../types/AdminMenuTabName.ts"
import { getAdminNavigationTarget, getPath } from "../utils/navigationUtils.ts"

interface LoaderProps {
    request: Request
}

export function loader({ request }: LoaderProps): Response {
    const url = new URL(request.url)
    const tab = (url.searchParams.get("tab") as AdminMenuTabName | null) ?? AdminMenuTabName.Trip
    const key = url.searchParams.get("key") ?? undefined

    return redirect(getPath(getAdminNavigationTarget(tab, key)))
}
