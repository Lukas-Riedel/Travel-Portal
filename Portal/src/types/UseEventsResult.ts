import type { Photo } from "./CoreSwaggerTypes.ts"
import type { Event } from "./Event.ts"
import type { EventType } from "./EventType.ts"

export interface UseEventsResult<T extends EventType = EventType> {
    events: Extract<Event, { name: T }>[] | null
    publishPhotosUploadingTriggeredEvent: (agentId: string, placeId: string, placeName: string, path: string, sendNotification: boolean, replaceExisting: boolean, albumId?: string, timestamp?: number, mainPhotoPosition?: number) => Promise<void>
    publishPhotoReplacingTriggeredEvent: (agentId: string, placeId: string, albumId: string, placeName: string, replacedPhotoId: string, path: string, sendNotification?: boolean) => Promise<void>
    publishPhotoFlaggedEvent: (agentId: string, albumName: string, photo: Photo, sendNotification: boolean) => Promise<void>
    publishFolderSynchronizationRequestedEvent: (agentId: string, path: string, expiration: number) => Promise<void>
    publishAllAlbumsInvalidatedEvent: () => Promise<void>
}
