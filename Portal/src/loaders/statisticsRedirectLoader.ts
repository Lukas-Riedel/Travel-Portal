import { redirect } from "react-router"

import { StatisticsMenuTabName } from "../types/StatisticsMenuTabName.ts"
import { getPath, getStatisticsNavigationTarget } from "../utils/navigationUtils.ts"

interface LoaderProps {
    request: Request
}

export function loader({ request }: LoaderProps): Response {
    const url = new URL(request.url)
    const tab = (url.searchParams.get("tab") as StatisticsMenuTabName | null) ?? StatisticsMenuTabName.Places

    return redirect(getPath(getStatisticsNavigationTarget(tab)))
}
