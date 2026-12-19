import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { devicesQuery } from "../queries/devicesQuery.ts"
import { DeviceType, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const agentDevices = devicesQuery({ type: DeviceType.Agent })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const agentDevicesResult = hasRole(roles, UserRole.DeviceRead) ? await agentDevices.queryFn() : undefined

        return {
            queries: {
                [getQueryDataKey(agentDevices.queryKey)]: agentDevicesResult ?? null
            }
        }
    })
}
