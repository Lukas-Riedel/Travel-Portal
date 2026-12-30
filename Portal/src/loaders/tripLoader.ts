import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import { listUsersWithRole } from "../lib/users.server.ts"
import { candidatePlacesQuery } from "../queries/candidatePlacesQuery.ts"
import { candidateTripsQuery } from "../queries/candidateTripsQuery.ts"
import { debtorCandidatesQuery } from "../queries/debtorCandidatesQuery.ts"
import { devicesQuery } from "../queries/devicesQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { subscriptionsQuery } from "../queries/subscriptionsQuery.ts"
import { tripQuery } from "../queries/tripQuery.ts"
import { vouchersQuery } from "../queries/vouchersQuery.ts"
import { DeviceType, PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { loadEntity, loadOptional } from "../utils/loaderUtils.ts"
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
    const regularPlaces = regularPlacesQuery({ tripId: params.tripId, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes], sort: PlaceSortingStrategy.ValueScore })
    const candidatePlaces = candidatePlacesQuery({ tripId: params.tripId, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes], sort: PlaceSortingStrategy.ValueScore })
    const candidateTrips = candidateTripsQuery()
    const regularTrips = regularTripsQuery()
    const agentDevices = devicesQuery({ type: DeviceType.Agent })
    const subscriptions = subscriptionsQuery()
    const vouchers = vouchersQuery()
    const debtorCandidates = debtorCandidatesQuery()

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [tripResult, regularPlacesResult, candidatePlacesResult, candidateTripsResult, regularTripsResult, agentDevicesResult, subscriptionsResult, vouchersResult, debtorCandidatesResult] = await Promise.all([
            hasRole(roles, UserRole.TripRead) ? loadEntity(() => trip.queryFn()) : undefined,
            hasRole(roles, UserRole.PlaceRead) ? loadOptional(() => regularPlaces.queryFn()) : undefined,
            hasRole(roles, UserRole.PlaceRead) ? loadOptional(() => candidatePlaces.queryFn()) : undefined,
            hasRole(roles, UserRole.TripRead) ? loadOptional(() => candidateTrips.queryFn()) : undefined,
            hasRole(roles, UserRole.TripRead) ? loadOptional(() => regularTrips.queryFn()) : undefined,
            hasRole(roles, UserRole.DeviceRead) ? loadOptional(() => agentDevices.queryFn()) : undefined,
            hasRole(roles, UserRole.SubscriptionRead) ? loadOptional(() => subscriptions.queryFn()) : undefined,
            hasRole(roles, UserRole.VoucherRead) ? loadOptional(() => vouchers.queryFn()) : undefined,
            hasRole(roles, UserRole.TripExpenseDebtEdit) ? loadOptional(() => listUsersWithRole(UserRole.TripExpenseDebtRead)) : undefined
        ])

        return {
            queries: {
                [getQueryDataKey(trip.queryKey)]: tripResult ?? null,
                [getQueryDataKey(regularPlaces.queryKey)]: regularPlacesResult ?? null,
                [getQueryDataKey(candidatePlaces.queryKey)]: candidatePlacesResult ?? null,
                [getQueryDataKey(candidateTrips.queryKey)]: candidateTripsResult ?? null,
                [getQueryDataKey(regularTrips.queryKey)]: regularTripsResult ?? null,
                [getQueryDataKey(agentDevices.queryKey)]: agentDevicesResult ?? null,
                [getQueryDataKey(subscriptions.queryKey)]: subscriptionsResult ?? null,
                [getQueryDataKey(vouchers.queryKey)]: vouchersResult ?? null,
                [getQueryDataKey(debtorCandidates.queryKey)]: debtorCandidatesResult ?? null
            }
        }
    })
}
