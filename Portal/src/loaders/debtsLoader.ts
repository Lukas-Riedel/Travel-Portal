import { redirect } from "react-router"

import { AdminMenuTabName } from "../types/AdminMenuTabName.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getAdminNavigationTarget, getPath } from "../utils/navigationUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"
import { loader as adminDebtsLoader } from "./adminDebtsLoader.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult | Response> {
    if (hasRole(context.authSession?.roles ?? [], UserRole.TripExpenseDebtEdit)) {
        return redirect(getPath(getAdminNavigationTarget(AdminMenuTabName.Debts)))
    }

    return adminDebtsLoader({ context })
}
