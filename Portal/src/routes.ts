import { index, route, type RouteConfig } from "@react-router/dev/routes"

export default [
  // The splat route does not match "/" under the root route, so the index route is needed for the redirect from the root.
  index("App.tsx", { id: "app-index" }),
  route("*", "App.tsx", { id: "app-splat" }),
] satisfies RouteConfig
