import "./index.css"
import "./i18n.js"

import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { persistQueryClient } from "@tanstack/react-query-persist-client"
import localforage from "localforage"
import React from "react"
import {
    Links,
    Meta,
    Outlet,
    Scripts,
    ScrollRestoration,
    useLoaderData,
} from "react-router"

import AppNotifications from "./components/AppNotifications.tsx"
import { AuthProvider } from "./contexts/AuthContext.js"
import { ConfigurationProvider } from "./contexts/ConfigContext.js"
import { LocationProvider } from "./contexts/LocationContext.js"
import { NotificationProvider } from "./contexts/NotificationContext.js"
import type { AuthenticatedSession } from "./types/AuthenticatedSession.ts"
import { IS_SERVER } from "./utils/envUtils.ts"

let queryClient: QueryClient | undefined

if (!IS_SERVER) {
    queryClient = new QueryClient({
        defaultOptions: {
            queries: {
                gcTime: 1000 * 60 * 60 * 24,
                staleTime: 1000 * 60 * 60 * 24
            }
        }
    })

    const persister = createAsyncStoragePersister({
        storage: localforage,
        key: "REACT_QUERY_OFFLINE_CACHE"
    })

    persistQueryClient({
        queryClient,
        persister,
        maxAge: 1000 * 60 * 60 * 24
    })
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="cs">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <script src="/env.js" type="text/javascript"></script>
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export async function loader({ context }: { context: { authSession?: AuthenticatedSession | null } }) {
  return {
    authSession: context.authSession ?? null,
  }
}

export default function App() {
  const client = queryClient || new QueryClient()
  const { authSession } = useLoaderData<typeof loader>()

  return (
    <QueryClientProvider client={client}>
      <AuthProvider initialAuth={authSession}>
        <ConfigurationProvider>
          <NotificationProvider>
            <LocationProvider>
              <AppNotifications />
              <Outlet />
            </LocationProvider>
          </NotificationProvider>
        </ConfigurationProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
