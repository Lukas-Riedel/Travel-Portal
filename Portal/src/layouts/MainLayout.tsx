import {
    Backpack,
    Calendar,
    CircleQuestionMark,
    Clock,
    Earth,
    HandCoins,
    HeartPulse,
    Landmark,
    Languages,
    Lightbulb,
    LocateFixed,
    LogIn,
    LogOut,
    Map as MapIcon,
    MapPin,
    MessageCircle,
    PieChart,
    PlaneIcon,
    Rss,
    Search,
    Settings,
    Tag,
    TowerControl,
    TreePalm,
    Waves,
    XIcon
} from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, Outlet, useLocation, useNavigation, useRevalidator, useRouteLoaderData } from "react-router"

import { search } from "../clients/coreClient.ts"
import AppLink from "../components/AppLink.tsx"
import CategoryFlag from "../components/CategoryFlag.tsx"
import LoadingTile from "../components/LoadingTile.tsx"
import PhotoTile from "../components/PhotoTile.js"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useConfiguration } from "../contexts/ConfigContext.tsx"
import { useCountryCategoriesMap } from "../hooks/useCountryCategoriesMap.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import {
    type AirlineIdentifier,
    type AirportIdentifier,
    CategoryCategory,
    type CategoryIdentifier,
    type Highlight,
    IndexableEntityType,
    type Label,
    type PlaceIdentifier,
    type SearchResult,
    type TripIdentifier,
    UserRole,
    type YearIdentifier
} from "../types/CoreSwaggerTypes.ts"
import type { Indexable } from "../types/Indexable.ts"
import type { RootLoaderResult } from "../types/RootLoaderResult.ts"
import { StaticNavigationTarget } from "../types/StaticNavigationTarget.ts"
import { getEntityPrettyName, getUnicode } from "../utils/formattingUtils.ts"
import { storeLanguageCookie } from "../utils/languageUtils.ts"
import { getPath } from "../utils/navigationUtils.ts"
import { getTripFullName } from "../utils/tripUtils.ts"

export { loader } from "../loaders/mainLayoutLoader.ts"
export { shouldRevalidate } from "../utils/navigationUtils.ts"

const SEARCHABLE_ENTITY_ICON_SELECTORS: Partial<Record<IndexableEntityType, (entity: Indexable) => typeof MapPin>> = {
    [IndexableEntityType.Category]: (entity: Indexable) => CATEGORY_CATEGORY_ICONS[(entity as CategoryIdentifier).category] ?? LocateFixed,
    [IndexableEntityType.Place]: (_: Indexable) => MapPin,
    [IndexableEntityType.Airport]: (_: Indexable) => TowerControl,
    [IndexableEntityType.Airline]: (_: Indexable) => PlaneIcon,
    [IndexableEntityType.Label]: (_: Indexable) => Tag,
    [IndexableEntityType.Trip]: (_: Indexable) => Backpack,
    [IndexableEntityType.Year]: (_: Indexable) => Calendar
}

const CATEGORY_CATEGORY_ICONS = {
    [CategoryCategory.Continent]: Earth,
    [CategoryCategory.Country]: MapIcon,
    [CategoryCategory.Administrative]: Landmark,
    [CategoryCategory.Ocean]: Waves,
    [CategoryCategory.Sea]: Waves,
    [CategoryCategory.Bay]: Waves,
    [CategoryCategory.Island]: TreePalm,
    [CategoryCategory.Region]: MapIcon
}

// TODO: Introduce getEntityPrettyName for Indexable - similary to the getPath function for Navigable.
const SEARCHABLE_ENTITY_NAME_SELECTORS: Partial<Record<IndexableEntityType, (entity: Indexable) => string | number | undefined>> = {
    [IndexableEntityType.Category]: (entity: Indexable) => getEntityPrettyName((entity as CategoryIdentifier).name),
    [IndexableEntityType.Place]: (entity: Indexable) => getEntityPrettyName((entity as PlaceIdentifier).name),
    [IndexableEntityType.Airport]: (entity: Indexable) => (entity as AirportIdentifier).longName,
    [IndexableEntityType.Airline]: (entity: Indexable) => (entity as AirlineIdentifier).name,
    [IndexableEntityType.Label]: (entity: Indexable) => (entity as Label).name,
    [IndexableEntityType.Trip]: (entity: Indexable) => getTripFullName(entity as TripIdentifier),
    [IndexableEntityType.Year]: (entity: Indexable) => (entity as YearIdentifier).id
}

const DEFAULT_FOUND_ENTITIES_COUNT = 10
const DEFAULT_FOUND_HIGHLIGHTS_COUNT = 6

export default function MainLayout() {
    const { isLoggedIn, username, login, logout, hasRole } = useAuth()
    const { configuration } = useConfiguration()
    const location = useLocation()
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const rootData = useRouteLoaderData<RootLoaderResult>("root")
    const { revalidate } = useRevalidator()
    const { showLogoutToast, showLoginToast, showSwitchLanguageToast } = usePredefinedUserInput()

    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [isSearchOpen, setIsSearchOpen] = useState(false)
    const [foundEntities, setFoundEntities] = useState<SearchResult[] | null>(null)
    const [foundHighlights, setFoundHighlights] = useState<SearchResult[] | null>(null)
    const [searchedText, setSearchedText] = useState<string | null>(null)

    const countryCategoriesMap = useCountryCategoriesMap()

    const supportedLanguages = rootData?.env.SUPPORTED_LANGUAGES?.split(",").filter(Boolean) ?? []

    const handleLanguageSwitched = async (language: string) => {
        storeLanguageCookie(language)
        // BridgeX reads the language from the cookie, so it has to register the device again with the new one.
        if (typeof Android !== "undefined" && Android.refreshDevice) {
            Android.refreshDevice()
        }
        // The Google Maps script is loaded for one language only and its loader throws when it is used again with a different one,
        // so a full reload is the only way to switch the language once the script has been loaded.
        if ("google" in window) {
            window.location.reload()
        }
        else {
            await revalidate()
        }
    }

    // TODO: Handle allowed prefixes in a better way (i.e., through the getPath function somehow).
    const navigationItems = [
        {
            label: t("menu.label.search"),
            icon: Search,
            isVisible: hasRole(UserRole.SearchRead),
            onClick: () => setIsSearchOpen(true)
        },
        {
            label: t("menu.label.feed"),
            icon: Rss,
            to: StaticNavigationTarget.Feed,
            isVisible: hasRole(UserRole.PlaceRead),
            allowedPrefixes: ["/feed"]
        },
        {
            label: t("menu.label.trips"),
            icon: Backpack,
            to: StaticNavigationTarget.Trips,
            isVisible: hasRole(UserRole.TripRead),
            allowedPrefixes: ["/trip", "/year"]
        },
        {
            label: t("menu.label.places"),
            icon: MapPin,
            to: StaticNavigationTarget.Places,
            isVisible: hasRole(UserRole.PlaceRead),
            allowedPrefixes: ["/place", "/category"]
        },
        {
            label: t("menu.label.flights"),
            icon: PlaneIcon,
            to: StaticNavigationTarget.Flights,
            isVisible: hasRole(UserRole.TripFlightRead),
            allowedPrefixes: ["/flight", "/airport", "/airline"]
        },
        {
            label: t("menu.label.statistics"),
            icon: PieChart,
            to: StaticNavigationTarget.Statistics,
            isVisible: hasRole(UserRole.StatisticsRead),
            allowedPrefixes: ["/statistics"]
        },
        // TODO: Find a better required role.
        {
            label: t("menu.label.plan"),
            icon: Lightbulb,
            to: StaticNavigationTarget.Plan,
            isVisible: hasRole(UserRole.PortalFutureRead),
            allowedPrefixes: ["/plan"]
        },
        {
            label: t("menu.label.tracker"),
            icon: Clock,
            to: StaticNavigationTarget.Tracker,
            isVisible: hasRole(UserRole.TrackerEdit),
            allowedPrefixes: ["/tracker"]
        },
        {
            label: t("menu.label.lifestyle"),
            icon: HeartPulse,
            to: StaticNavigationTarget.Lifestyle,
            isVisible: hasRole(UserRole.LifestyleEdit) && (configuration?.lifestyle?.trackingEnabled ?? false),
            allowedPrefixes: ["/lifestyle"]
        },
        {
            label: t("menu.label.debts"),
            icon: HandCoins,
            to: StaticNavigationTarget.Debts,
            isVisible: hasRole(UserRole.TripExpenseDebtRead) && !hasRole(UserRole.TripExpenseDebtEdit),
            allowedPrefixes: ["/debt"]
        },
        {
            label: t("menu.label.chat"),
            icon: MessageCircle,
            to: StaticNavigationTarget.Chat,
            isVisible: hasRole(UserRole.GenerativecontentRead),
            allowedPrefixes: ["/chat"]
        },
        {
            label: t("menu.label.language"),
            icon: Languages,
            isVisible: supportedLanguages.length > 1,
            onClick: () => showSwitchLanguageToast(supportedLanguages, i18n.resolvedLanguage ?? i18n.language, handleLanguageSwitched)
        },
        // TODO: Find a better required role.
        {
            label: t("menu.label.admin"),
            icon: Settings,
            to: StaticNavigationTarget.Admin,
            isVisible: hasRole(UserRole.ConfigurationEdit),
            allowedPrefixes: ["/admin"]
        }
    ].filter(({ isVisible = true, to }) => isVisible || (to && location.pathname.startsWith(getPath(to))))

    const handleUserLoggedIn = () => {
        requestPermissions()
        showLoginToast(async (username, password) => {
            await login({ username, password })
            await revalidate()
        })
    }

    const handleUserLoggedOut = () => {
        requestPermissions()
        showLogoutToast(async () => {
            await logout()
            await revalidate()
        })
    }

    const getIndexableEntityTypeName = (entity: Indexable, type: IndexableEntityType): string => (entity as CategoryIdentifier).category
        ? t([`category.category.${(entity as CategoryIdentifier).category}`, "general.label.category"]) : t([`general.label.${type}`, "general.label.entity"])

    useEffect(() => {
        const controller = new AbortController()

        const fetchSearch = async () => {
            if ((searchedText?.length ?? 0) > 2) {
                try {
                    const delay = setTimeout(async () => {
                        search(searchedText!, {
                            limit: DEFAULT_FOUND_ENTITIES_COUNT,
                            include: [IndexableEntityType.Category, IndexableEntityType.Place, IndexableEntityType.Airport, IndexableEntityType.Airline, IndexableEntityType.Label, IndexableEntityType.Trip, IndexableEntityType.Year]
                        }, {
                            signal: controller.signal
                        }).then(setFoundEntities)

                        search(searchedText!, {
                            limit: DEFAULT_FOUND_HIGHLIGHTS_COUNT,
                            include: [IndexableEntityType.Highlight]
                        }, {
                            signal: controller.signal
                        }).then(setFoundHighlights)
                    }, 200);

                    return () => clearTimeout(delay)
                }
                catch (e) {
                    // Do nothing.
                }
            }
            else {
                setFoundEntities(null)
                setFoundHighlights(null)
            }
        }

        fetchSearch()

        return () => controller.abort()
    }, [searchedText])

    useEffect(() => {
        const handleKeyPressed = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setIsSearchOpen(false)
            }
            if ((e.metaKey || e.ctrlKey) && e.key.toUpperCase() === "K") {
                e.preventDefault()
                setIsSearchOpen(true)
            }
        }

        window.addEventListener("keydown", handleKeyPressed)
        return () => window.removeEventListener("keydown", handleKeyPressed)
    }, [])

    const renderEntityIcon = (entity: Indexable, type: IndexableEntityType) => {
        let countryName: string | undefined = undefined;
        if (type === IndexableEntityType.Place) {
            countryName = (entity as PlaceIdentifier).country
        }
        else if (type === IndexableEntityType.Airport) {
            countryName = (entity as AirportIdentifier).country
        }
        else if (type === IndexableEntityType.Category && (entity as CategoryIdentifier).category === CategoryCategory.Country) {
            countryName = (entity as CategoryIdentifier).name
        }

        if (countryName) {
            return (
                <div className="w-5 h-5 flex items-center justify-center overflow-hidden rounded-sm flex-shrink-0">
                    <CategoryFlag
                        category={countryCategoriesMap?.get(countryName) ?? null}
                        className="w-full h-full object-cover shadow-sm" />
                </div>
            )
        }

        if (type === IndexableEntityType.Label) {
            const unicode = (entity as Label).metadata?.unicode
            if (unicode) {
                return (
                    <span className="w-5 h-5 flex items-center justify-center flex-shrink-0 text-base leading-none">
                        {getUnicode(unicode)}
                    </span>
                )
            }
        }

        const Icon = SEARCHABLE_ENTITY_ICON_SELECTORS[type]?.(entity) ?? CircleQuestionMark
        return (
            <span className="text-gray-400">
                <Icon size={20} />
            </span>
        )
    }

    return (
        <div className="min-h-screen bg-gray-100 text-gray-900">
            <header className="relative bg-white shadow-md xl:sticky top-0 z-50">
                <div className="max-w-6xl mx-auto px-8 py-4 flex items-center justify-center md:justify-between">
                    <AppLink to={StaticNavigationTarget.Home}>
                        <img
                            src="/icon.svg"
                            className="h-8 w-8 hidden md:block" />
                    </AppLink>
                    <button
                        className="md:hidden p-2 rounded hover:bg-gray-200"
                        onClick={() => setIsMenuOpen(!isMenuOpen)}>
                        {isMenuOpen ? (
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        ) : (
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        )}
                    </button>
                    <nav className="hidden md:flex space-x-2 items-center text-center">
                        {navigationItems.map(({ label, icon: Icon, to, onClick, allowedPrefixes }) => {
                            const isActive = allowedPrefixes?.some(prefix => location.pathname.startsWith(prefix))
                            const className = `relative inline-flex h-10 w-10 items-center justify-center rounded-md transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 ${isActive
                                ? "bg-blue-50 text-blue-700"
                                : "text-gray-700 hover:bg-gray-100 hover:text-blue-700"
                                }`

                            return to ? (
                                <AppLink
                                    key={label}
                                    to={to}
                                    onClick={onClick}
                                    title={label}
                                    className={className}>
                                    <Icon size={19} />
                                </AppLink>
                            ) : (
                                <button
                                    key={label}
                                    onClick={onClick}
                                    title={label}
                                    className={`${className} cursor-pointer`}>
                                    <Icon size={19} />
                                </button>
                            )
                        })}
                    </nav>
                </div>
                {isMenuOpen && (
                    <nav className="md:hidden bg-white border-t border-gray-200">
                        <ul className="flex flex-col p-4 space-y-2 items-center text-center">
                            {navigationItems.map(({ label, to, onClick }) => (
                                <li
                                    key={label}
                                    className="w-full">
                                    {to ? (
                                        <AppLink
                                            to={to}
                                            className="block w-full px-3 py-2 rounded hover:bg-gray-100"
                                            onClick={() => setIsMenuOpen(false)}>
                                            {label}
                                        </AppLink>
                                    ) : (
                                        <button
                                            className="block w-full px-3 py-2 rounded hover:bg-gray-100"
                                            onClick={() => {
                                                if (onClick) {
                                                    onClick()
                                                }
                                                setIsMenuOpen(false)
                                            }}>
                                            {label}
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}
                {navigation.state !== "idle" && (
                    <div className="absolute inset-x-0 bottom-0 z-[1] h-0.5 overflow-hidden bg-blue-100">
                        <div className="navigation-progress h-full w-1/3 bg-blue-600" />
                    </div>
                )}
            </header>
            {isSearchOpen && (
                <div
                    className="fixed inset-0 z-[60] flex items-start justify-center pt-[8vh] bg-gray-900/50 backdrop-blur-sm"
                    onClick={() => setIsSearchOpen(false)}>
                    <div
                        className="w-full md:max-w-4xl bg-white rounded-xl shadow-2xl overflow-hidden"
                        onClick={e => e.stopPropagation()}>
                        <div className="flex items-center p-4 border-b">
                            <Search className="text-gray-400 mr-3" />
                            <input
                                autoFocus
                                className="w-full outline-none text-lg"
                                placeholder={t("search.placeholder.input")}
                                value={searchedText ?? ""}
                                onChange={e => setSearchedText(e.target.value)} />
                            <button
                                onClick={() => setIsSearchOpen(false)}
                                className="text-xs p-1 bg-gray-100 rounded">
                                <XIcon size={16} />
                            </button>
                        </div>
                        <div className="max-h-[80vh] overflow-y-auto p-2">
                            {foundEntities && (
                                <>
                                    <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
                                        <span>
                                            {t("search.label.result.text")}
                                        </span>
                                        <div className="h-px bg-gray-100 flex-grow" />
                                    </div>
                                    {foundEntities.length ?
                                        foundEntities.map(searchResult => (
                                            // TODO: Using searchResult.type to obtain the link is a hack. Change to use AppLink (currently, there's no way to distinguish between AirlineIdentifier and Label, though).
                                            <Link
                                                key={searchResult.entity.id}
                                                className="p-3 hover:bg-blue-50 rounded-lg cursor-pointer flex justify-between"
                                                to={`/${searchResult.type}/${searchResult.entity.id}`}
                                                onClick={() => setIsSearchOpen(false)}>
                                                <span className="flex items-center gap-3">
                                                    {renderEntityIcon(searchResult.entity, searchResult.type)}
                                                    <span className="font-medium">
                                                        {SEARCHABLE_ENTITY_NAME_SELECTORS[searchResult.type]?.(searchResult.entity) ?? searchResult.entity.id}
                                                    </span>
                                                </span>
                                                <span className="text-xs text-gray-400">
                                                    {getIndexableEntityTypeName(searchResult.entity, searchResult.type)}
                                                </span>
                                            </Link>
                                        )) : (
                                            <div className="p-3 text-center">
                                                {t("search.label.result.empty")}
                                            </div>
                                        )}
                                </>
                            )}
                            {(foundHighlights === null || foundHighlights.length > 0) && foundEntities && (
                                <div className="mt-4">
                                    <div className="px-3 pt-2 pb-3 text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
                                        <span>
                                            {t("search.label.result.visual")}
                                        </span>
                                        <div className="h-px bg-gray-100 flex-grow" />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pb-2 px-2">
                                        {foundHighlights ? (
                                            foundHighlights.map((searchResult, i) => (
                                                <PhotoTile
                                                    key={i}
                                                    className="w-full aspect-[3/2]"
                                                    firstLineText={searchResult.parent ? SEARCHABLE_ENTITY_NAME_SELECTORS[searchResult.parent.type]?.(searchResult.parent.entity)?.toString() : undefined}
                                                    categories={searchResult.parent && "country" in searchResult.parent.entity ? [countryCategoriesMap?.get((searchResult.parent.entity as { country?: string }).country ?? "")].filter((c): c is NonNullable<typeof c> => c != null) : undefined}
                                                    src={(searchResult.entity as Highlight).url.thumbnail ?? null}
                                                    // TODO: Using searchResult.type to obtain the link is a hack. Change to use AppLink (currently, there's no way to distinguish between AirlineIdentifier and Label, though).
                                                    to={searchResult.parent && `/${searchResult.parent.type}/${searchResult.parent.entity.id}`}
                                                    onClick={() => setIsSearchOpen(false)} />
                                            ))
                                        ) : (
                                            Array.from({ length: DEFAULT_FOUND_HIGHLIGHTS_COUNT }, (_, i) => i + 1).map(i => (
                                                <LoadingTile
                                                    key={i}
                                                    className="w-full aspect-[3/2]" />
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
            <main className="max-w-6xl mx-auto mt-8 mb-8 rounded-2xl px-2 py-8 md:px-8 md:py-8 bg-white">
                <Outlet />
                <div className="flex justify-center mt-5">
                    <button
                        className="btn-pill"
                        onClick={isLoggedIn ? handleUserLoggedOut : handleUserLoggedIn}>
                        {isLoggedIn ? <LogOut size={16} /> : <LogIn size={16} />}
                    </button>
                </div>
                <span className="flex justify-center mt-3 font-size-xs text-gray-400">
                    {username}
                </span>
            </main>
        </div>
    )
}

async function requestPermissions(): Promise<void> {
    if (!("Notification" in window)) {
        return
    }

    if (Notification.permission === "default") {
        await Notification.requestPermission()
    }

    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(() => { }, () => { })
    }
}
