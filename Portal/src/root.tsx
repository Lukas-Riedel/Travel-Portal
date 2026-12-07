import "./index.css"
import "sonner/dist/styles.css"
import "./i18n.js"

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
import type { RootLoaderResult } from "./types/RootLoaderResult.ts"

export { loader } from "./loaders/rootLoader.ts"
export { shouldRevalidate } from "./utils/navigationUtils.ts"

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="cs">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="manifest" href="/manifest.webmanifest" />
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

export default function App() {
  const { authSession, configuration, guestUsername, env } = useLoaderData<RootLoaderResult>()
  const serializedEnvironment = JSON.stringify(env).replace(/</g, "\\u003c")

  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: `window.env = ${serializedEnvironment}` }} />
      <AuthProvider initialAuth={authSession} guestUsername={guestUsername}>
      <ConfigurationProvider initialConfiguration={configuration}>
        <NotificationProvider>
          <LocationProvider>
            <AppNotifications />
            <Outlet />
          </LocationProvider>
        </NotificationProvider>
      </ConfigurationProvider>
      </AuthProvider>
    </>
  )
}
