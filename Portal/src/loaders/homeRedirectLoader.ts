import { redirect } from "react-router"

import { UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
}

// TODO: Find a better rule for redirect to the admin page.
// TODO: Path prefixes are duplicated in navigationUtils.ts - find a common place for them.
export function loader({ context }: LoaderProps): Response {
    const roles = context.authSession?.roles ?? []
    return redirect(hasRole(roles, UserRole.ConfigurationEdit) ? "/admin" : "/feed")
}
