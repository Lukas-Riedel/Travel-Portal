import { precacheAndRoute } from "workbox-precaching"
precacheAndRoute(self.__WB_MANIFEST || [])

import { format } from "date-fns"
import { formatInTimeZone } from "date-fns-tz"
import { initializeApp } from "firebase/app"
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw"
import { createInstance } from "i18next"

self.addEventListener("install", _ => {
    self.skipWaiting()
})

self.addEventListener("activate", _ => {
    self.clients.claim()
})

const firebaseConfig = {
    apiKey: __FIREBASE_API_KEY__,
    authDomain: __FIREBASE_AUTH_DOMAIN__,
    projectId: __FIREBASE_PROJECT_ID__,
    storageBucket: __FIREBASE_STORAGE_BUCKET__,
    messagingSenderId: __FIREBASE_MESSAGING_SENDER_ID__,
    appId: __FIREBASE_APP_ID__,
    measurementId: __FIREBASE_MEASUREMENT_ID__,
}

const portalBaseUrl = __PORTAL_BASE_URL__

const app = initializeApp(firebaseConfig)
const messaging = getMessaging(app)

const isWindows = /windows/i.test(navigator.userAgent)
const icon = isWindows ? "icon-192.png" : "icon-1.png"

const notificationModules = import.meta.glob("./locales/*/common.json", { eager: true, import: "notification" })
const generalModules = import.meta.glob("./locales/*/common.json", { eager: true, import: "general" })
const resources = Object.fromEntries(
    Object.entries(notificationModules).map(([path, notification]) => [path.split("/")[2], { common: { notification, general: generalModules[path] } }])
)

const defaultLanguage = self.env?.DEFAULT_LANGUAGE
const i18n = createInstance()
i18n.init({
    resources,
    lng: [self.env?.LANGUAGE, defaultLanguage, ...Object.keys(resources)].find(language => language in resources),
    fallbackLng: defaultLanguage ? [defaultLanguage] : Object.keys(resources),
    ns: ["common"],
    defaultNS: "common",
    initAsync: false,
    interpolation: {
        escapeValue: false
    }
})
const t = i18n.t.bind(i18n)

const formatExpiration = timestamp => format(new Date(timestamp * 1000), t("general.format.date.year.included"))

onBackgroundMessage(messaging, payload => {
    if (payload.data.event === "NewDataConsistencyIssuesDetected") {
        const args = JSON.parse(payload.data.args)

        self.registration.showNotification(t("notification.newDataConsistencyIssuesDetected.title"), {
            body: t("notification.newDataConsistencyIssuesDetected.message", { formattedProblems: t("general.unit.problem", { count: args.count }) }),
            icon,
            data: "/admin/issues"
        })
    }

    if (payload.data.event === "TaskDeadlineReached") {
        const args = JSON.parse(payload.data.args)

        self.registration.showNotification(args.title, {
            body: args.task ?? "",
            icon,
            data: args.tripId && `/trip/${args.tripId}`
        })
    }

    if (payload.data.event === "VoucherExpiring") {
        const args = JSON.parse(payload.data.args)

        self.registration.showNotification(t("notification.voucherExpiring.title"), {
            body: t("notification.voucherExpiring.message", { issuer: args.issuer, value: args.value, currency: args.currency, formattedExpiration: formatExpiration(args.expiration) }),
            icon,
            data: "/admin/vouchers"
        })
    }

    if (payload.data.event === "SubscriptionExpiring") {
        const args = JSON.parse(payload.data.args)

        self.registration.showNotification(t("notification.subscriptionExpiring.title"), {
            body: t("notification.subscriptionExpiring.message", { description: args.description, formattedExpiration: formatExpiration(args.expiration) }),
            icon,
            data: "/admin/subscriptions"
        })
    }

    if (payload.data.event === "ExpenseDebtCreated") {
        const args = JSON.parse(payload.data.args)

        self.registration.showNotification(t("notification.expenseDebtCreated.title"), {
            body: t("notification.expenseDebtCreated.message", { description: args.description, value: args.value, currency: args.currency }),
            icon,
            data: "/debt"
        })
    }

    if (payload.data.event === "DocumentExpiring") {
        const args = JSON.parse(payload.data.args)

        self.registration.showNotification(t("notification.documentExpiring.title"), {
            body: t("notification.documentExpiring.message", { name: args.name, formattedExpiration: formatExpiration(args.expiration) }),
            icon,
            data: "/admin/documents"
        })
    }

    if (payload.data.event === "PhotosBackedUp") {
        const args = JSON.parse(payload.data.args)

        self.registration.showNotification(t("notification.photosBackedUp.title"), {
            body: t("notification.photosBackedUp.message", { formattedPhotos: t("general.unit.photo", { count: args.count }) }),
            icon,
            data: "/"
        })
    }

    if (payload.data.event === "FlightLogged") {
        const args = JSON.parse(payload.data.args)
        const formattedLocalTime = formatInTimeZone(new Date(args.actualArrival * 1000), args.timezone, t("general.format.time"))

        self.registration.showNotification(t("notification.flightLogged.title"), {
            body: t("notification.flightLogged.message", { flight: args.flight, airport: args.to, formattedLocalTime }),
            icon,
            data: "https://www.flightradar24.com/data/flights/" + args.flight
        })
    }

    if (payload.data.event === "ProcessingEnded") {
        const wrappedEvent = JSON.parse(payload.data.args)

        if (wrappedEvent.name === "PhotosUploadingTriggered" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification(t("notification.processingEnded.photosUploadingTriggered.title"), {
                body: t("notification.processingEnded.photosUploadingTriggered.message", { placeName: wrappedEvent.args.placeName }),
                icon,
                image: wrappedEvent.args.result ? `${wrappedEvent.args.result}=w1024` : undefined,
                data: "/place/" + wrappedEvent.args.placeId
            })
        }
        else if (wrappedEvent.name === "PhotoReplacingTriggered" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification(t("notification.processingEnded.photoReplacingTriggered.title"), {
                body: t("notification.processingEnded.photoReplacingTriggered.message", { placeName: wrappedEvent.args.placeName }),
                icon,
                data: "/place/" + wrappedEvent.args.placeId
            })
        }
        else if (wrappedEvent.name === "PhotoFlagged" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification(t("notification.processingEnded.photoFlagged.title"), {
                body: t("notification.processingEnded.photoFlagged.message", { albumName: wrappedEvent.args.albumName }),
                icon,
                data: "/"
            })
        }
    }

    if (payload.data.event === "ProcessingFailed") {
        const wrappedEvent = JSON.parse(payload.data.args)

        if (wrappedEvent.name === "PhotosUploadingTriggered" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification(t("notification.processingFailed.photosUploadingTriggered.title"), {
                body: t("notification.processingFailed.photosUploadingTriggered.message", { placeName: wrappedEvent.args.placeName }),
                icon,
                data: "/place/" + wrappedEvent.args.placeId
            })
        }
        else if (wrappedEvent.name === "PhotoReplacingTriggered" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification(t("notification.processingFailed.photoReplacingTriggered.title"), {
                body: t("notification.processingFailed.photoReplacingTriggered.message", { placeName: wrappedEvent.args.placeName }),
                icon,
                data: "/place/" + wrappedEvent.args.placeId
            })
        }
        else if (wrappedEvent.name === "PhotoFlagged" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification(t("notification.processingFailed.photoFlagged.title"), {
                body: t("notification.processingFailed.photoFlagged.message", { albumName: wrappedEvent.args.albumName }),
                icon,
                data: "/"
            })
        }
    }
})

self.addEventListener("notificationclick", function (event) {
    event.notification.close()
    event.waitUntil(clients.openWindow(portalBaseUrl + event.notification.data))
})
