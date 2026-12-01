import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { TailSpin } from "react-loader-spinner"
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom"
import { toast, Toaster } from "sonner"

import { useAuth } from "./contexts/AuthContext.tsx"
import { useEvents } from "./hooks/useEvents.ts"
import { useFormatters } from "./hooks/useFormatters.ts"
import MainLayout from "./layouts/MainLayout.tsx"
import AdminPage from "./pages/AdminPage.jsx"
import AirlinePage from "./pages/AirlinePage.jsx"
import AirportPage from "./pages/AirportPage.jsx"
import AlbumPage from "./pages/AlbumPage.jsx"
import CandidateCategoryPage from "./pages/CandidateCategoryPage.jsx"
import CandidateLabelPage from "./pages/CandidateLabelPage.jsx"
import CategoryHighlightsPage from "./pages/CategoryHighlightsPage.jsx"
import CategoryPage from "./pages/CategoryPage.jsx"
import ChatPage from "./pages/ChatPage.tsx"
import CountriesPage from "./pages/CountriesPage.jsx"
import FlightsPage from "./pages/FlightsPage.jsx"
import LabelHighlightsPage from "./pages/LabelHighlightsPage.jsx"
import LabelPage from "./pages/LabelPage.jsx"
import LifestylePage from "./pages/LifestylePage.tsx"
import PlaceHighlightsPage from "./pages/PlaceHighlightsPage.jsx"
import PlacePage from "./pages/PlacePage.jsx"
import PlansPage from "./pages/PlansPage.jsx"
import RecentPlacesPage from "./pages/RecentPlacesPage.jsx"
import StatisticsPage from "./pages/StatisticsPage.jsx"
import TrackerPage from "./pages/TrackerPage.jsx"
import TripHighlightsPage from "./pages/TripHighlightsPage.jsx"
import TripPage from "./pages/TripPage.jsx"
import YearHighlightsPage from "./pages/YearHighlightsPage.jsx"
import YearPage from "./pages/YearPage.jsx"
import YearsPage from "./pages/YearsPage.jsx"
import { UserRole } from "./types/CoreSwaggerTypes.ts"
import { EventType } from "./types/EventType.ts"
import { formatTimestamp } from "./utils/timeUtils.ts"

export default function App() {
    const { t } = useTranslation()
    const { formatNewProblems } = useFormatters()

    const { events: newDataConsistencyIssuesDetectedEvents } = useEvents(EventType.NewDataConsistencyIssuesDetected)
    useEffect(() => {
        (newDataConsistencyIssuesDetectedEvents ?? []).forEach(event => {
            event.markAsRead()

            toast.success(t("notification.newDataConsistencyIssuesDetected", { formattedProblems: formatNewProblems(event.args.count) }))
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

            toast.success(t("notification.voucherExpiring", { issuer: event.args.issuer, value: event.args.value, currency: event.args.currency, formattedExpiration: formatTimestamp(event.args.expiration, t("general.format.date.year.included")) }))
        })
    }, [voucherExpiringEvents])

    const { events: subscriptionExpiringEvents } = useEvents(EventType.SubscriptionExpiring)
    useEffect(() => {
        (subscriptionExpiringEvents ?? []).forEach(event => {
            event.markAsRead()

            toast.success(t("notification.subscriptionExpiring", { description: event.args.description, formattedExpiration: formatTimestamp(event.args.expiration, t("general.format.date.year.included")) }))
        })
    }, [subscriptionExpiringEvents])

    const { events: documentExpiringEvents } = useEvents(EventType.DocumentExpiring)
    useEffect(() => {
        (documentExpiringEvents ?? []).forEach(event => {
            event.markAsRead()

            toast.success(t("notification.documentExpiring", { name: event.args.name, formattedExpiration: formatTimestamp(event.args.expiration, t("general.format.date.year.included")) }))
        })
    }, [documentExpiringEvents])

    const { events: flightLoggedEvents } = useEvents(EventType.FlightLogged)
    useEffect(() => {
        (flightLoggedEvents ?? []).forEach(event => {
            event.markAsRead()

            toast.success(t("notification.flightLogged", { flight: event.args.flight, airport: event.args.to, formattedLocalTime: formatTimestamp(event.args.actualArrival, t("general.format.time")) }))
        })
    }, [flightLoggedEvents])

    const { events: processingStartedEvents } = useEvents(EventType.ProcessingStarted)
    useEffect(() => {
        (processingStartedEvents ?? []).forEach(event => {
            event.markAsRead()

            if (event.name === EventType.PhotosUploadingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingStarted.photosUploadingTriggered", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoReplacingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingStarted.photoReplacingTriggered", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoFlagged && event.args.sendNotification) {
                toast.success(t("notification.processingStarted.photoFlagged", { albumName: event.args.albumName }))
            }
        })
    }, [processingStartedEvents])

    const { events: processingEndedEvents } = useEvents(EventType.ProcessingEnded)
    useEffect(() => {
        (processingEndedEvents ?? []).forEach(event => {
            event.markAsRead()

            if (event.name === EventType.PhotosUploadingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingEnded.photosUploadingTriggered", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoReplacingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingEnded.photoReplacingTriggered", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoFlagged && event.args.sendNotification) {
                toast.success(t("notification.processingEnded.photoFlagged", { albumName: event.args.albumName }))
            }
        })
    }, [processingEndedEvents])

    const { events: processingFailedEvents } = useEvents(EventType.ProcessingFailed)
    useEffect(() => {
        (processingFailedEvents ?? []).forEach(event => {
            event.markAsRead()

            if (event.name === EventType.PhotosUploadingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingFailed.photosUploadingTriggered", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoReplacingTriggered && event.args.sendNotification) {
                toast.success(t("notification.processingFailed.photoReplacingTriggered", { placeName: event.args.placeName }))
            }
            else if (event.name === EventType.PhotoFlagged && event.args.sendNotification) {
                toast.success(t("notification.processingFailed.photoFlagged", { albumName: event.args.albumName }))
            }
        })
    }, [processingFailedEvents])

    return (
        <>
            <Toaster position="top-center" offset={96} />
            <BrowserRouter basename={"/"}>
                <AppContent />
            </BrowserRouter>
        </>
    )
}

function AppContent() {
    const { accessToken, hasRole } = useAuth()
    const { pathname } = useLocation()

    useEffect(() => {
        window.scrollTo(0, 0)
    }, [pathname])

    // TODO: Find a better rule for redirect to the admin page.
    // TODO: Path prefixes are duplicated in navigationUtils.ts - find a common place for them.
    return accessToken ? (
        <Routes>
            <Route path="/" element={<Navigate to={hasRole(UserRole.ConfigurationEdit) ? "/admin" : "/feed"} replace />} />
            <Route path="/feed" element={<MainLayout><RecentPlacesPage /></MainLayout>} />
            <Route path="/statistics" element={<MainLayout><StatisticsPage /></MainLayout>} />
            <Route path="/trip" element={<MainLayout><YearsPage /></MainLayout>} />
            <Route path="/trip/:tripId" element={<MainLayout><TripPage /></MainLayout>} />
            <Route path="/trip/:tripId/highlight" element={<MainLayout><TripHighlightsPage /></MainLayout>} />
            <Route path="/year/:year" element={<MainLayout><YearPage /></MainLayout>} />
            <Route path="/year/:year/highlight" element={<MainLayout><YearHighlightsPage /></MainLayout>} />
            <Route path="/place" element={<MainLayout><CountriesPage /></MainLayout>} />
            <Route path="/place/:placeId" element={<MainLayout><PlacePage /></MainLayout>} />
            <Route path="/place/:placeId/album/:albumId" element={<MainLayout><AlbumPage /></MainLayout>} />
            <Route path="/place/:placeId/highlight" element={<MainLayout><PlaceHighlightsPage /></MainLayout>} />
            <Route path="/category/:categoryId" element={<MainLayout><CategoryPage /></MainLayout>} />
            <Route path="/category/:categoryId/highlight" element={<MainLayout><CategoryHighlightsPage /></MainLayout>} />
            <Route path="/label/:labelId" element={<MainLayout><LabelPage /></MainLayout>} />
            <Route path="/label/:labelId/highlight" element={<MainLayout><LabelHighlightsPage /></MainLayout>} />
            <Route path="/flight" element={<MainLayout><FlightsPage /></MainLayout>} />
            <Route path="/airport/:airportId" element={<MainLayout><AirportPage /></MainLayout>} />
            <Route path="/airline/:airlineId" element={<MainLayout><AirlinePage /></MainLayout>} />
            <Route path="/tracker" element={<MainLayout><TrackerPage /></MainLayout>} />
            <Route path="/plan" element={<MainLayout><PlansPage /></MainLayout>} />
            <Route path="/plan/place/:placeId" element={<MainLayout><PlacePage /></MainLayout>} />
            <Route path="/plan/category/:categoryId" element={<MainLayout><CandidateCategoryPage /></MainLayout>} />
            <Route path="/plan/label/:labelId" element={<MainLayout><CandidateLabelPage /></MainLayout>} />
            <Route path="/plan/trip/:tripId" element={<MainLayout><TripPage /></MainLayout>} />
            <Route path="/admin" element={<MainLayout><AdminPage /></MainLayout>} />
            <Route path="/chat" element={<MainLayout><ChatPage /></MainLayout>} />
            <Route path="/lifestyle" element={<MainLayout><LifestylePage /></MainLayout>} />
        </Routes>
    ) : (
        <MainLayout>
            <div className="p-16 flex items-center justify-center">
                <TailSpin
                    color="black"
                    height={128}
                    width={128} />
            </div>
        </MainLayout>
    )
}