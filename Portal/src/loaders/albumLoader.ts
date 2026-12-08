import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { devicesQuery } from "../queries/devicesQuery.ts"
import { placeAlbumPhotosQuery } from "../queries/placeAlbumPhotosQuery.ts"
import { placeQuery } from "../queries/placeQuery.ts"
import { DeviceType, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity, loadOptional } from "../utils/loaderUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
    params: {
        placeId: string
        albumId: string
    }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const place = placeQuery(params.placeId)
    const photos = placeAlbumPhotosQuery(params.placeId, params.albumId)
    const agentDevices = devicesQuery({ type: DeviceType.Agent })

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [placeResult, photosResult, agentDevicesResult] = await Promise.all([
            hasRole(roles, UserRole.PlaceRead) ? loadEntity(() => place.queryFn()) : undefined,
            hasRole(roles, UserRole.PlaceAlbumRead) ? loadEntity(() => photos.queryFn()) : undefined,
            hasRole(roles, UserRole.DeviceRead) ? loadOptional(() => agentDevices.queryFn()) : undefined,
        ])

        return {
            queries: {
                [getQueryDataKey(place.queryKey)]: placeResult ?? null,
                [getQueryDataKey(photos.queryKey)]: photosResult ?? null,
                [getQueryDataKey(agentDevices.queryKey)]: agentDevicesResult ?? null
            }
        }
    })
}
