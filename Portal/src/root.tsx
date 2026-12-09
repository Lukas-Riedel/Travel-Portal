import "./index.css"
import "sonner/dist/styles.css"

import React from "react"
import {
    Links,
    Outlet,
    Scripts,
    ScrollRestoration,
    useLoaderData,
    useMatches,
} from "react-router"

import AppNotifications from "./components/AppNotifications.tsx"
import ErrorContent from "./components/ErrorContent.tsx"
import { AuthProvider } from "./contexts/AuthContext.js"
import { ConfigurationProvider } from "./contexts/ConfigContext.js"
import { LocationProvider } from "./contexts/LocationContext.js"
import { NotificationProvider } from "./contexts/NotificationContext.js"
import { TimezoneProvider } from "./contexts/TimezoneContext.js"
import i18n from "./i18n.js"
import { PageTitleType } from "./types/PageTitleType.ts"
import type { RootLoaderResult } from "./types/RootLoaderResult.ts"

const PORTAL_TITLE = "Osobní portál"
const DESCRIPTION = "Osobní cestovní portál s přehledem výletů, navštívených míst a letecké historie, interaktivními mapami a AI asistentem."
const THEME_COLOR = "#55acee"
const ICON_URL = "/icon-512.png"

interface PageTitleFragment {
    type: PageTitleType
    key?: string
    queryKey?: (string | number)[]
    nameField?: string
    nameFields?: readonly string[]
}

interface RouteMatchWithTitle {
    data?: { queries?: Record<string, unknown> }
    loaderData?: { queries?: Record<string, unknown>, env?: Record<string, string> }
    handle?: { pageTitle?: PageTitleFragment }
    params: Record<string, string | undefined>
}

const getTitleMatch = (matches: RouteMatchWithTitle[]): { match: RouteMatchWithTitle, fragment: PageTitleFragment } | undefined => {
    for (let index = matches.length - 1; index >= 0; index--) {
        const match = matches[index]!
        const fragment = match.handle?.pageTitle
        if (fragment) {
            return { match, fragment }
        }
    }

    return undefined
}

const resolveQueryKey = (fragment: PageTitleFragment, params: RouteMatchWithTitle["params"]): (string | number | undefined)[] | undefined =>
    fragment.queryKey?.map(part => typeof part === "string" && part.startsWith("$") ? params[part.slice(1)] : part)

const getAbsoluteAssetUrl = (matches: RouteMatchWithTitle[], path: string): string => {
    const baseUrl = matches
        .map(match => match.loaderData?.env?.PORTAL_BASE_URL)
        .find(value => value)

    return baseUrl ? new URL(path, `${baseUrl.replace(/\/$/, "")}/`).toString() : path
}

const getEntityName = (fragment: PageTitleFragment, entity: unknown): string | undefined => {
    if (typeof entity !== "object" || entity === null) {
        return undefined
    }

    const record = entity as Record<string, unknown>
    const fields = fragment.nameFields ?? (fragment.nameField ? [fragment.nameField] : [])
    const values = fields.map(field => record[field]).filter((value): value is string | number => typeof value === "string" || typeof value === "number")

    return values.length ? values.map(String).join(" ") : undefined
}

const getResolvedTitle = (matches: RouteMatchWithTitle[]): string => {
    const titleMatch = getTitleMatch(matches)
    if (!titleMatch) {
        return PORTAL_TITLE
    }

    const { match, fragment } = titleMatch
    if (fragment.type === PageTitleType.Section) {
        return `${i18n.t(fragment.key ?? "")} | ${PORTAL_TITLE}`
    }

    const queryKey = resolveQueryKey(fragment, match.params)
    const queryDataKey = queryKey && JSON.stringify(queryKey)
    const entity = queryDataKey
        ? matches
            .map(candidate => candidate.loaderData?.queries?.[queryDataKey] ?? candidate.data?.queries?.[queryDataKey])
            .find(value => value !== undefined)
        : undefined
    const name = getEntityName(fragment, entity)

    if (name) {
        return `${name} | ${PORTAL_TITLE}`
    }

    return PORTAL_TITLE
}

export { loader } from "./loaders/rootLoader.ts"
export { shouldRevalidate } from "./utils/navigationUtils.ts"

export function Layout({ children }: { children: React.ReactNode }) {
    const matches = useMatches() as RouteMatchWithTitle[]
    const title = getResolvedTitle(matches)
    const iconUrl = getAbsoluteAssetUrl(matches, ICON_URL)

    return (
        <html lang="cs">
            <head>
                <meta charSet="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <title>{title}</title>
                <meta name="application-name" content={PORTAL_TITLE} />
                <meta name="description" content={DESCRIPTION} />
                <meta name="theme-color" content={THEME_COLOR} />
                <meta name="color-scheme" content="light" />
                <meta name="robots" content="noindex, nofollow" />
                <meta name="referrer" content="strict-origin-when-cross-origin" />
                <meta property="og:site_name" content={PORTAL_TITLE} />
                <meta property="og:title" content={title} />
                <meta property="og:description" content={DESCRIPTION} />
                <meta property="og:type" content="website" />
                <meta property="og:locale" content="cs_CZ" />
                <meta property="og:image" content={iconUrl} />
                <meta property="og:image:alt" content={PORTAL_TITLE} />
                <meta property="og:image:type" content="image/png" />
                <meta property="og:image:width" content="512" />
                <meta property="og:image:height" content="512" />
                <meta name="twitter:title" content={title} />
                <meta name="twitter:card" content="summary" />
                <meta name="twitter:description" content={DESCRIPTION} />
                <meta name="twitter:image" content={iconUrl} />
                <meta name="twitter:image:alt" content={PORTAL_TITLE} />
                <link rel="icon" type="image/svg+xml" href="/icon.svg" />
                <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
                <link rel="apple-touch-icon" sizes="192x192" href="/icon-192.png" />
                <link rel="manifest" href="/manifest.webmanifest" />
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
    const { authSession, configuration, deviceId, timezone, defaultUsername, env } = useLoaderData<RootLoaderResult>()
    const serializedEnvironment = JSON.stringify(env).replace(/</g, "\\u003c")

    return (
        <>
            <script
                dangerouslySetInnerHTML={{ __html: `window.env = ${serializedEnvironment}` }} />
            <AuthProvider
                initialAuth={authSession}
                defaultUsername={defaultUsername}>
                <ConfigurationProvider
                    initialConfiguration={configuration}
                    deviceId={deviceId}>
                    <NotificationProvider>
                        <TimezoneProvider initialTimezone={timezone}>
                            <LocationProvider>
                                <AppNotifications />
                                <Outlet />
                            </LocationProvider>
                        </TimezoneProvider>
                    </NotificationProvider>
                </ConfigurationProvider>
            </AuthProvider>
        </>
    )
}

export function ErrorBoundary() {
    return (
        <main className="max-w-6xl mx-auto mt-8 mb-8 rounded-2xl px-2 py-8 md:px-8 md:py-8 bg-white">
            <ErrorContent />
        </main>
    )
}

