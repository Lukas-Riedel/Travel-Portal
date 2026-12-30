import type { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios"
import axios from "axios"
import type { GeoJSON } from "geojson"

import { getAuthAccessToken, refreshAuthAccessToken } from "../holders/AuthStateHolder.ts"
import { logCoreError } from "../holders/CoreErrorLoggerHolder.ts"
import { getLanguage } from "../holders/LanguageHolder.ts"
import { getTransactionId } from "../holders/TransactionIdHolder.ts"
import type { AppConfiguration } from "../types/CoreSwaggerTypes.ts"
import type {
    Address,
    Airline,
    Airport,
    Album,
    Category,
    CategoryCategory,
    CategoryIncludedEntity,
    CategoryMetadata,
    ChatResponse,
    CompositeRegion,
    DataConsistencyIssue,
    Device,
    Document,
    Expense,
    ExpenseCurrency,
    ExpenseType,
    Fitness,
    Flight,
    GeographicalRegion,
    Highlight,
    HighlightTier,
    IndexableEntityType,
    Label,
    LabelIncludedEntity,
    LabelMetadata,
    LifestyleEvent,
    LifestyleEventType,
    Location,
    Note,
    PendingPhoto,
    Photo,
    Place,
    PlaceIncludedEntity,
    PlaceSortingStrategy,
    SearchResult,
    Statistics,
    Subscription,
    Task,
    TaskPriority,
    TimeTrackingEvent,
    TimeTrackingEventType,
    Trip,
    TripIncludedEntity,
    Voucher,
    Year,
    YearIncludedEntity
} from "../types/CoreSwaggerTypes.ts"
import { DeviceType, FlightType, PlaceType, RegionType, SpecialPlaceType, TripType } from "../types/CoreSwaggerTypes.ts"
import { getEnv, IS_SERVER } from "../utils/envUtils.ts"

export const refreshPlaceHighlights = async (placeId: string, count: number): Promise<Highlight[]> =>
    coreClient.post<Highlight[]>(createQueryPath(`places/${placeId}/highlights/refresh`,
        {
            count
        })).then(extractData)

export const refreshTripHighlights = async (tripId: string, count: number): Promise<Highlight[]> =>
    coreClient.post<Highlight[]>(createQueryPath(`trips/${tripId}/highlights/refresh`,
        {
            count
        })).then(extractData)

export const refreshCategoryHighlights = async (categoryId: string, count: number): Promise<Highlight[]> =>
    coreClient.post<Highlight[]>(createQueryPath(`categories/${categoryId}/highlights/refresh`,
        {
            count
        })).then(extractData)

export const refreshYearHighlights = async (year: number, count: number): Promise<Highlight[]> =>
    coreClient.post<Highlight[]>(createQueryPath(`years/${year}/highlights/refresh`,
        {
            count
        })).then(extractData)

export const search = async (query: string, { include, limit }: { include?: IndexableEntityType[], limit?: number } = {}, config?: AxiosRequestConfig): Promise<SearchResult[]> =>
    coreClient.get<SearchResult[]>(createQueryPath("search",
        {
            query,
            limit,
            include: include?.join(","),
        }
    ), config).then(extractData)

export const createVoucher = async (code: string, issuer: string, value: number, currency: ExpenseCurrency, expiration?: number): Promise<Voucher> =>
    coreClient.post<Voucher>("vouchers",
        {
            code,
            issuer,
            value,
            currency,
            expiration
        }
    ).then(extractData)

export const listVouchers = async (): Promise<Voucher[]> =>
    coreClient.get<Voucher[]>("vouchers")
        .then(extractData)

export const getVoucher = async (voucherId: string): Promise<Voucher> =>
    coreClient.get<Voucher>(`vouchers/${voucherId}`)
        .then(extractData)

export const updateVoucherValue = async (voucherId: string, value: number): Promise<Voucher> =>
    coreClient.patch<Voucher>(`vouchers/${voucherId}`,
        {
            value
        }
    ).then(extractData)

export const removeVoucher = async (voucherId: string): Promise<void> =>
    coreClient.delete(`vouchers/${voucherId}`)

export const createDocument = async (name: string, code: string, issuer: string, expiration?: number): Promise<Document> =>
    coreClient.post<Document>("documents",
        {
            name,
            code,
            issuer,
            expiration
        }
    ).then(extractData)

export const listDocuments = async (): Promise<Document[]> =>
    coreClient.get<Document[]>("documents")
        .then(extractData)

export const getDocument = async (documentId: string): Promise<Document> =>
    coreClient.get<Document>(`documents/${documentId}`)
        .then(extractData)

export const removeDocument = async (documentId: string): Promise<void> =>
    coreClient.delete(`documents/${documentId}`)

export const createDevice = async (id: string, data: Record<string, unknown>, language: string): Promise<Device> =>
    coreClient.post<Device>("devices",
        {
            id,
            type: DeviceType.Portal,
            name: navigator.userAgent,
            data,
            language
        }
    ).then(extractData)

export const listDevices = async ({ type }: { type?: DeviceType } = {}): Promise<Device[]> =>
    coreClient.get<Device[]>(createQueryPath("devices",
        {
            type
        }
    )).then(extractData)

export const getLabel = async (labelId: string): Promise<Label> =>
    coreClient.get<Label>(`labels/${labelId}`)
        .then(extractData)

export const listLabels = async ({ include }: { include?: LabelIncludedEntity[] } = {}): Promise<Label[]> =>
    coreClient.get<Label[]>(createQueryPath("labels", { include: include?.join(",") }))
        .then(extractData)

export const updateLabelName = async (labelId: string, name: string): Promise<Label> =>
    coreClient.patch<Label>(`labels/${labelId}`,
        {
            name
        }
    ).then(extractData)

export const updateLabelMetadata = async (labelId: string, { unicode }: LabelMetadata = {}): Promise<Label> =>
    coreClient.patch<Label>(`labels/${labelId}`,
        {
            metadata: {
                unicode
            }
        }
    ).then(extractData)

export const updateLabelMainHighlight = async (labelId: string, mainHighlightId: string): Promise<Label> =>
    coreClient.patch<Label>(`labels/${labelId}`,
        {
            mainHighlight: {
                id: mainHighlightId
            }
        }
    ).then(extractData)

export const createLabelHighlight = async (labelId: string, photoId: string): Promise<Highlight> =>
    coreClient.post<Highlight>(`labels/${labelId}/highlights`,
        {
            photo: {
                id: photoId
            }
        }
    ).then(extractData)

export const removeLabel = async (labelId: string): Promise<void> =>
    coreClient.delete(`labels/${labelId}`)

export const removeLabelHighlight = async (labelId: string, highlightId: string): Promise<void> =>
    coreClient.delete(`labels/${labelId}/highlights/${highlightId}`)

export const refreshLabelHighlights = async (labelId: string, count: number): Promise<Highlight[]> =>
    coreClient.post<Highlight[]>(createQueryPath(`labels/${labelId}/highlights/refresh`,
        {
            count
        })).then(extractData)

export const getAirport = async (airportId: string): Promise<Airport> =>
    coreClient.get<Airport>(`airports/${airportId}`)
        .then(extractData)

export const listAirports = async (): Promise<Airport[]> =>
    coreClient.get<Airport[]>("airports").then(extractData)

export const updateAirportLongName = async (airportId: string, longName: string): Promise<Airport> =>
    coreClient.patch<Airport>(`airports/${airportId}`,
        {
            longName
        }
    ).then(extractData)

export const updateAirportCountry = async (airportId: string, country: string): Promise<Airport> =>
    coreClient.patch<Airport>(`airports/${airportId}`,
        {
            country
        }
    ).then(extractData)

export const getHighlight = async (highlightId: string): Promise<Highlight> =>
    coreClient.get<Highlight>(`highlights/${highlightId}`)
        .then(extractData)

export const updateHighlightTier = async (highlightId: string, tier: HighlightTier): Promise<Highlight> =>
    coreClient.patch<Highlight>(`highlights/${highlightId}`,
        {
            tier
        }
    ).then(extractData)

export const createGeographicalRegion = async (name: string, country: string | undefined, category: string, radius: number, geoJson: GeoJSON, overwrite: boolean = false): Promise<GeographicalRegion> =>
    coreClient.post<GeographicalRegion>(createQueryPath("regions",
        {
            type: RegionType.Geographical,
            overwrite
        }
    ),
        {
            category: {
                name,
                category
            },
            countryCategory: {
                name: country
            },
            radius,
            geoJson
        }
    ).then(extractData)

export const createGeographicalExtensionRegion = async (name: string, country: string, category: string, latitude: number, longitude: number): Promise<GeographicalRegion> =>
    coreClient.post<GeographicalRegion>(createQueryPath("regions",
        {
            type: RegionType.GeographicalExtension
        }
    ),
        {
            category: {
                name,
                category
            },
            countryCategory: {
                name: country
            },
            radius: 0,
            geoJson: {
                type: "Feature",
                geometry: {
                    type: "Point",
                    coordinates: [longitude, latitude]
                }
            }
        }
    ).then(extractData)

export const createCompositeRegion = async (name: string, category: string, includedRegions: string[], excludedRegions?: string[], overwrite: boolean = false): Promise<CompositeRegion> =>
    coreClient.post<CompositeRegion>(createQueryPath("regions",
        {
            type: RegionType.Composite,
            overwrite
        }
    ),
        {
            category: {
                name,
                category
            },
            includedCategories: includedRegions.map(includedRegion => ({ name: includedRegion })),
            excludedCategories: excludedRegions?.map(excludedRegion => ({ name: excludedRegion }))
        }
    ).then(extractData)

export const listRegions = async ({ name }: { name?: string } = {}): Promise<(GeographicalRegion | CompositeRegion)[]> =>
    coreClient.get<(GeographicalRegion | CompositeRegion)[]>(createQueryPath("regions",
        {
            name
        }
    )).then(extractData)

export const listCategories = async ({ country, categories, include }: { country?: string, categories?: CategoryCategory[], include?: CategoryIncludedEntity[] } = {}): Promise<Category[]> =>
    coreClient.get<Category[]>(createQueryPath("categories",
        {
            country,
            categories: categories?.join(","),
            include: include?.join(",")
        }
    )).then(extractData)

export const getCategory = async (categoryId: string): Promise<Category> =>
    coreClient.get<Category>(`categories/${categoryId}`)
        .then(extractData)

export const updateCategoryName = async (categoryId: string, name: string): Promise<Category> =>
    coreClient.patch<Category>(`categories/${categoryId}`,
        {
            name
        }
    ).then(extractData)

export const updateCategoryCategory = async (categoryId: string, category: CategoryCategory): Promise<Category> =>
    coreClient.patch<Category>(`categories/${categoryId}`,
        {
            category
        }
    ).then(extractData)

export const updateCategoryMetadata = async (categoryId: string, { unicode, color, publicHolidaysCalendar }: CategoryMetadata = {}): Promise<Category> =>
    coreClient.patch<Category>(`categories/${categoryId}`,
        {
            metadata: {
                unicode,
                color,
                publicHolidaysCalendar
            }
        }
    ).then(extractData)

export const removeCategory = async (categoryId: string): Promise<void> =>
    coreClient.delete(`categories/${categoryId}`)

export const updateCategoryMainHighlight = async (categoryId: string, mainHighlightId: string): Promise<Category> =>
    coreClient.patch<Category>(`categories/${categoryId}`,
        {
            mainHighlight: {
                id: mainHighlightId
            }
        }
    ).then(extractData)

export const createCategoryHighlight = async (categoryId: string, photoId: string): Promise<Highlight> =>
    coreClient.post<Highlight>(`categories/${categoryId}/highlights`,
        {
            photo: {
                id: photoId
            }
        }
    ).then(extractData)

export const removeCategoryHighlight = async (categoryId: string, highlightId: string): Promise<void> =>
    coreClient.delete(`categories/${categoryId}/highlights/${highlightId}`)

export const listConfigurationEntries = async (): Promise<AppConfiguration> =>
    coreClient.get<AppConfiguration>("configuration")
        .then(extractData)

export const replaceConfigurationEntry = async (key: string, value: unknown): Promise<AppConfiguration> =>
    coreClient.put<AppConfiguration>(`configuration/${key}`, value).then(extractData)

export const replaceFitness = async (timestamp: number, steps: number, seconds: number, distance: number, overwrite: boolean = false): Promise<Fitness> =>
    coreClient.put<Fitness>(createQueryPath(`fitness/${timestamp}`,
        {
            overwrite
        }
    ),
        {
            steps,
            seconds,
            distance
        }
    ).then(extractData)

export const getCoordinates = async (address: string): Promise<Location> =>
    coreClient.get<Location>(createQueryPath("coordinates",
        {
            address
        }
    )).then(extractData)

export const getAddress = async (latitude: number, longitude: number): Promise<Address> =>
    coreClient.get<Address>(createQueryPath("address",
        {
            latitude,
            longitude
        }
    )).then(extractData)

export const createEvent = async (name: string, args?: Record<string, unknown>): Promise<void> =>
    coreClient.post("events",
        {
            name,
            args
        }
    )

export const createCandidatePlace = async (name: string, address: string): Promise<Place> =>
    coreClient.post<Place>(createQueryPath("places",
        {
            type: SpecialPlaceType.Candidate,
            address
        }
    ),
        {
            name
        }
    ).then(extractData)

export const createPermanentPlace = async (name: string, address: string): Promise<Place> =>
    coreClient.post<Place>(createQueryPath("places",
        {
            type: SpecialPlaceType.Permanent,
            address
        }
    ),
        {
            name: name
        }
    ).then(extractData)

export const listRegularPlaces = async ({ tripId, categoryId, labelId, year, albumId, photoId, minStart, maxEnd, maxQuality, nearbyPlaces, limit, include, sort }:
    { tripId?: string, categoryId?: string, labelId?: string, year?: number, albumId?: string, photoId?: string, minStart?: number, maxEnd?: number, maxQuality?: number, nearbyPlaces?: number, limit?: number, include?: PlaceIncludedEntity[], sort?: PlaceSortingStrategy } = {}): Promise<Place[]> =>
    coreClient.get<Place[]>(createQueryPath("places",
        {
            type: PlaceType.Regular,
            tripId,
            categoryId,
            labelId,
            year,
            albumId,
            photoId,
            minStart,
            maxEnd,
            maxQuality,
            nearbyPlaces,
            limit,
            include: include?.join(","),
            sort
        }
    )).then(extractData)

export const listCandidatePlaces = async ({ tripId, categoryId, labelId, nearbyPlaces, limit, include, sort }:
    { tripId?: string, categoryId?: string, labelId?: string, nearbyPlaces?: number, limit?: number, include?: PlaceIncludedEntity[], sort?: PlaceSortingStrategy } = {}): Promise<Place[]> =>
    coreClient.get<Place[]>(createQueryPath("places",
        {
            type: PlaceType.Candidate,
            tripId,
            categoryId,
            labelId,
            nearbyPlaces,
            limit,
            include: include?.join(","),
            sort
        }
    )).then(extractData)

export const getPlace = async (placeId: string, nearbyPlaces?: number): Promise<Place> =>
    coreClient.get<Place>(createQueryPath(`places/${placeId}`,
        {
            nearbyPlaces
        }
    )).then(extractData)

export const updatePlaceName = async (placeId: string, name: string): Promise<Place> =>
    coreClient.patch<Place>(`places/${placeId}`,
        {
            name
        }
    ).then(extractData)

export const updatePlaceCountry = async (placeId: string, country: string): Promise<Place> =>
    coreClient.patch<Place>(`places/${placeId}`,
        {
            country
        }
    ).then(extractData)

export const updatePlaceLocation = async (placeId: string, latitude: number, longitude: number): Promise<Place> =>
    coreClient.patch<Place>(`places/${placeId}`,
        {
            latitude,
            longitude
        }
    ).then(extractData)

export const updatePlaceMainHighlight = async (placeId: string, mainHighlightId: string): Promise<Place> =>
    coreClient.patch<Place>(`places/${placeId}`,
        {
            mainHighlight: {
                id: mainHighlightId
            }
        }
    ).then(extractData)

export const updatePlaceExcerpt = async (placeId: string, excerpt: string | null): Promise<Place> =>
    coreClient.patch<Place>(`places/${placeId}`,
        {
            excerpt
        }
    ).then(extractData)

export const removeCandidatePlace = async (placeId: string): Promise<void> =>
    coreClient.delete(`places/${placeId}?type=${SpecialPlaceType.Candidate}`)

export const removePermanentPlace = async (placeId: string): Promise<void> =>
    coreClient.delete(`places/${placeId}?type=${SpecialPlaceType.Permanent}`)

export const removeRegularPlace = async (placeId: string): Promise<void> =>
    coreClient.delete(`places/${placeId}`)

export const createPlaceAlbum = async (placeId: string, timestamp: number): Promise<Album> =>
    coreClient.post<Album>(`places/${placeId}/albums?timestamp=${timestamp}`)
        .then(extractData)

export const refreshPlaceAlbum = async (placeId: string, albumId: string, { mainPhotoPosition, batchId }: { mainPhotoPosition?: number, batchId?: string } = {}): Promise<Album> =>
    coreClient.post<Album>(createQueryPath(`places/${placeId}/albums/${albumId}/refresh`,
        {
            mainPhotoPosition,
            batchId
        }
    )).then(extractData)

export const updatePlaceAlbumsReviewed = async (placeId: string, albumId: string): Promise<Album> =>
    coreClient.patch<Album>(`places/${placeId}/albums/${albumId}`,
        {
            reviewed: true
        }
    ).then(extractData)

export const createPlaceAlbumPhoto = async (placeId: string, albumId: string, fileName: string, data: string, replacedPhotoId: string | undefined = undefined): Promise<PendingPhoto> =>
    coreClient.post<PendingPhoto>(`places/${placeId}/albums/${albumId}/photos`,
        {
            fileName,
            data,
            replacedPhotoId
        }
    ).then(extractData)

export const listPlaceAlbumPhotos = async (placeId: string, albumId: string): Promise<Photo[]> =>
    coreClient.get<Photo[]>(`places/${placeId}/albums/${albumId}/photos`)
        .then(extractData)

export const createPlaceHighlight = async (placeId: string, photoId: string, tier?: HighlightTier): Promise<Highlight> =>
    coreClient.post<Highlight>(`places/${placeId}/highlights`,
        {
            photo: {
                id: photoId
            },
            tier
        }
    ).then(extractData)

export const removePlaceHighlight = async (placeId: string, highlightId: string): Promise<void> =>
    coreClient.delete(`places/${placeId}/highlights/${highlightId}`)

export const listDataConsistencyIssues = async (): Promise<DataConsistencyIssue[]> =>
    coreClient.get<DataConsistencyIssue[]>("inconsistencies")
        .then(extractData)

export const listStatistics = async (): Promise<Statistics[]> =>
    coreClient.get<Statistics[]>("statistics")
        .then(extractData)

export const listLifestyleEvents = async ({ type, from, to }: { type?: LifestyleEventType, from?: number, to?: number } = {}): Promise<LifestyleEvent[]> =>
    coreClient.get<LifestyleEvent[]>(createQueryPath("lifestyle", { type, from, to }))
        .then(extractData)

export const getLifestyleEvent = async (eventId: string): Promise<LifestyleEvent> =>
    coreClient.get<LifestyleEvent>(`lifestyle/${eventId}`)
        .then(extractData)

export const createLifestyleEvent = async (type: LifestyleEventType, content: string, timestamp: number, calories?: number): Promise<LifestyleEvent> =>
    coreClient.post<LifestyleEvent>("lifestyle", { type, content, timestamp, calories })
        .then(extractData)

export const updateLifestyleEventContent = async (eventId: string, content: string): Promise<LifestyleEvent> =>
    coreClient.patch<LifestyleEvent>(`lifestyle/${eventId}`, { content })
        .then(extractData)

export const removeLifestyleEvent = async (eventId: string): Promise<void> =>
    coreClient.delete(`lifestyle/${eventId}`)

export const createSubscription = async (description: string, value: number, currency: ExpenseCurrency, expiration: number): Promise<Subscription> =>
    coreClient.post<Subscription>("subscriptions",
        {
            description,
            value,
            currency,
            expiration
        }
    ).then(extractData)

export const listSubscriptions = async (): Promise<Subscription[]> =>
    coreClient.get<Subscription[]>("subscriptions")
        .then(extractData)

export const getSubscription = async (subscriptionId: string): Promise<Subscription> =>
    coreClient.get<Subscription>(`subscriptions/${subscriptionId}`)
        .then(extractData)

export const removeSubscription = async (subscriptionId: string): Promise<void> =>
    coreClient.delete(`subscriptions/${subscriptionId}`)

export const createTimeTrackingEvent = async (type: TimeTrackingEventType, hours: number, description: string, timestamp: number): Promise<TimeTrackingEvent> =>
    coreClient.post<TimeTrackingEvent>("tracker",
        {
            type,
            hours,
            description,
            timestamp
        }
    ).then(extractData)

export const listTimeTrackingEvents = async ({ type }: { type?: TimeTrackingEventType } = {}): Promise<TimeTrackingEvent[]> =>
    coreClient.get<TimeTrackingEvent[]>(createQueryPath("tracker",
        {
            type
        }
    )).then(extractData)

export const removeTimeTrackingEvent = async (eventId: string): Promise<void> =>
    coreClient.delete(`tracker/${eventId}`)

export const listRegularTrips = async ({ year, include }: { year?: number, include?: TripIncludedEntity[] } = {}): Promise<Trip[]> =>
    coreClient.get<Trip[]>(createQueryPath("trips",
        {
            type: TripType.Regular,
            year,
            include: include?.join(",")
        }
    )).then(extractData)

export const listCandidateTrips = async ({ include }: { include?: TripIncludedEntity[] } = {}): Promise<Trip[]> =>
    coreClient.get<Trip[]>(createQueryPath("trips",
        {
            type: TripType.Candidate,
            include: include?.join(",")
        }
    )).then(extractData)


export const getTrip = async (tripId: string): Promise<Trip> =>
    coreClient.get<Trip>(`trips/${tripId}`)
        .then(extractData)

export const updateTripName = async (tripId: string, name: string): Promise<Trip> =>
    coreClient.patch<Trip>(`trips/${tripId}`,
        {
            name
        }
    ).then(extractData)

export const updateTripStart = async (tripId: string, start: number): Promise<Trip> =>
    coreClient.patch<Trip>(`trips/${tripId}`,
        {
            start
        }
    ).then(extractData)

export const updateTripMainHighlight = async (tripId: string, mainHighlightId: string): Promise<Trip> =>
    coreClient.patch<Trip>(`trips/${tripId}`,
        {
            mainHighlight: {
                id: mainHighlightId
            }
        }
    ).then(extractData)

export const replaceTrip = async (tripId: string, candidateTripId: string): Promise<Trip> =>
    coreClient.put<Trip>(`trips/${tripId}`,
        {
            id: candidateTripId
        }
    ).then(extractData)

export const removeTrip = async (tripId: string): Promise<void> =>
    coreClient.delete(`trips/${tripId}`)

export const createTripExpense = async (tripId: string, type: ExpenseType, description: string, value: number, currency: ExpenseCurrency, subscriptionId?: string): Promise<Expense> =>
    coreClient.post<Expense>(`trips/${tripId}/expenses`,
        {
            type,
            description,
            value,
            currency,
            subscription: {
                id: subscriptionId
            }
        }
    ).then(extractData)

export const updateTripExpenseDescription = async (tripId: string, expenseId: string, description: string): Promise<Expense> =>
    coreClient.patch<Expense>(`trips/${tripId}/expenses/${expenseId}`,
        {
            description
        }
    ).then(extractData)

export const updateTripExpenseValue = async (tripId: string, expenseId: string, value: number, currency: ExpenseCurrency): Promise<Expense> =>
    coreClient.patch<Expense>(`trips/${tripId}/expenses/${expenseId}`,
        {
            value,
            currency
        }
    ).then(extractData)

export const removeTripExpense = async (tripId: string, expenseId: string): Promise<void> =>
    coreClient.delete(`trips/${tripId}/expenses/${expenseId}`)

export const createTripExpenseDebtor = async (tripId: string, expenseId: string, userId: string): Promise<Expense> =>
    coreClient.post<Expense>(`trips/${tripId}/expenses/${expenseId}/debtors`,
        {
            userId
        }
    ).then(extractData)

export const removeTripExpenseDebtor = async (tripId: string, expenseId: string, userId: string): Promise<void> =>
    coreClient.delete(`trips/${tripId}/expenses/${expenseId}/debtors/${userId}`)

export const logFlight = async (flight: string, from: string, to: string, scheduledDeparture: number,
    scheduledArrival?: number, actualDeparture?: number, actualArrival?: number, fromCode?: string, toCode?: string, aircraft?: string, registration?: string): Promise<Flight> =>
    coreClient.post<Flight>("flights?type=" + FlightType.Logged,
        {
            flight,
            aircraft,
            registration,
            from: {
                name: from,
                code: fromCode
            },
            to: {
                name: to,
                code: toCode
            },
            scheduledDeparture,
            actualDeparture,
            scheduledArrival,
            actualArrival
        }
    ).then(extractData)

export const createScheduledFlight = async (flight: string, from: string, to: string, scheduledDeparture: number, scheduledArrival: number): Promise<Flight> =>
    coreClient.post<Flight>("flights?type=" + FlightType.Scheduled,
        {
            flight,
            from: {
                name: from
            },
            to: {
                name: to
            },
            scheduledDeparture,
            scheduledArrival
        }
    ).then(extractData)

export const createWatchedFlight = async (flight: string, from: string, to: string, scheduledDeparture: number, scheduledArrival: number): Promise<Flight> =>
    coreClient.post<Flight>("flights?type=" + FlightType.Watched,
        {
            flight,
            from: {
                name: from
            },
            to: {
                name: to
            },
            scheduledDeparture,
            scheduledArrival
        }
    ).then(extractData)

export const createTripHighlight = async (tripId: string, photoId: string, tier?: HighlightTier): Promise<Highlight> =>
    coreClient.post<Highlight>(`trips/${tripId}/highlights`,
        {
            photo: {
                id: photoId
            },
            tier
        }
    ).then(extractData)

export const removeTripHighlight = async (tripId: string, highlightId: string): Promise<void> =>
    coreClient.delete(`trips/${tripId}/highlights/${highlightId}`)

export const createPlaceNote = async (placeId: string, content: string): Promise<Note> =>
    coreClient.post<Note>(`places/${placeId}/notes`,
        {
            content
        }
    ).then(extractData)

export const updatePlaceNoteContent = async (placeId: string, noteId: string, content: string): Promise<Note> =>
    coreClient.patch<Note>(`places/${placeId}/notes/${noteId}`,
        {
            content
        }
    ).then(extractData)

export const removePlaceNote = async (placeId: string, noteId: string): Promise<void> =>
    coreClient.delete(`places/${placeId}/notes/${noteId}`)

export const createTripTask = async (tripId: string, title: string, priority: TaskPriority, deadline: number, notificationInterval?: number, description?: string): Promise<Task> =>
    coreClient.post<Task>(`trips/${tripId}/tasks`,
        {
            title,
            description,
            priority,
            notificationInterval,
            deadline
        }
    ).then(extractData)

export const updateTripTaskTitle = async (tripId: string, taskId: string, title: string, description?: string): Promise<Task> =>
    coreClient.patch<Task>(`trips/${tripId}/tasks/${taskId}`,
        {
            title,
            description
        }
    ).then(extractData)

export const updateTripTaskPriority = async (tripId: string, taskId: string, priority: TaskPriority): Promise<Task> =>
    coreClient.patch<Task>(`trips/${tripId}/tasks/${taskId}`,
        {
            priority
        }
    ).then(extractData)

export const removeTripTask = async (tripId: string, taskId: string): Promise<void> =>
    coreClient.delete(`trips/${tripId}/tasks/${taskId}`)

export const createTripNote = async (tripId: string, content: string): Promise<Note> =>
    coreClient.post<Note>(`trips/${tripId}/notes`,
        {
            content
        }
    ).then(extractData)

export const updateTripNoteContent = async (tripId: string, noteId: string, content: string): Promise<Note> =>
    coreClient.patch<Note>(`trips/${tripId}/notes/${noteId}`,
        {
            content
        }
    ).then(extractData)

export const removeTripNote = async (tripId: string, noteId: string): Promise<void> =>
    coreClient.delete(`trips/${tripId}/notes/${noteId}`)

export const createPlaceLabel = async (placeId: string, name: string): Promise<Label> =>
    coreClient.post<Label>(`places/${placeId}/labels`,
        {
            name
        }
    ).then(extractData)

export const removePlaceLabel = async (placeId: string, labelId: string): Promise<void> =>
    coreClient.delete(`places/${placeId}/labels/${labelId}`)

export const createAirlineCode = async (airlineId: string, code: string): Promise<Airline> =>
    coreClient.post<Airline>(`airlines/${airlineId}/codes`,
        {
            code
        }
    ).then(extractData)

export const removeAirlineCode = async (airlineId: string, code: string): Promise<void> =>
    coreClient.delete(`airlines/${airlineId}/codes/${code}`)

export const createAirline = async (name: string, { logo }: { logo?: string } = {}): Promise<Airline> =>
    coreClient.post<Airline>("airlines",
        {
            name,
            logo
        }
    ).then(extractData)

export const listAirlines = async (): Promise<Airline[]> =>
    coreClient.get<Airline[]>("airlines")
        .then(extractData)

export const getAirline = async (airlineId: string): Promise<Airline> =>
    coreClient.get<Airline>(`airlines/${airlineId}`)
        .then(extractData)

export const removeAirline = async (airlineId: string): Promise<void> =>
    coreClient.delete(`airlines/${airlineId}`)

export const updateAirlineName = async (airlineId: string, name: string): Promise<Airline> =>
    coreClient.patch<Airline>(`airlines/${airlineId}`,
        {
            name
        }
    ).then(extractData)

export const updateAirlineLogo = async (airlineId: string, logo: string): Promise<Airline> =>
    coreClient.patch<Airline>(`airlines/${airlineId}`,
        {
            logo
        }
    ).then(extractData)

export const listYears = async ({ include }: { include?: YearIncludedEntity[] } = {}): Promise<Year[]> =>
    coreClient.get<Year[]>(createQueryPath("years",
        {
            include: include?.join(",")
        }
    )).then(extractData)

export const getYear = async (year: number): Promise<Year> =>
    coreClient.get<Year>(`years/${year}`)
        .then(extractData)

export const updateYearMainHighlight = async (year: number, mainHighlightId: string): Promise<Year> =>
    coreClient.patch<Year>(`years/${year}`,
        {
            mainHighlight: {
                id: mainHighlightId
            }
        }
    ).then(extractData)

export const createYearHighlight = async (year: number, photoId: string, tier?: HighlightTier): Promise<Highlight> =>
    coreClient.post<Highlight>(`years/${year}/highlights`,
        {
            photo: {
                id: photoId
            },
            tier
        }
    ).then(extractData)

export const removeYearHighlight = async (year: number, highlightId: string): Promise<void> =>
    coreClient.delete(`years/${year}/highlights/${highlightId}`)


export const createGenerativeContent = async (
    prompt: string,
    conversationId?: string,
    environment?: Record<string, unknown>,
    requestedHighlightsCount?: number
): Promise<ChatResponse> =>
    coreClient.post<ChatResponse>("generativecontent",
        {
            prompt,
            conversationId,
            environment,
            requestedHighlightsCount
        }
    ).then(extractData)

const getCoreBaseUrl = (): string | undefined => {
    if (IS_SERVER && process.env.CORE_HOST && process.env.CORE_PORT) {
        return `http://${process.env.CORE_HOST}:${process.env.CORE_PORT}`
    }

    return getEnv("CORE_BASE_URL")
}

const coreClient: AxiosInstance = axios.create({
    baseURL: getCoreBaseUrl(),
    headers: {
        "Content-Type": "application/json",
        "Request-Origin": getEnv("APP_NAME")
    }
})

declare module "axios" {
    interface AxiosRequestConfig {
        accessTokenRefreshed?: boolean
        retryCount?: number
    }
}

const MAX_RETRIES = 2
const RETRY_DELAY_MILLISECONDS = 200
const RETRYABLE_STATUSES = [502, 503, 504]
const RETRYABLE_ERROR_CODES = ["ECONNRESET", "ECONNREFUSED", "ETIMEDOUT"]

const isRetryable = (error: AxiosError): boolean =>
    error.config?.method?.toLowerCase() === "get" && (error.response
        ? RETRYABLE_STATUSES.includes(error.response.status)
        : RETRYABLE_ERROR_CODES.includes(error.code ?? ""))

coreClient.interceptors.request.use(config => {
    const accessToken = getAuthAccessToken()
    if (accessToken) {
        config.headers.set("Authorization", `Bearer ${accessToken}`)
    }

    const transactionId = IS_SERVER ? getTransactionId() : undefined
    if (transactionId) {
        config.headers.set("Transaction-Id", transactionId)
    }

    // On the server, language comes from AsyncLocalStorage (LanguageHolder).
    // On the client, it is read from <html lang> which is set by root.tsx from the loader.
    const language = IS_SERVER ? getLanguage() : (typeof document !== "undefined" ? document.documentElement.lang : undefined)
    if (language) {
        config.headers.set("Accept-Language", language)
    }

    return config
})

coreClient.interceptors.response.use(undefined, async (error: unknown) => {
    if (IS_SERVER) {
        if (axios.isAxiosError(error)) {
            const retryCount = error.config?.retryCount ?? 0
            if (error.config && isRetryable(error) && retryCount < MAX_RETRIES) {
                await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MILLISECONDS * (retryCount + 1)))
                return coreClient.request({ ...error.config, retryCount: retryCount + 1 })
            }

            logCoreError(error)
        }

        throw error
    }

    if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config || error.config.accessTokenRefreshed) {
        throw error
    }

    const accessToken = await refreshAuthAccessToken().catch(() => undefined)
    if (!accessToken) {
        throw error
    }

    return coreClient.request({ ...error.config, accessTokenRefreshed: true })
})

const createQueryPath = (path: string, params: Record<string, string | number | boolean | undefined>): string => {
    const entries = Object.entries(params).filter(([_, v]) => v !== undefined).map(([k, v]) => [k, String(v)])
    const queryString = entries.length ? `?${new URLSearchParams(entries)}` : ""

    return path + queryString
}

const extractData = <T>(response: AxiosResponse<T>): T => response.data
