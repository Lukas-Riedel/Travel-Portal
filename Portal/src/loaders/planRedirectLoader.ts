import { redirect } from "react-router"

import { PlansMenuTabName } from "../types/PlansMenuTabName.ts"
import { getPath, getPlansNavigationTarget } from "../utils/navigationUtils.ts"

interface LoaderProps {
    request: Request
}

export function loader({ request }: LoaderProps): Response {
    const url = new URL(request.url)
    const tab = (url.searchParams.get("tab") as PlansMenuTabName | null) ?? PlansMenuTabName.ConsideredPlaces

    return redirect(getPath(getPlansNavigationTarget(tab)))
}
