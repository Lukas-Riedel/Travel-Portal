import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { devicesQuery } from "../queries/devicesQuery.ts"
import { labelQuery } from "../queries/labelQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { DeviceType, PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity, loadOptional } from "../utils/loaderUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"

interface LoaderProps {
    context: LoaderContext
    params: {
        labelId: string
    }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const label = labelQuery(params.labelId)
    const places = regularPlacesQuery({ labelId: params.labelId, maxEnd: hasRole(roles, UserRole.PortalFutureRead) ? Number.MAX_SAFE_INTEGER : getCurrentOrMaximumAllowedTimestamp(), include: [PlaceIncludedEntity.Categories], sort: PlaceSortingStrategy.ValueScore })
    const agentDevices = devicesQuery({ type: DeviceType.Agent })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [labelResult, placesResult, agentDevicesResult] = await Promise.all([
            hasRole(roles, UserRole.LabelRead) ? loadEntity(() => label.queryFn()) : undefined,
            hasRole(roles, UserRole.PlaceRead) ? loadOptional(() => places.queryFn()) : undefined,
            hasRole(roles, UserRole.DeviceRead) ? loadOptional(() => agentDevices.queryFn()) : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(label.queryKey)]: labelResult ?? null,
                [getQueryDataKey(places.queryKey)]: placesResult ?? null,
                [getQueryDataKey(agentDevices.queryKey)]: agentDevicesResult ?? null
            }
        }
    })
}
