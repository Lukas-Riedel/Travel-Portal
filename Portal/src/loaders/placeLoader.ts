import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { devicesQuery } from "../queries/devicesQuery.ts"
import { labelsQuery } from "../queries/labelsQuery.ts"
import { placeQuery } from "../queries/placeQuery.ts"
import { DeviceType, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity, loadOptional } from "../utils/loaderUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

const NEARBY_PLACES_COUNT = 3

interface LoaderProps {
    context: LoaderContext
    params: {
        placeId: string
    }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const place = placeQuery(params.placeId, NEARBY_PLACES_COUNT)
    const agentDevices = devicesQuery({ type: DeviceType.Agent })
    const labels = labelsQuery()

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [placeResult, agentDevicesResult, labelsResult] = await Promise.all([
            hasRole(roles, UserRole.PlaceRead) ? loadEntity(() => place.queryFn()) : undefined,
            hasRole(roles, UserRole.DeviceRead) ? loadOptional(() => agentDevices.queryFn()) : undefined,
            hasRole(roles, UserRole.LabelRead) ? loadOptional(() => labels.queryFn()) : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(place.queryKey)]: placeResult ?? null,
                [getQueryDataKey(agentDevices.queryKey)]: agentDevicesResult ?? null,
                [getQueryDataKey(labels.queryKey)]: labelsResult ?? null
            }
        }
    })
}
