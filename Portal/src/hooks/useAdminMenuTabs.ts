import {
    Backpack,
    CircleDollarSign,
    FileText,
    HandCoins,
    ListChecks,
    MapIcon,
    MapPin,
    Plane,
    Settings,
    Smartphone,
    Ticket,
    TicketsPlane,
    TriangleAlert
} from "lucide-react"
import { useTranslation } from "react-i18next"

import { useAuth } from "../contexts/AuthContext.tsx"
import { AdminMenuTabName } from "../types/AdminMenuTabName.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import type { UseAdminMenuTabsResult } from "../types/UseAdminMenuTabsResult.ts"
import { getAdminNavigationTarget } from "../utils/navigationUtils.ts"

export function useAdminMenuTabs(): UseAdminMenuTabsResult {
    const { hasRole } = useAuth()
    const { t } = useTranslation()

    return [
        {
            name: AdminMenuTabName.Trip,
            label: t("menu.tab.label.trip"),
            icon: Backpack,
            to: getAdminNavigationTarget(AdminMenuTabName.Trip),
            enabled: hasRole(UserRole.TripRead) && hasRole(UserRole.PortalFutureRead)
        },
        {
            name: AdminMenuTabName.Flights,
            label: t("menu.tab.label.flights"),
            icon: TicketsPlane,
            to: getAdminNavigationTarget(AdminMenuTabName.Flights),
            enabled: hasRole(UserRole.TripFlightRead) && hasRole(UserRole.PortalFutureRead)
        },
        {
            name: AdminMenuTabName.Airlines,
            label: t("menu.tab.label.airlines"),
            icon: Plane,
            to: getAdminNavigationTarget(AdminMenuTabName.Airlines),
            enabled: hasRole(UserRole.AirlineEdit)
        },
        {
            name: AdminMenuTabName.DataConsistencyIssues,
            label: t("menu.tab.label.issues"),
            icon: TriangleAlert,
            to: getAdminNavigationTarget(AdminMenuTabName.DataConsistencyIssues),
            enabled: hasRole(UserRole.MonitoringRead)
        },
        {
            name: AdminMenuTabName.Configuration,
            label: t("menu.tab.label.configuration"),
            icon: Settings,
            to: getAdminNavigationTarget(AdminMenuTabName.Configuration),
            enabled: hasRole(UserRole.ConfigurationEdit)
        },
        {
            name: AdminMenuTabName.Devices,
            label: t("menu.tab.label.devices"),
            icon: Smartphone,
            to: getAdminNavigationTarget(AdminMenuTabName.Devices),
            enabled: hasRole(UserRole.DeviceRead)
        },
        {
            name: AdminMenuTabName.PermanentPlaces,
            label: t("menu.tab.label.places"),
            icon: MapPin,
            to: getAdminNavigationTarget(AdminMenuTabName.PermanentPlaces),
            enabled: hasRole(UserRole.PlaceEdit)
        },
        {
            name: AdminMenuTabName.ActiveSubscriptions,
            label: t("menu.tab.label.subscriptions"),
            icon: CircleDollarSign,
            to: getAdminNavigationTarget(AdminMenuTabName.ActiveSubscriptions),
            enabled: hasRole(UserRole.SubscriptionEdit)
        },
        {
            name: AdminMenuTabName.Regions,
            label: t("menu.tab.label.regions"),
            icon: MapIcon,
            to: getAdminNavigationTarget(AdminMenuTabName.Regions),
            enabled: hasRole(UserRole.RegionEdit)
        },
        {
            name: AdminMenuTabName.Documents,
            label: t("menu.tab.label.documents"),
            icon: FileText,
            to: getAdminNavigationTarget(AdminMenuTabName.Documents),
            enabled: hasRole(UserRole.DocumentEdit)
        },
        {
            name: AdminMenuTabName.Vouchers,
            label: t("menu.tab.label.vouchers"),
            icon: Ticket,
            to: getAdminNavigationTarget(AdminMenuTabName.Vouchers),
            enabled: hasRole(UserRole.VoucherEdit)
        },
        {
            name: AdminMenuTabName.Tasks,
            label: t("menu.tab.label.tasks"),
            icon: ListChecks,
            to: getAdminNavigationTarget(AdminMenuTabName.Tasks),
            enabled: hasRole(UserRole.TripTaskEdit)
        },
        {
            name: AdminMenuTabName.Debts,
            label: t("menu.tab.label.debts"),
            icon: HandCoins,
            to: getAdminNavigationTarget(AdminMenuTabName.Debts),
            enabled: hasRole(UserRole.TripExpenseDebtEdit)
        }
    ]
}
