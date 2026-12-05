import { getConfiguration, withAccessToken } from "../lib/serverRequestContext.server.ts"
import { devicesQuery } from "../queries/devicesQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { tripQuery } from "../queries/tripQuery.ts"
import { DeviceType, PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getRecentPlacesLimit } from "../utils/navigationUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"
import { isCurrentTrip, isFutureTrip } from "../utils/tripUtils.ts"

interface LoaderProps {
    context: LoaderContext
    request: Request
}

export async function loader({ context, request }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const limit = getRecentPlacesLimit(new URL(request.url).searchParams)
    const recentPlaces = regularPlacesQuery({
        include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Excerpt],
        maxEnd: getCurrentOrMaximumAllowedTimestamp(),
        sort: PlaceSortingStrategy.ValueOldestWithTrip,
        limit
    })
    const mapPlaces = regularPlacesQuery({
        maxEnd: hasRole(roles, UserRole.PortalFutureRead) ? Number.MAX_SAFE_INTEGER : getCurrentOrMaximumAllowedTimestamp(),
        sort: PlaceSortingStrategy.ValueScore
    })
    const regularTrips = regularTripsQuery()
    const bridgeXDevices = devicesQuery({ type: DeviceType.Bridgex })
    const agentDevices = devicesQuery({ type: DeviceType.Agent })

    const configuration = await getConfiguration(context)

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [recentPlacesResult, mapPlacesResult, tripsResult, bridgeXDevicesResult, agentDevicesResult] = await Promise.all([
            hasRole(roles, UserRole.PlaceRead) ? recentPlaces.queryFn() : undefined,
            hasRole(roles, UserRole.PlaceRead) ? mapPlaces.queryFn() : undefined,
            hasRole(roles, UserRole.TripRead) ? regularTrips.queryFn() : undefined,
            hasRole(roles, UserRole.DeviceRead) ? bridgeXDevices.queryFn() : undefined,
            hasRole(roles, UserRole.DeviceRead) ? agentDevices.queryFn() : undefined
        ])

        const upcomingOrCurrentTripId = tripsResult?.find(trip => isCurrentTrip(trip, configuration?.homeLocation?.timezone) || isFutureTrip(trip))?.id
        const upcomingOrCurrentTrip = tripQuery(upcomingOrCurrentTripId)
        const tripPlaces = regularPlacesQuery({ tripId: upcomingOrCurrentTripId, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes] })

        const [tripResult, tripPlacesResult] = await Promise.all([
            upcomingOrCurrentTripId && hasRole(roles, UserRole.TripRead) ? upcomingOrCurrentTrip.queryFn() : undefined,
            upcomingOrCurrentTripId && hasRole(roles, UserRole.PlaceRead) ? tripPlaces.queryFn() : undefined
        ])

        return {
            queries: {
                ...(recentPlacesResult !== undefined && { [getQueryDataKey(recentPlaces.queryKey)]: recentPlacesResult }),
                ...(mapPlacesResult !== undefined && { [getQueryDataKey(mapPlaces.queryKey)]: mapPlacesResult }),
                ...(tripsResult !== undefined && { [getQueryDataKey(regularTrips.queryKey)]: tripsResult }),
                ...(bridgeXDevicesResult !== undefined && { [getQueryDataKey(bridgeXDevices.queryKey)]: bridgeXDevicesResult }),
                ...(agentDevicesResult !== undefined && { [getQueryDataKey(agentDevices.queryKey)]: agentDevicesResult }),
                ...(tripResult !== undefined && { [getQueryDataKey(upcomingOrCurrentTrip.queryKey)]: tripResult }),
                ...(tripPlacesResult !== undefined && { [getQueryDataKey(tripPlaces.queryKey)]: tripPlacesResult })
            }
        }
    })
}
