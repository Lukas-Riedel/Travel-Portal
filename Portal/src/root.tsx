import "./index.css"
import "sonner/dist/styles.css"

import type { TFunction } from "i18next"
import React, { useMemo } from "react"
import { I18nextProvider } from "react-i18next"
import {
    Links,
    Outlet,
    Scripts,
    ScrollRestoration,
    useLoaderData,
    useMatches,
    useRouteLoaderData,
} from "react-router"

import AppNotifications from "./components/AppNotifications.tsx"
import ErrorContent from "./components/ErrorContent.tsx"
import { AuthProvider } from "./contexts/AuthContext.js"
import { ConfigurationProvider } from "./contexts/ConfigContext.js"
import { LocationProvider } from "./contexts/LocationContext.js"
import { NotificationProvider } from "./contexts/NotificationContext.js"
import { TimezoneProvider } from "./contexts/TimezoneContext.js"
import { createI18n } from "./i18n.ts"
import { PageTitleType } from "./types/PageTitleType.ts"
import type { RootLoaderResult } from "./types/RootLoaderResult.ts"
import { getEntityPrettyName } from "./utils/formattingUtils.ts"

const ICON_URL = "/icon-512.png"

interface PageTitleFragment {
    type: PageTitleType
    key?: string | ((params: Record<string, string | undefined>) => string | undefined)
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

    return values.length ? getEntityPrettyName(values.map(String).join(" ")) : undefined
}

const getResolvedTitle = (matches: RouteMatchWithTitle[], t: TFunction): string => {
    const portalTitle = t("general.metadata.title")
    const titleMatch = getTitleMatch(matches)
    if (!titleMatch) {
        return portalTitle
    }

    const { match, fragment } = titleMatch
    if (fragment.type === PageTitleType.Section) {
        const key = typeof fragment.key === "function" ? fragment.key(match.params) : fragment.key
        return `${t(key ?? "")} | ${portalTitle}`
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
        return `${name} | ${portalTitle}`
    }

    return portalTitle
}

export { loader } from "./loaders/rootLoader.ts"
export { shouldRevalidate } from "./utils/navigationUtils.ts"

export function Layout({ children }: { children: React.ReactNode }) {
    const matches = useMatches() as RouteMatchWithTitle[]
    const rootData = useRouteLoaderData<RootLoaderResult>("root")
    const language = rootData?.language
    const defaultLanguage = rootData?.env.DEFAULT_LANGUAGE
    // The language comes from the loader, so the server and the client render the same language and the hydration does not mismatch.
    const i18n = useMemo(() => createI18n(language, defaultLanguage), [language, defaultLanguage])
    const portalTitle = i18n.t("general.metadata.title")
    const description = i18n.t("general.metadata.description")
    const title = getResolvedTitle(matches, i18n.t)
    const iconUrl = getAbsoluteAssetUrl(matches, ICON_URL)

    return (
        <html lang={i18n.resolvedLanguage}>
            <head>
                <meta charSet="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <title>{title}</title>
                <meta name="application-name" content={portalTitle} />
                <meta name="description" content={description} />
                <meta name="color-scheme" content="light" />
                <meta name="robots" content="noindex, nofollow" />
                <meta name="referrer" content="strict-origin-when-cross-origin" />
                <meta property="og:site_name" content={portalTitle} />
                <meta property="og:title" content={title} />
                <meta property="og:description" content={description} />
                <meta property="og:type" content="website" />
                <meta property="og:locale" content={i18n.t("general.metadata.openGraphLocale")} />
                <meta property="og:image" content={iconUrl} />
                <meta property="og:image:alt" content={portalTitle} />
                <meta property="og:image:type" content="image/png" />
                <meta property="og:image:width" content="512" />
                <meta property="og:image:height" content="512" />
                <meta name="twitter:title" content={title} />
                <meta name="twitter:card" content="summary" />
                <meta name="twitter:description" content={description} />
                <meta name="twitter:image" content={iconUrl} />
                <meta name="twitter:image:alt" content={portalTitle} />
                <link rel="icon" type="image/svg+xml" href="/icon.svg" />
                <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
                <link rel="apple-touch-icon" sizes="192x192" href="/icon-192.png" />
                <link rel="manifest" href="/manifest.webmanifest" crossOrigin="use-credentials" />
                <Links />
            </head>
            <body>
                <I18nextProvider i18n={i18n}>
                    {children}
                </I18nextProvider>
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

