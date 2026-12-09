import {
    Backpack,
    CircleDollarSign,
    FileText,
    FingerprintPattern,
    ListChecks,
    MapIcon,
    MapPin,
    Plane,
    Plus,
    Settings,
    Smartphone,
    Ticket,
    TicketsPlane,
    TriangleAlert
} from "lucide-react"
import { lazy, Suspense } from "react"
import { useTranslation } from "react-i18next"

import {
    createGeographicalExtensionRegion,
    createScheduledFlight,
    createWatchedFlight,
    listRegularPlaces,
    logFlight,
    refreshPlaceAlbum,
    removeCandidatePlace,
    replaceFitness,
    updateCategoryMetadata,
    updatePlaceCountry
} from "../clients/coreClient.ts"
import AirlineCardGrid from "../components/AirlineCardGrid.tsx"

const ConfigurationEditor = lazy(() => import("../components/ConfigurationEditor.tsx"))
import ClientOnly from "../components/ClientOnly.tsx"
import DataConsistencyIssueCardGrid from "../components/DataConsistencyIssueCardGrid.tsx"
import DeviceCardGrid from "../components/DeviceCardGrid.tsx"
import DocumentCardGrid from "../components/DocumentCardGrid.tsx"
import ExpenseSummary from "../components/ExpenseSummary.tsx"
import FlightCardGrid from "../components/FlightCardGrid.tsx"
import FloatingButton from "../components/FloatingButton.js"
import NoteGroupCardGrid from "../components/NoteGroupCardGrid.tsx"
import PlaceCardGrid from "../components/PlaceCardGrid.tsx"
import RegionEditor from "../components/RegionEditor.tsx"
import SubscriptionCardGrid from "../components/SubscriptionCardGrid.tsx"
import TabMenu from "../components/TabMenu.tsx"
import TaskCardBoard from "../components/TaskCardBoard.tsx"
import TripSummary from "../components/TripSummary.tsx"
import VoucherCardGrid from "../components/VoucherCardGrid.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useConfiguration } from "../contexts/ConfigContext.tsx"
import { getAuthAccessToken } from "../holders/AuthStateHolder.ts"
import { useAirlines } from "../hooks/useAirlines.ts"
import { useAirports } from "../hooks/useAirports.ts"
import { useCategories } from "../hooks/useCategories.ts"
import { useDataConsistencyIssues } from "../hooks/useDataConsistencyIssues.ts"
import { useDevices } from "../hooks/useDevices.ts"
import { useDocuments } from "../hooks/useDocuments.ts"
import { useEvents } from "../hooks/useEvents.ts"
import { useLastSeenBridgeXDevice } from "../hooks/useLastSeenBridgeXDevice.ts"
import { useOnlineAgents } from "../hooks/useOnlineAgents.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { useQueryParamState } from "../hooks/useQueryParamState.ts"
import { useRegions } from "../hooks/useRegions.ts"
import { useRegularPlaces } from "../hooks/useRegularPlaces.ts"
import { useRegularTrips } from "../hooks/useRegularTrips.ts"
import { useSubscriptions } from "../hooks/useSubscriptions.ts"
import { useUpcomingOrCurrentTrip } from "../hooks/useUpcomingOrCurrentTrip.ts"
import { useVouchers } from "../hooks/useVouchers.ts"
import { AdminMenuTabName } from "../types/AdminMenuTabName.ts"
import {
    CategoryCategory,
    DeviceType,
    FlightType,
    PlaceIncludedEntity,
    TripIncludedEntity,
    UserRole
} from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getGeoFeatures, getGeoJson } from "../utils/geocodingUtils.ts"
import { getGoogleCloudAuthenticationLink } from "../utils/navigationUtils.ts"
import { getAirportLocalTime, getCurrentTimestamp, getNoonTimestamp, isTodayOrFutureDay } from "../utils/timeUtils.ts"

const TAB_URL_QUERY_PARAM_NAME = "tab"
const KEY_URL_QUERY_PARAM_NAME = "key"

export { loader } from "../loaders/adminLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.label.admin" } as const }

export default function AdminPage() {
    const { hasRole } = useAuth()
    const { t } = useTranslation()
    const { publishAllAlbumsInvalidatedEvent, publishFolderSynchronizationRequestedEvent, publishPhotosUploadingTriggeredEvent } = useEvents()
    const { configuration, updateConfigurationEntry } = useConfiguration()
    const { showCreateAirlineToast, showSynchronizePhotosToast, showCreateSelectedRegionToast, showCreatePlaceToast, showCreateVoucherToast,
        showCreateDocumentToast, showCreateFlightToast, showCreateSubscriptionToast, showCreateTripTaskToast } = usePredefinedUserInput()

    const [selectedKey, setSelectedKey] = useQueryParamState(KEY_URL_QUERY_PARAM_NAME)
    const [selectedTab, setSelectedTab] = useQueryParamState(TAB_URL_QUERY_PARAM_NAME, AdminMenuTabName.Trip)

    const { airlines, createAirline, createAirlineCode, updateAirlineName, updateAirlineLogo, removeAirline, removeAirlineCode } = useAirlines()
    const { updateAirportLongName, updateAirportCountry } = useAirports()
    const devices = useDevices({ type: DeviceType.Agent })
    const { trips, createTripTask, removeTripTask, updateTripTaskTitle, updateTripTaskPriority } = useRegularTrips({ include: [TripIncludedEntity.WatchedFlights, TripIncludedEntity.Tasks] })
    const { trip: upcomingOrCurrentTrip, createTripNote, removeTripNote, createTripExpense, updateTripNoteContent,
        updateTripExpenseDescription, updateTripExpenseValue, removeTripExpense } = useUpcomingOrCurrentTrip()
    const { places: tripPlaces } = useRegularPlaces({ tripId: upcomingOrCurrentTrip?.id, include: [PlaceIncludedEntity.Categories, PlaceIncludedEntity.Dates, PlaceIncludedEntity.Notes] })
    const lastSeenBridgeXDevice = useLastSeenBridgeXDevice()
    const onlineAgents = useOnlineAgents()
    const { places: permanentPlaces, createPermanentPlace, removePermanentPlace } = useRegularPlaces({ include: [PlaceIncludedEntity.Categories], minStart: 0, maxEnd: 0 })
    const { subscriptions, createSubscription, removeSubscription } = useSubscriptions()
    const { documents, createDocument, removeDocument } = useDocuments()
    const { vouchers, createVoucher, updateVoucherValue, removeVoucher } = useVouchers()
    const categories = useCategories()
    const { regions, createGeographicalRegion, createCompositeRegion, createOrUpdateGeographicalRegion, createOrUpdateCompositeRegion } = useRegions({ name: selectedKey ?? undefined })
    const countryCategories = useCategories({ categories: [CategoryCategory.Country] })
    const dataConsistencyIssues = useDataConsistencyIssues()

    const categoriesWithRegions = categories?.filter(category => category.category !== CategoryCategory.Country) ?? null

    const filteredWatchedFlights = trips?.flatMap(trip => trip.watchedFlights ?? [])
    const watchedFlights = filteredWatchedFlights ? [...filteredWatchedFlights].sort((a, b) => a.start - b.start) : null

    const tasksWithTrips = trips?.flatMap(trip => (trip.tasks ?? []).filter(task => task.actionable).map(task => ({ task, trip }))) ?? null

    const tabs = [
        {
            name: AdminMenuTabName.Trip,
            label: t("menu.tab.label.trip"),
            icon: Backpack,
            enabled: upcomingOrCurrentTrip !== null && hasRole(UserRole.TripRead) && hasRole(UserRole.PortalFutureRead)
        },
        {
            name: AdminMenuTabName.Flights,
            label: t("menu.tab.label.flights"),
            icon: TicketsPlane,
            enabled: hasRole(UserRole.TripFlightRead) && hasRole(UserRole.PortalFutureRead)
        },
        {
            name: AdminMenuTabName.Airlines,
            label: t("menu.tab.label.airlines"),
            icon: Plane,
            enabled: hasRole(UserRole.AirlineEdit)
        },
        {
            name: AdminMenuTabName.DataConsistencyIssues,
            label: t("menu.tab.label.issues"),
            icon: TriangleAlert,
            enabled: hasRole(UserRole.MonitoringRead)
        },
        {
            name: AdminMenuTabName.Configuration,
            label: t("menu.tab.label.configuration"),
            icon: Settings,
            enabled: configuration !== null && hasRole(UserRole.ConfigurationEdit)
        },
        {
            name: AdminMenuTabName.Devices,
            label: t("menu.tab.label.devices"),
            icon: Smartphone,
            enabled: !!(devices && devices.length > 0 && hasRole(UserRole.DeviceRead))
        },
        {
            name: AdminMenuTabName.PermanentPlaces,
            label: t("menu.tab.label.places"),
            icon: MapPin,
            enabled: hasRole(UserRole.PlaceEdit)
        },
        {
            name: AdminMenuTabName.ActiveSubscriptions,
            label: t("menu.tab.label.subscriptions"),
            icon: CircleDollarSign,
            enabled: hasRole(UserRole.SubscriptionEdit)
        },
        {
            name: AdminMenuTabName.Regions,
            label: t("menu.tab.label.regions"),
            icon: MapIcon,
            enabled: hasRole(UserRole.RegionEdit)
        },
        {
            name: AdminMenuTabName.Documents,
            label: t("menu.tab.label.documents"),
            icon: FileText,
            enabled: hasRole(UserRole.DocumentEdit)
        },
        {
            name: AdminMenuTabName.Vouchers,
            label: t("menu.tab.label.vouchers"),
            icon: Ticket,
            enabled: hasRole(UserRole.VoucherEdit)
        },
        {
            name: AdminMenuTabName.Tasks,
            label: t("menu.tab.label.tasks"),
            icon: ListChecks,
            enabled: hasRole(UserRole.TripTaskEdit)
        }
    ]

    const activeTab = tabs.find(tab => tab.name === selectedTab)?.name

    const doGetAirportLocalTime = async (airportName: string, time: Date) => getAirportLocalTime(t("airport.format", { name: airportName }), time)

    const handleFlightCreated = () => {
        showCreateFlightToast(async (flight, from, scheduledDeparture, to, scheduledArrival, type) => {
            if (type === FlightType.Scheduled || type === FlightType.Logged) {
                return createScheduledFlight(flight, from, to, await doGetAirportLocalTime(from, scheduledDeparture), await doGetAirportLocalTime(to, scheduledArrival))
            }
            else if (type === FlightType.Watched) {
                return createWatchedFlight(flight, from, to, await doGetAirportLocalTime(from, scheduledDeparture), await doGetAirportLocalTime(to, scheduledArrival))
            }
            else {
                return Promise.reject(`Unknown flight type '${type}'.`)
            }
        })
    }

    const handleAirlineCreated = () => {
        showCreateAirlineToast(createAirline)
    }

    const handleSubscriptionCreated = () => {
        showCreateSubscriptionToast(async (description, value, currency, expiration) => {
            if (!isTodayOrFutureDay(expiration)) {
                return Promise.reject("Expiration must be in the future.")
            }

            return createSubscription(description, value, currency, getNoonTimestamp(expiration))
        })
    }

    const handleDocumentCreated = () => {
        showCreateDocumentToast(async (name, code, issuer, expiration) => {
            if (!expiration) {
                return createDocument(name, code, issuer, undefined)
            }

            if (!isTodayOrFutureDay(expiration)) {
                return Promise.reject("Expiration must be in the future.")
            }

            return createDocument(name, code, issuer, getNoonTimestamp(expiration))
        })
    }

    const handleVoucherCreated = () => {
        showCreateVoucherToast((code, issuer, value, currency, expiration) => {
            if (!expiration) {
                return createVoucher(code, issuer, value, currency, undefined)
            }

            if (!isTodayOrFutureDay(expiration)) {
                return Promise.reject("Expiration must be in the future.")
            }

            return createVoucher(code, issuer, value, currency, getNoonTimestamp(expiration))
        })
    }

    const handleTaskCreated = () => {
        showCreateTripTaskToast((trips ?? []).filter(trip => (trip.end ?? 0) > getCurrentTimestamp()), (tripId, title, priority, deadline, notificationInterval, description) => {
            if (!isTodayOrFutureDay(deadline)) {
                return Promise.reject("Deadline must be in the future.")
            }

            return createTripTask(tripId, title, priority, deadline.getTime() / 1000, notificationInterval, description)
        })
    }

    const handlePermanentPlaceCreated = () => {
        showCreatePlaceToast(createPermanentPlace)
    }

    const handleRegionCreated = () => {
        showCreateSelectedRegionToast(countryCategories ?? [], getGeoJson, getGeoFeatures,
            (name, category, geoJson, country, radius) => {
                const geoFeatures = getGeoFeatures(geoJson)
                if (geoFeatures.length !== 1) {
                    return Promise.reject("There must be exactly one feature in the GeoJSON, but there are " + geoFeatures.length + " features.")
                }

                return createGeographicalRegion(name, country, category, radius ?? 0, geoJson)
            },
            (name, category, includedCategories, excludedCategories) => createCompositeRegion(name, category, includedCategories, excludedCategories))
    }

    const handleFolderSynchronizationRequested = (agentId: string) => {
        showSynchronizePhotosToast((path, expiration) => {
            if (!isTodayOrFutureDay(expiration)) {
                return Promise.reject("Expiration must be in the future.")
            }

            return publishFolderSynchronizationRequestedEvent(agentId, path, getNoonTimestamp(expiration))
        })
    }

    return tabs.some(label => label.enabled) && (
        <>
            <TabMenu
                tabs={tabs}
                selectedTab={selectedTab ?? undefined}
                onTabSelected={setSelectedTab} />
            {activeTab === AdminMenuTabName.Trip && hasRole(UserRole.TripRead) && hasRole(UserRole.PortalFutureRead) && (
                <>
                    <TripSummary
                        trip={upcomingOrCurrentTrip}
                        places={tripPlaces}
                        onlineAgents={onlineAgents}
                        lastSeenBridgeXDevice={lastSeenBridgeXDevice}
                        displayWarnings={hasRole(UserRole.PortalWarningRead)}
                        displayDeviceData={hasRole(UserRole.PortalFutureRead)}
                        onNoteAdded={hasRole(UserRole.TripNoteEdit) ? createTripNote : undefined}
                        onNoteRemoved={hasRole(UserRole.TripNoteEdit) ? removeTripNote : undefined}
                        onPhotosAdded={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotosUploadingTriggeredEvent : undefined} />
                    {hasRole(UserRole.TripNoteRead) && (
                        <NoteGroupCardGrid
                            rowSize={3}
                            notes={upcomingOrCurrentTrip ? (upcomingOrCurrentTrip.notes ?? []) : null}
                            onNoteCreated={createTripNote}
                            onNoteContentUpdated={updateTripNoteContent}
                            onNoteRemoved={removeTripNote} />
                    )}
                    {hasRole(UserRole.TripExpenseRead) && (
                        <ExpenseSummary
                            expenses={upcomingOrCurrentTrip ? (upcomingOrCurrentTrip.expenses ?? []) : null}
                            subscriptions={subscriptions}
                            vouchers={vouchers}
                            onExpenseCreated={hasRole(UserRole.TripExpenseEdit) ? createTripExpense : undefined}
                            onExpenseDescriptionUpdated={hasRole(UserRole.TripExpenseEdit) ? updateTripExpenseDescription : undefined}
                            onExpenseValueUpdated={hasRole(UserRole.TripExpenseEdit) ? updateTripExpenseValue : undefined}
                            onExpenseRemoved={hasRole(UserRole.TripExpenseEdit) ? removeTripExpense : undefined}
                            onVoucherValueUpdated={hasRole(UserRole.VoucherEdit) ? updateVoucherValue : undefined}
                            onVoucherRemoved={hasRole(UserRole.VoucherEdit) ? removeVoucher : undefined} />
                    )}
                </>
            )}
            {activeTab === AdminMenuTabName.Flights && hasRole(UserRole.TripFlightRead) && hasRole(UserRole.PortalFutureRead) && (
                <>
                    <FlightCardGrid
                        rowSize={4}
                        flights={watchedFlights}
                        airlines={airlines} />
                    <FloatingButton
                        icon={Plus}
                        onClick={handleFlightCreated} />
                </>
            )}
            {activeTab === AdminMenuTabName.Airlines && hasRole(UserRole.AirlineEdit) && (
                <>
                    <AirlineCardGrid
                        rowSize={6}
                        columnSize={4}
                        airlines={airlines}
                        onAirlineRemoved={removeAirline}
                        onAirlineNameUpdated={updateAirlineName}
                        onAirlineLogoUpdated={updateAirlineLogo}
                        onAirlineCodeRemoved={removeAirlineCode} />
                    <FloatingButton
                        icon={Plus}
                        onClick={handleAirlineCreated} />
                </>
            )}
            {activeTab === AdminMenuTabName.DataConsistencyIssues && hasRole(UserRole.MonitoringRead) && (
                <DataConsistencyIssueCardGrid
                    dataConsistencyIssues={dataConsistencyIssues}
                    airlines={airlines}
                    rowSize={4}
                    columnSize={8}
                    onAirlineCodeAssigned={createAirlineCode}
                    onFitnessReplaced={replaceFitness}
                    onAirlineLogoChanged={updateAirlineLogo}
                    onAirportNameChanged={updateAirportLongName}
                    onAllAlbumsInvalidated={publishAllAlbumsInvalidatedEvent}
                    onPhotoInvalidated={photoId => listRegularPlaces({ photoId: photoId, include: [PlaceIncludedEntity.Dates] })
                        .then(places => (Promise.all(places.flatMap(place => (place.dates ?? []).flatMap(date => date.album ? [refreshPlaceAlbum(place.id, date.album.id)] : []))), undefined))}
                    // TODO: Replace by hook methods? Using methods not defined in hook leads to queries in those hooks not being updated, and UI displaying obsolete data.
                    onGeographicalExtensionCategoryAdded={createGeographicalExtensionRegion}
                    onPlaceRemoved={removeCandidatePlace}
                    onFlightLogged={logFlight}
                    onCategoryMetadataChanged={updateCategoryMetadata}
                    onPlaceCountryChanged={updatePlaceCountry}
                    onAirportCountryChanged={updateAirportCountry} />
            )}
            {activeTab === AdminMenuTabName.Configuration && hasRole(UserRole.ConfigurationEdit) && (
                <>
                    {/* react-json-view touches `document` when imported, so the editor is neither loaded nor rendered on the server. */}
                    <ClientOnly>
                        <Suspense fallback={null}>
                            <ConfigurationEditor
                                configuration={configuration}
                                onConfigurationUpdated={updateConfigurationEntry}
                                selectedKey={selectedKey ?? undefined}
                                onKeySelected={setSelectedKey} />
                        </Suspense>
                    </ClientOnly>
                    <form
                        action={getGoogleCloudAuthenticationLink()}
                        method="post"
                        target="_blank"
                        onSubmit={event => {
                            const tokenInput = event.currentTarget.elements.namedItem("token") as HTMLInputElement
                            tokenInput.value = getAuthAccessToken() ?? ""
                        }}>
                        <input
                            type="hidden"
                            name="token" />
                        <button
                            type="submit"
                            className="fixed bottom-8 right-8 bg-white hover:bg-gray-100 text-black p-3 rounded-full shadow-md transition-colors duration-200">
                            <FingerprintPattern className="w-6 h-6" />
                        </button>
                    </form>
                </>
            )}
            {activeTab === AdminMenuTabName.Devices && hasRole(UserRole.DeviceRead) && (
                <DeviceCardGrid
                    devices={devices}
                    rowSize={4}
                    onFolderSynchronizationRequested={hasRole(UserRole.PlaceAlbumEdit) ? handleFolderSynchronizationRequested : undefined} />
            )}
            {activeTab === AdminMenuTabName.PermanentPlaces && hasRole(UserRole.PlaceEdit) && (
                <>
                    <PlaceCardGrid
                        places={permanentPlaces}
                        rowSize={5}
                        onPlaceRemoved={removePermanentPlace} />
                    <FloatingButton
                        icon={Plus}
                        onClick={handlePermanentPlaceCreated} />
                </>
            )}
            {activeTab === AdminMenuTabName.ActiveSubscriptions && hasRole(UserRole.SubscriptionEdit) && (
                <>
                    <SubscriptionCardGrid
                        rowSize={5}
                        subscriptions={subscriptions}
                        onSubscriptionRemoved={removeSubscription} />
                    <FloatingButton
                        icon={Plus}
                        onClick={handleSubscriptionCreated} />
                </>
            )}
            {activeTab === AdminMenuTabName.Regions && hasRole(UserRole.RegionEdit) && (
                <>
                    <RegionEditor
                        categories={categoriesWithRegions}
                        regions={regions}
                        selectedKey={selectedKey ?? undefined}
                        onKeySelected={setSelectedKey}
                        onGeographicalRegionUpdated={createOrUpdateGeographicalRegion}
                        onCompositeRegionUpdated={createOrUpdateCompositeRegion} />
                    <FloatingButton
                        icon={Plus}
                        onClick={handleRegionCreated} />
                </>
            )}
            {activeTab === AdminMenuTabName.Documents && hasRole(UserRole.DocumentEdit) && (
                <>
                    <DocumentCardGrid
                        rowSize={4}
                        documents={documents}
                        onDocumentRemoved={hasRole(UserRole.DocumentEdit) ? removeDocument : undefined} />
                    <FloatingButton
                        icon={Plus}
                        onClick={handleDocumentCreated} />
                </>
            )}
            {activeTab === AdminMenuTabName.Vouchers && hasRole(UserRole.VoucherEdit) && (
                <>
                    <VoucherCardGrid
                        rowSize={4}
                        vouchers={vouchers}
                        onVoucherValueUpdated={updateVoucherValue}
                        onVoucherRemoved={removeVoucher} />
                    <FloatingButton
                        icon={Plus}
                        onClick={handleVoucherCreated} />
                </>
            )}
            {activeTab === AdminMenuTabName.Tasks && hasRole(UserRole.TripTaskEdit) && (
                <>
                    <TaskCardBoard
                        tasksWithTrips={tasksWithTrips}
                        onTaskTitleAndDescriptionUpdated={updateTripTaskTitle}
                        onTaskPriorityUpdated={updateTripTaskPriority}
                        onTaskRemoved={removeTripTask} />
                    <FloatingButton
                        icon={Plus}
                        onClick={handleTaskCreated} />
                </>
            )}
        </>
    )
}
