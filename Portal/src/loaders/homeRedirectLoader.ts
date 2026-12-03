import { redirect } from "react-router"

import type { AuthenticatedSession } from "../types/AuthenticatedSession.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { hasRole } from "../utils/roleUtils.ts"

// TODO: Find a better rule for redirect to the admin page.
// TODO: Path prefixes are duplicated in navigationUtils.ts - find a common place for them.
export function loader({ context }: { context: { authSession?: AuthenticatedSession | null } }): Response {
    const roles = context.authSession?.roles ?? []
    return redirect(hasRole(roles, UserRole.ConfigurationEdit) ? "/admin" : "/feed")
}
