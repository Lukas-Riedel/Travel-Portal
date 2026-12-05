import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { candidatePlacesQuery } from "../queries/candidatePlacesQuery.ts"
import { candidateTripsQuery } from "../queries/candidateTripsQuery.ts"
import { devicesQuery } from "../queries/devicesQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { subscriptionsQuery } from "../queries/subscriptionsQuery.ts"
import { tripQuery } from "../queries/tripQuery.ts"
import { vouchersQuery } from "../queries/vouchersQuery.ts"
import { DeviceType, PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"

interface LoaderProps {
    context: LoaderContext
    params: {
        tripId: string
    }
}

export async function loader({ context, params }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const trip = tripQuery(params.tripId)
    const regularPlaces = regularPlacesQuery({
        tripId: params.tripId,
        include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes],
        sort: PlaceSortingStrategy.ValueScore
    })
    const candidatePlaces = candidatePlacesQuery({
        tripId: params.tripId,
        include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes],
        sort: PlaceSortingStrategy.ValueScore
    })
    const candidateTrips = candidateTripsQuery()
    const regularTrips = regularTripsQuery()
    const agentDevices = devicesQuery({ type: DeviceType.Agent })
    const subscriptions = subscriptionsQuery()
    const vouchers = vouchersQuery()

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [tripResult, regularPlacesResult, candidatePlacesResult, candidateTripsResult, regularTripsResult, agentDevicesResult, subscriptionsResult, vouchersResult] = await Promise.all([
            hasRole(roles, UserRole.TripRead) ? trip.queryFn() : undefined,
            hasRole(roles, UserRole.PlaceRead) ? regularPlaces.queryFn() : undefined,
            hasRole(roles, UserRole.PlaceRead) ? candidatePlaces.queryFn() : undefined,
            hasRole(roles, UserRole.TripRead) ? candidateTrips.queryFn() : undefined,
            hasRole(roles, UserRole.TripRead) ? regularTrips.queryFn() : undefined,
            hasRole(roles, UserRole.DeviceRead) ? agentDevices.queryFn() : undefined,
            hasRole(roles, UserRole.SubscriptionRead) ? subscriptions.queryFn() : undefined,
            hasRole(roles, UserRole.VoucherRead) ? vouchers.queryFn() : undefined
        ])

        return {
            queries: {
                ...(tripResult !== undefined && { [getQueryDataKey(trip.queryKey)]: tripResult }),
                ...(regularPlacesResult !== undefined && { [getQueryDataKey(regularPlaces.queryKey)]: regularPlacesResult }),
                ...(candidatePlacesResult !== undefined && { [getQueryDataKey(candidatePlaces.queryKey)]: candidatePlacesResult }),
                ...(candidateTripsResult !== undefined && { [getQueryDataKey(candidateTrips.queryKey)]: candidateTripsResult }),
                ...(regularTripsResult !== undefined && { [getQueryDataKey(regularTrips.queryKey)]: regularTripsResult }),
                ...(agentDevicesResult !== undefined && { [getQueryDataKey(agentDevices.queryKey)]: agentDevicesResult }),
                ...(subscriptionsResult !== undefined && { [getQueryDataKey(subscriptions.queryKey)]: subscriptionsResult }),
                ...(vouchersResult !== undefined && { [getQueryDataKey(vouchers.queryKey)]: vouchersResult })
            }
        }
    })
}
