import { getConfiguration, withAccessToken } from "../lib/serverRequestContext.server.ts"
import { listUsersWithRole } from "../lib/users.server.ts"
import { debtorCandidatesQuery } from "../queries/debtorCandidatesQuery.ts"
import { devicesQuery } from "../queries/devicesQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { subscriptionsQuery } from "../queries/subscriptionsQuery.ts"
import { targetLocationQuery } from "../queries/targetLocationQuery.ts"
import { tripQuery } from "../queries/tripQuery.ts"
import { vouchersQuery } from "../queries/vouchersQuery.ts"
import { DeviceType, PlaceIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getLastSeenBridgeXDevice } from "../utils/deviceUtils.ts"
import { loadOptional } from "../utils/loaderUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"
import { getTripTargetAddress, isUpcomingOrCurrentTrip } from "../utils/tripUtils.ts"

interface LoaderProps {
    context: LoaderContext
}

export async function loader({ context }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const agentDevices = devicesQuery({ type: DeviceType.Agent })
    const bridgeXDevices = devicesQuery({ type: DeviceType.Bridgex })
    const upcomingOrCurrentTripCandidates = regularTripsQuery()
    const subscriptions = subscriptionsQuery()
    const vouchers = vouchersQuery()
    const debtorCandidates = debtorCandidatesQuery()

    const configuration = await getConfiguration(context)

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [agentDevicesResult, bridgeXDevicesResult, upcomingOrCurrentTripCandidatesResult, subscriptionsResult, vouchersResult, debtorCandidatesResult] = await Promise.all([
            hasRole(roles, UserRole.DeviceRead) ? agentDevices.queryFn() : undefined,
            hasRole(roles, UserRole.DeviceRead) ? bridgeXDevices.queryFn() : undefined,
            hasRole(roles, UserRole.TripRead) ? upcomingOrCurrentTripCandidates.queryFn() : undefined,
            hasRole(roles, UserRole.SubscriptionRead) ? subscriptions.queryFn() : undefined,
            hasRole(roles, UserRole.VoucherRead) ? vouchers.queryFn() : undefined,
            hasRole(roles, UserRole.TripExpenseDebtEdit) ? loadOptional(() => listUsersWithRole(UserRole.TripExpenseDebtRead)) : undefined
        ])

        const upcomingOrCurrentTripId = upcomingOrCurrentTripCandidatesResult?.find(trip => isUpcomingOrCurrentTrip(trip, configuration?.homeLocation?.timezone))?.id
        const upcomingOrCurrentTrip = tripQuery(upcomingOrCurrentTripId)
        const tripPlaces = regularPlacesQuery({ tripId: upcomingOrCurrentTripId, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes] })

        const [upcomingOrCurrentTripResult, tripPlacesResult] = await Promise.all([
            upcomingOrCurrentTripId && hasRole(roles, UserRole.TripRead) ? upcomingOrCurrentTrip.queryFn() : undefined,
            upcomingOrCurrentTripId && hasRole(roles, UserRole.PlaceRead) ? tripPlaces.queryFn() : undefined
        ])

        const targetAddress = upcomingOrCurrentTripResult ? getTripTargetAddress(upcomingOrCurrentTripResult, getLastSeenBridgeXDevice(bridgeXDevicesResult)?.data?.timezone, configuration?.homeLocation?.timezone) : undefined
        const targetLocation = targetLocationQuery(targetAddress)
        const targetLocationResult = targetAddress && hasRole(roles, UserRole.GeocodingRead) ? await targetLocation.queryFn() : undefined

        return {
            queries: {
                [getQueryDataKey(agentDevices.queryKey)]: agentDevicesResult ?? null,
                [getQueryDataKey(bridgeXDevices.queryKey)]: bridgeXDevicesResult ?? null,
                [getQueryDataKey(upcomingOrCurrentTripCandidates.queryKey)]: upcomingOrCurrentTripCandidatesResult ?? null,
                [getQueryDataKey(subscriptions.queryKey)]: subscriptionsResult ?? null,
                [getQueryDataKey(vouchers.queryKey)]: vouchersResult ?? null,
                [getQueryDataKey(debtorCandidates.queryKey)]: debtorCandidatesResult ?? null,
                [getQueryDataKey(upcomingOrCurrentTrip.queryKey)]: upcomingOrCurrentTripResult ?? null,
                [getQueryDataKey(tripPlaces.queryKey)]: tripPlacesResult ?? null,
                [getQueryDataKey(targetLocation.queryKey)]: targetLocationResult ?? null
            }
        }
    })
}
