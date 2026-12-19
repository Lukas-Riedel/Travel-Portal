import { useParams } from "react-router"

import StatisticsCardGrid from "../components/StatisticsCardGrid.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useStatistics } from "../hooks/useStatistics.ts"
import { STATISTICS_TABS, useStatisticsMenuTabs } from "../hooks/useStatisticsMenuTabs.ts"
import { useYears } from "../hooks/useYears.ts"
import { UserRole, YearIncludedEntity } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { StatisticsMenuTabName } from "../types/StatisticsMenuTabName.ts"

const STATISTICS_TITLE_KEYS: Record<StatisticsMenuTabName, string> = {
    [StatisticsMenuTabName.Places]: "menu.tab.label.statisticsPlaces",
    [StatisticsMenuTabName.Flights]: "menu.tab.label.statisticsFlights",
    [StatisticsMenuTabName.Expenses]: "menu.tab.label.statisticsExpenses",
    [StatisticsMenuTabName.Fitness]: "menu.tab.label.statisticsFitness",
    [StatisticsMenuTabName.Photos]: "menu.tab.label.statisticsPhotos",
    [StatisticsMenuTabName.Trips]: "menu.tab.label.statisticsTrips",
    [StatisticsMenuTabName.Stays]: "menu.tab.label.statisticsStays",
    [StatisticsMenuTabName.Transport]: "menu.tab.label.statisticsTransport"
}

export { loader } from "../loaders/statisticsLoader.ts"
export const handle = {
    pageTitle: {
        type: PageTitleType.Section,
        key: ({ category }: Record<string, string | undefined>) => (category && STATISTICS_TITLE_KEYS[category as StatisticsMenuTabName]) ?? "menu.label.statistics"
    } as const
}

export default function StatisticsPage() {
    const { hasRole } = useAuth()
    const { category } = useParams<{ category?: StatisticsMenuTabName }>()
    const tabs = useStatisticsMenuTabs()

    const statistics = useStatistics()
    const years = useYears({ include: [YearIncludedEntity.Statistics] })

    const activeTabItem = tabs.find(tab => tab.enabled && tab.name === category) ?? tabs.find(tab => tab.enabled)
    const activeTab = activeTabItem?.name

    const tabStatistics = statistics && statistics.filter(item => STATISTICS_TABS[item.name] === activeTab)

    return hasRole(UserRole.StatisticsRead) && (
        <StatisticsCardGrid
            rowSize={3}
            statistics={tabStatistics}
            years={years}
            icon={activeTabItem?.icon} />
    )
}
