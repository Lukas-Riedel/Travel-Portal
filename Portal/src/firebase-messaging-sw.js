importScripts("/env.js")

import { precacheAndRoute } from "workbox-precaching"
precacheAndRoute(self.__WB_MANIFEST || [])

import { initializeApp } from "firebase/app"
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw"

self.addEventListener("install", _ => {
    self.skipWaiting()
})

self.addEventListener("activate", _ => {
    self.clients.claim()
})

const firebaseConfig = {
    apiKey: __VITE_FIREBASE_API_KEY__,
    authDomain: __VITE_FIREBASE_AUTH_DOMAIN__,
    projectId: __VITE_FIREBASE_PROJECT_ID__,
    storageBucket: __VITE_FIREBASE_STORAGE_BUCKET__,
    messagingSenderId: __VITE_FIREBASE_MESSAGING_SENDER_ID__,
    appId: __VITE_FIREBASE_APP_ID__,
    measurementId: __VITE_FIREBASE_MEASUREMENT_ID__,
}

const portalBaseUrl = __VITE_PORTAL_BASE_URL__

const app = initializeApp(firebaseConfig)
const messaging = getMessaging(app)

const isWindows = /windows/i.test(navigator.userAgent)
const icon = isWindows ? "icon-192.png" : "icon-1.png"

onBackgroundMessage(messaging, payload => {
    if (payload.data.event === "NewDataConsistencyIssuesDetected") {
        const args = JSON.parse(payload.data.args)

        self.registration.showNotification("Vyskytly se nové problémy", {
            body: "Hlášeno " + args.count + " nových problémů",
            icon,
            data: "/admin?tab=issues"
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
        const formattedExpiration = new Intl.DateTimeFormat(undefined, {
            day: "numeric",
            month: "numeric",
            year: "numeric"
        }).format(new Date(args.expiration * 1000))

        self.registration.showNotification("Blíží se expirace poukazu", {
            body: `Poukaz vydavatele ${args.issuer} o hodnotě ${args.value} ${args.currency} expiruje dne ${formattedExpiration}`,
            icon,
            data: "/admin?tab=vouchers"
        })
    }

    if (payload.data.event === "SubscriptionExpiring") {
        const args = JSON.parse(payload.data.args)
        const formattedExpiration = new Intl.DateTimeFormat(undefined, {
            day: "numeric",
            month: "numeric",
            year: "numeric"
        }).format(new Date(args.expiration * 1000))

        self.registration.showNotification("Blíží se expirace předplatného", {
            body: `${args.description} expiruje dne ${formattedExpiration}`,
            icon,
            data: "/admin?tab=subscriptions"
        })
    }

    if (payload.data.event === "DocumentExpiring") {
        const args = JSON.parse(payload.data.args)
        const formattedExpiration = new Intl.DateTimeFormat(undefined, {
            day: "numeric",
            month: "numeric",
            year: "numeric"
        }).format(new Date(args.expiration * 1000))

        self.registration.showNotification("Blíží se expirace dokumentu", {
            body: `${args.name} expiruje dne ${formattedExpiration}`,
            icon,
            data: "/admin?tab=documents"
        })
    }

    if (payload.data.event === "FlightLogged") {
        const args = JSON.parse(payload.data.args)
        const formattedActualArrival = new Intl.DateTimeFormat("cs-CZ", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
            timeZone: args.timezone
        }).format(new Date(args.actualArrival * 1000))

        self.registration.showNotification("Let přistál", {
            body: "Let " + args.flight + " přistál na letišti " + args.to + " v " + formattedActualArrival + " místního času",
            icon,
            data: "https://www.flightradar24.com/data/flights/" + args.flight
        })
    }

    if (payload.data.event === "ProcessingEnded") {
        const wrappedEvent = JSON.parse(payload.data.args)

        if (wrappedEvent.name === "PhotosUploadingTriggered" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification("Fotky byly nahrány", {
                body: "Místo " + wrappedEvent.args.placeName + " má nové fotky",
                icon,
                image: wrappedEvent.args.result ? `${wrappedEvent.args.result}=w1024` : undefined,
                data: "/place/" + wrappedEvent.args.placeId
            })
        }
        else if (wrappedEvent.name === "PhotoReplacingTriggered" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification("Fotka byla nahrazena", {
                body: "Místo " + wrappedEvent.args.placeName + " má novou fotku",
                icon,
                data: "/place/" + wrappedEvent.args.placeId
            })
        }
        else if (wrappedEvent.name === "PhotoFlagged" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification("Fotka byla označena", {
                body: "Fotka v albu " + wrappedEvent.args.albumName + " byla označena",
                icon,
                data: "/"
            })
        }
    }

    if (payload.data.event === "ProcessingFailed") {
        const wrappedEvent = JSON.parse(payload.data.args)

        if (wrappedEvent.name === "PhotosUploadingTriggered" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification("Fotky nebyly nahrány", {
                body: "Nahrávání fotek pro místo " + wrappedEvent.args.placeName + " se nezdařilo",
                icon,
                data: "/place/" + wrappedEvent.args.placeId
            })
        }
        else if (wrappedEvent.name === "PhotoReplacingTriggered" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification("Fotka nebyla nahrazena", {
                body: "Nahrazování fotky pro místo " + wrappedEvent.args.placeName + " se nezdařilo",
                icon,
                data: "/place/" + wrappedEvent.args.placeId
            })
        }
        else if (wrappedEvent.name === "PhotoFlagged" && wrappedEvent.args.sendNotification) {
            self.registration.showNotification("Fotka nebyla označena", {
                body: "Označení fotky v albu " + wrappedEvent.args.albumName + " se nezdařilo",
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
