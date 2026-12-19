import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { toast, Toaster } from "sonner"

import { useEvents } from "../hooks/useEvents.ts"
import { useFormatters } from "../hooks/useFormatters.ts"
import { EventType } from "../types/EventType.ts"
import { formatTimestamp, getTimezoneOrDefault } from "../utils/timeUtils.ts"

export default function AppNotifications() {
    const { t } = useTranslation()
    const { formatNewProblems } = useFormatters()

    const { events: newDataConsistencyIssuesDetectedEvents } = useEvents(EventType.NewDataConsistencyIssuesDetected)
    useEffect(() => {
        (newDataConsistencyIssuesDetectedEvents ?? []).forEach(event => {
            event.markAsRead()

            toast.success(t("notification.newDataConsistencyIssuesDetected.message", { formattedProblems: formatNewProblems(event.args.count) }))
        })
    }, [newDataConsistencyIssuesDetectedEvents])

    const { events: taskDeadlineReachedEvents } = useEvents(EventType.TaskDeadlineReached)
    useEffect(() => {
        (taskDeadlineReachedEvents ?? []).forEach(event => {
            event.markAsRead()

            toast.success(event.args.task)
        })
    }, [taskDeadlineReachedEvents])

    const { events: voucherExpiringEvents } = useEvents(EventType.VoucherExpiring)
    useEffect(() => {
        (voucherExpiringEvents ?? []).forEach(event => {
            event.markAsRead()

            toast.success(t("notification.voucherExpiring.message", { issuer: event.args.issuer, value: event.args.value, currency: event.args.currency, formattedExpiration: formatTimestamp(event.args.expiration, t("general.format.date.year.included"), getTimezoneOrDefault()) }))
        })
    }, [voucherExpiringEvents])

    const { events: subscriptionExpiringEvents } = useEvents(EventType.SubscriptionExpiring)
    useEffect(() => {
        (subscriptionExpiringEvents ?? []).forEach(event => {
            event.markAsRead()

            toast.success(t("notification.subscriptionExpiring.message", { description: event.args.description, formattedExpiration: formatTimestamp(event.args.expiration, t("general.format.date.year.included"), getTimezoneOrDefault()) }))
        })
    }, [subscriptionExpiringEvents])

    const { events: documentExpiringEvents } = useEvents(EventType.DocumentExpiring)
    useEffect(() => {
        (documentExpiringEvents ?? []).forEach(event => {
            event.markAsRead()

            toast.success(t("notification.documentExpiring.message", { name: event.args.name, formattedExpiration: formatTimestamp(event.args.expiration, t("general.format.date.year.included"), getTimezoneOrDefault()) }))
        })
    }, [documentExpiringEvents])

    const { events: photosBackedUpEvents } = useEvents(EventType.PhotosBackedUp)
    useEffect(() => {
        (photosBackedUpEvents ?? []).forEach(event => {
            event.markAsRead()

            toast.success(t("notification.photosBackedUp.message", { formattedPhotos: t("general.unit.photo", { count: event.args.count }) }))
        })
    }, [photosBackedUpEvents])

    const { events: flightLoggedEvents } = useEvents(EventType.FlightLogged)
    useEffect(() => {
        (flightLoggedEvents ?? []).forEach(event => {
            event.markAsRead()

            toast.success(t("notification.flightLogged.message", { flight: event.args.flight, airport: event.args.to, formattedLocalTime: formatTimestamp(event.args.actualArrival, t("general.format.time"), getTimezoneOrDefault()) }))
        })
    }, [flightLoggedEvents])

    const { events: processingStartedEvents } = useEvents(EventType.ProcessingStarted)
    useEffect(() => {
        (processingStartedEvents ?? []).forEach(event => {
            event.markAsRead()

            if (event.name === EventType.PhotosUploadingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingStarted.photosUploadingTriggered.message", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoReplacingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingStarted.photoReplacingTriggered.message", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoFlagged && event.args.sendNotification) {
                toast.success(t("notification.processingStarted.photoFlagged.message", { albumName: event.args.albumName }))
            }
        })
    }, [processingStartedEvents])

    const { events: processingEndedEvents } = useEvents(EventType.ProcessingEnded)
    useEffect(() => {
        (processingEndedEvents ?? []).forEach(event => {
            event.markAsRead()

            if (event.name === EventType.PhotosUploadingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingEnded.photosUploadingTriggered.toast", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoReplacingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingEnded.photoReplacingTriggered.toast", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoFlagged && event.args.sendNotification) {
                toast.success(t("notification.processingEnded.photoFlagged.message", { albumName: event.args.albumName }))
            }
        })
    }, [processingEndedEvents])

    const { events: processingFailedEvents } = useEvents(EventType.ProcessingFailed)
    useEffect(() => {
        (processingFailedEvents ?? []).forEach(event => {
            event.markAsRead()

            if (event.name === EventType.PhotosUploadingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingFailed.photosUploadingTriggered.message", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoReplacingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingFailed.photoReplacingTriggered.message", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoFlagged && event.args.sendNotification) {
                toast.success(t("notification.processingFailed.photoFlagged.message", { albumName: event.args.albumName }))
            }
        })
    }, [processingFailedEvents])

    return (
        <Toaster
            position="top-center"
            offset={96} />
    )
}
