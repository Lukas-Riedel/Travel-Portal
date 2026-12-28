import { layout, route, type RouteConfig } from "@react-router/dev/routes"

export default [
    route("/", "loaders/homeRedirectLoader.ts", { id: "home" }),
    route("manifest.webmanifest", "loaders/manifestLoader.ts"),
    layout("layouts/MainLayout.tsx", [
        layout("layouts/PageErrorLayout.tsx", [
            route("feed", "pages/RecentPlacesPage.tsx"),
            route("trip", "pages/YearsPage.tsx"),
            route("trip/:tripId", "pages/TripPage.tsx"),
            route("trip/:tripId/highlight", "pages/TripHighlightsPage.tsx"),
            route("year/:year", "pages/YearPage.tsx"),
            route("year/:year/highlight", "pages/YearHighlightsPage.tsx"),
            route("place", "pages/CountriesPage.tsx"),
            route("place/:placeId", "pages/PlacePage.tsx"),
            route("place/:placeId/album/:albumId", "pages/AlbumPage.tsx"),
            route("place/:placeId/highlight", "pages/PlaceHighlightsPage.tsx"),
            route("category/:categoryId", "pages/CategoryPage.tsx"),
            route("category/:categoryId/highlight", "pages/CategoryHighlightsPage.tsx"),
            route("label/:labelId", "pages/LabelPage.tsx"),
            route("label/:labelId/highlight", "pages/LabelHighlightsPage.tsx"),
            route("flight", "pages/FlightsPage.tsx"),
            route("airport/:airportId", "pages/AirportPage.tsx"),
            route("airline/:airlineId", "pages/AirlinePage.tsx"),
            route("tracker", "pages/TrackerPage.tsx"),
            route("plan/place/:placeId", "pages/PlacePage.tsx", { id: "plan-place" }),
            route("plan/category/:categoryId", "pages/CandidateCategoryPage.tsx"),
            route("plan/label/:labelId", "pages/CandidateLabelPage.tsx"),
            route("plan/trip/:tripId", "pages/TripPage.tsx", { id: "plan-trip" }),
            route("chat", "pages/ChatPage.tsx"),
            route("lifestyle", "pages/LifestylePage.tsx"),
            route("debt", "pages/DebtsPage.tsx"),
            route("thermalium", "pages/ThermaliumPage.tsx"),
            layout("layouts/AdminLayout.tsx", [
                route("admin", "loaders/adminRedirectLoader.ts"),
                route("admin/trip", "pages/AdminTripPage.tsx"),
                route("admin/flights", "pages/AdminFlightsPage.tsx"),
                route("admin/airlines", "pages/AdminAirlinesPage.tsx"),
                route("admin/issues", "pages/AdminIssuesPage.tsx"),
                route("admin/configuration", "pages/AdminConfigurationPage.tsx"),
                route("admin/devices", "pages/AdminDevicesPage.tsx"),
                route("admin/places", "pages/AdminPlacesPage.tsx"),
                route("admin/subscriptions", "pages/AdminSubscriptionsPage.tsx"),
                route("admin/regions", "pages/AdminRegionsPage.tsx"),
                route("admin/documents", "pages/AdminDocumentsPage.tsx"),
                route("admin/vouchers", "pages/AdminVouchersPage.tsx"),
                route("admin/tasks", "pages/AdminTasksPage.tsx"),
                route("admin/debts", "pages/AdminDebtsPage.tsx")
            ]),
            layout("layouts/StatisticsLayout.tsx", [
                route("statistics", "loaders/statisticsRedirectLoader.ts"),
                route("statistics/:category", "pages/StatisticsPage.tsx")
            ]),
            layout("layouts/PlansLayout.tsx", [
                route("plan", "loaders/planRedirectLoader.ts"),
                route("plan/considered", "pages/PlanConsideredPlacesPage.tsx"),
                route("plan/visited", "pages/PlanVisitedPlacesPage.tsx"),
                route("plan/trips", "pages/PlanConsideredTripsPage.tsx")
            ]),
            route("*", "pages/NotFoundPage.tsx")
        ])
    ])
] satisfies RouteConfig
