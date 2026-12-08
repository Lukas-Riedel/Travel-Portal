import { getConfiguration, withAccessToken } from "../lib/serverRequestContext.server.ts"
import { airlinesQuery } from "../queries/airlinesQuery.ts"
import { airportsQuery } from "../queries/airportsQuery.ts"
import { categoriesQuery } from "../queries/categoriesQuery.ts"
import { dataConsistencyIssuesQuery } from "../queries/dataConsistencyIssuesQuery.ts"
import { devicesQuery } from "../queries/devicesQuery.ts"
import { documentsQuery } from "../queries/documentsQuery.ts"
import { regionsQuery } from "../queries/regionsQuery.ts"
import { regularPlacesQuery } from "../queries/regularPlacesQuery.ts"
import { regularTripsQuery } from "../queries/regularTripsQuery.ts"
import { subscriptionsQuery } from "../queries/subscriptionsQuery.ts"
import { targetLocationQuery } from "../queries/targetLocationQuery.ts"
import { tripQuery } from "../queries/tripQuery.ts"
import { vouchersQuery } from "../queries/vouchersQuery.ts"
import { AdminMenuTabName } from "../types/AdminMenuTabName.ts"
import { DeviceType, PlaceIncludedEntity, TripIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"
import type { PageLoaderResult } from "../types/PageLoaderResult.ts"
import { getLastSeenBridgeXDevice } from "../utils/deviceUtils.ts"
import { getQueryDataKey } from "../utils/queryUtils.ts"
import { hasRole } from "../utils/roleUtils.ts"
import { getTripTargetAddress, isUpcomingOrCurrentTrip } from "../utils/tripUtils.ts"

interface LoaderProps {
    context: LoaderContext
    request: Request
}

export async function loader({ context, request }: LoaderProps): Promise<PageLoaderResult> {
    const roles = context.authSession?.roles ?? []
    const searchParams = new URL(request.url).searchParams
    const activeTab = searchParams.get("tab") ?? AdminMenuTabName.Trip
    const activeKey = searchParams.get("key")
    const isTripTab = activeTab === AdminMenuTabName.Trip
    const isFlightsTab = activeTab === AdminMenuTabName.Flights
    const isAirlinesTab = activeTab === AdminMenuTabName.Airlines
    const isDataConsistencyIssuesTab = activeTab === AdminMenuTabName.DataConsistencyIssues
    const isPermanentPlacesTab = activeTab === AdminMenuTabName.PermanentPlaces
    const isSubscriptionsTab = activeTab === AdminMenuTabName.ActiveSubscriptions
    const isRegionsTab = activeTab === AdminMenuTabName.Regions
    const isDocumentsTab = activeTab === AdminMenuTabName.Documents
    const isVouchersTab = activeTab === AdminMenuTabName.Vouchers

    const airlines = airlinesQuery()
    const airports = airportsQuery()
    const categories = categoriesQuery()
    const dataConsistencyIssues = dataConsistencyIssuesQuery()
    const agentDevices = devicesQuery({ type: DeviceType.Agent })
    const bridgeXDevices = devicesQuery({ type: DeviceType.Bridgex })
    const documents = documentsQuery()
    const permanentPlaces = regularPlacesQuery({ include: [PlaceIncludedEntity.Categories], minStart: 0, maxEnd: 0 })
    const trips = regularTripsQuery({ include: [TripIncludedEntity.WatchedFlights, TripIncludedEntity.Tasks] })
    // TODO: Re-use the query above.
    const upcomingOrCurrentTripCandidates = regularTripsQuery()
    const subscriptions = subscriptionsQuery()
    const vouchers = vouchersQuery()

    const configuration = await getConfiguration(context)

    return withAccessToken(context.authSession?.accessToken, async () => {
        const [airlinesResult, airportsResult, categoriesResult, issuesResult, agentDevicesResult,
            bridgeXDevicesResult, documentsResult, permanentPlacesResult, tripsResult, upcomingOrCurrentTripCandidatesResult,
            subscriptionsResult, vouchersResult] = await Promise.all([
                (isFlightsTab || isAirlinesTab || isDataConsistencyIssuesTab) && hasRole(roles, UserRole.AirlineRead) ? airlines.queryFn() : undefined,
                isDataConsistencyIssuesTab && hasRole(roles, UserRole.AirportRead) ? airports.queryFn() : undefined,
                isRegionsTab && hasRole(roles, UserRole.CategoryRead) ? categories.queryFn() : undefined,
                isDataConsistencyIssuesTab && hasRole(roles, UserRole.MonitoringRead) ? dataConsistencyIssues.queryFn() : undefined,
                hasRole(roles, UserRole.DeviceRead) ? agentDevices.queryFn() : undefined,
                isTripTab && hasRole(roles, UserRole.DeviceRead) ? bridgeXDevices.queryFn() : undefined,
                isDocumentsTab && hasRole(roles, UserRole.DocumentRead) ? documents.queryFn() : undefined,
                isPermanentPlacesTab && hasRole(roles, UserRole.PlaceRead) ? permanentPlaces.queryFn() : undefined,
                hasRole(roles, UserRole.TripRead) ? trips.queryFn() : undefined,
                hasRole(roles, UserRole.TripRead) ? upcomingOrCurrentTripCandidates.queryFn() : undefined,
                (isTripTab || isSubscriptionsTab) && hasRole(roles, UserRole.SubscriptionRead) ? subscriptions.queryFn() : undefined,
                (isTripTab || isVouchersTab) && hasRole(roles, UserRole.VoucherRead) ? vouchers.queryFn() : undefined
            ])

        const upcomingOrCurrentTripId = upcomingOrCurrentTripCandidatesResult?.find(trip => isUpcomingOrCurrentTrip(trip, configuration?.homeLocation?.timezone))?.id
        const upcomingOrCurrentTrip = tripQuery(upcomingOrCurrentTripId)
        const tripPlaces = regularPlacesQuery({ tripId: upcomingOrCurrentTripId, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes] })
        const regions = regionsQuery({ name: activeKey ?? undefined })

        const [upcomingOrCurrentTripResult, tripPlacesResult, regionsResult] = await Promise.all([
            upcomingOrCurrentTripId && hasRole(roles, UserRole.TripRead) ? upcomingOrCurrentTrip.queryFn() : undefined,
            upcomingOrCurrentTripId && hasRole(roles, UserRole.PlaceRead) ? tripPlaces.queryFn() : undefined,
            isRegionsTab && activeKey && hasRole(roles, UserRole.RegionRead) ? regions.queryFn() : undefined
        ])

        const targetAddress = isTripTab && upcomingOrCurrentTripResult ? getTripTargetAddress(upcomingOrCurrentTripResult, getLastSeenBridgeXDevice(bridgeXDevicesResult)?.data?.timezone, configuration?.homeLocation?.timezone) : undefined
        const targetLocation = targetLocationQuery(targetAddress)
        const targetLocationResult = targetAddress && hasRole(roles, UserRole.GeocodingRead) ? await targetLocation.queryFn() : undefined

        return {
            queries: {
                [getQueryDataKey(airlines.queryKey)]: airlinesResult ?? null,
                [getQueryDataKey(airports.queryKey)]: airportsResult ?? null,
                [getQueryDataKey(categories.queryKey)]: categoriesResult ?? null,
                [getQueryDataKey(dataConsistencyIssues.queryKey)]: issuesResult ?? null,
                [getQueryDataKey(agentDevices.queryKey)]: agentDevicesResult ?? null,
                [getQueryDataKey(bridgeXDevices.queryKey)]: bridgeXDevicesResult ?? null,
                [getQueryDataKey(documents.queryKey)]: documentsResult ?? null,
                [getQueryDataKey(permanentPlaces.queryKey)]: permanentPlacesResult ?? null,
                [getQueryDataKey(trips.queryKey)]: tripsResult ?? null,
                [getQueryDataKey(upcomingOrCurrentTripCandidates.queryKey)]: tripsResult ?? null,
                [getQueryDataKey(subscriptions.queryKey)]: subscriptionsResult ?? null,
                [getQueryDataKey(vouchers.queryKey)]: vouchersResult ?? null,
                [getQueryDataKey(upcomingOrCurrentTrip.queryKey)]: upcomingOrCurrentTripResult ?? null,
                [getQueryDataKey(tripPlaces.queryKey)]: tripPlacesResult ?? null,
                [getQueryDataKey(regions.queryKey)]: regionsResult ?? null,
                [getQueryDataKey(targetLocation.queryKey)]: targetLocationResult ?? null
            }
        }
    })
}
