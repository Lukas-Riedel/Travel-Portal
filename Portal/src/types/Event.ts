import type { Photo } from "./CoreSwaggerTypes.ts"
import type { EventType } from "./EventType.ts"

interface EventBase {
    markAsRead: () => void
}

interface PhotosUploadingTriggeredEvent extends EventBase {
    name: EventType.PhotosUploadingTriggered
    args: { agentId: string; placeId: string; placeName: string; path: string; sendNotification: boolean; albumId?: string; timestamp?: number; mainPhotoPosition?: number; replaceExisting: boolean; result?: string }
}

interface PhotoReplacingTriggeredEvent extends EventBase {
    name: EventType.PhotoReplacingTriggered
    args: { agentId: string; placeId: string; albumId: string; placeName: string; replacedPhotoId: string; path: string; sendNotification?: boolean }
}

interface PhotoFlaggedEvent extends EventBase {
    name: EventType.PhotoFlagged
    args: { agentId: string; albumName: string; photo: Photo; sendNotification: boolean }
}

interface NewDataConsistencyIssuesDetectedEvent extends EventBase {
    name: EventType.NewDataConsistencyIssuesDetected
    args: { count: number }
}

interface TaskDeadlineReachedEvent extends EventBase {
    name: EventType.TaskDeadlineReached
    args: { title?: string; task: string; url?: string }
}

interface VoucherExpiringEvent extends EventBase {
    name: EventType.VoucherExpiring
    args: { issuer: string; value: number; currency: string; expiration: number }
}

interface SubscriptionExpiringEvent extends EventBase {
    name: EventType.SubscriptionExpiring
    args: { description: string; expiration: number }
}

interface ExpenseDebtCreatedEvent extends EventBase {
    name: EventType.ExpenseDebtCreated
    args: { description: string; value: number; currency: string }
}

interface DocumentExpiringEvent extends EventBase {
    name: EventType.DocumentExpiring
    args: { name: string; expiration: number }
}

interface PhotosBackedUpEvent extends EventBase {
    name: EventType.PhotosBackedUp
    args: { count: number }
}

interface FlightLoggedEvent extends EventBase {
    name: EventType.FlightLogged
    args: { flight: string; to: string; actualArrival: number }
}

interface AllAlbumsInvalidatedEvent extends EventBase {
    name: EventType.AllAlbumsInvalidated
    args: Record<string, never>
}

interface FolderSynchronizationRequestedEvent extends EventBase {
    name: EventType.FolderSynchronizationRequested
    args: Record<string, never>
}

type ProcessedEvent = PhotosUploadingTriggeredEvent | PhotoReplacingTriggeredEvent | PhotoFlaggedEvent

interface ProcessingEvent<T extends EventType.ProcessingStarted | EventType.ProcessingEnded | EventType.ProcessingFailed> extends EventBase {
    name: T
    args: { [E in ProcessedEvent as E["name"]]: { name: E["name"]; args: E["args"] } }[ProcessedEvent["name"]]
}

export type Event =
    | PhotosUploadingTriggeredEvent
    | PhotoReplacingTriggeredEvent
    | PhotoFlaggedEvent
    | ProcessingEvent<EventType.ProcessingStarted>
    | ProcessingEvent<EventType.ProcessingEnded>
    | ProcessingEvent<EventType.ProcessingFailed>
    | NewDataConsistencyIssuesDetectedEvent
    | TaskDeadlineReachedEvent
    | VoucherExpiringEvent
    | SubscriptionExpiringEvent
    | ExpenseDebtCreatedEvent
    | DocumentExpiringEvent
    | PhotosBackedUpEvent
    | FlightLoggedEvent
    | AllAlbumsInvalidatedEvent
    | FolderSynchronizationRequestedEvent
