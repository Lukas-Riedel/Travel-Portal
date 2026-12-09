import { layout, route, type RouteConfig } from "@react-router/dev/routes"

export default [
    route("/", "loaders/homeRedirectLoader.ts", { id: "home" }),
    route("manifest.webmanifest", "loaders/manifestLoader.ts"),
    layout("layouts/MainLayout.tsx", [
        layout("layouts/PageErrorLayout.tsx", [
            route("feed", "pages/RecentPlacesPage.tsx"),
            route("statistics", "pages/StatisticsPage.tsx"),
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
            route("plan", "pages/PlansPage.tsx"),
            route("plan/place/:placeId", "pages/PlacePage.tsx", { id: "plan-place" }),
            route("plan/category/:categoryId", "pages/CandidateCategoryPage.tsx"),
            route("plan/label/:labelId", "pages/CandidateLabelPage.tsx"),
            route("plan/trip/:tripId", "pages/TripPage.tsx", { id: "plan-trip" }),
            route("admin", "pages/AdminPage.tsx"),
            route("chat", "pages/ChatPage.tsx"),
            route("lifestyle", "pages/LifestylePage.tsx"),
            route("*", "pages/NotFoundPage.tsx")
        ])
    ])
] satisfies RouteConfig
