import { useTranslation } from "react-i18next"

import { useConfiguration } from "../contexts/ConfigContext"
import { useTimezone } from "../contexts/TimezoneContext"
import { useCountryCategoriesMap } from "../hooks/useCountryCategoriesMap"
import type { Trip } from "../types/CoreSwaggerTypes"
import { formatDateRange } from "../utils/timeUtils"
import { getTripFullName } from "../utils/tripUtils"
import PhotoTile from "./PhotoTile"

interface TripTileProps {
    trip: Trip
}

export default function TripTile({ trip }: TripTileProps) {
    const { t, i18n } = useTranslation()
    const deviceTimezone = useTimezone()
    const { configuration } = useConfiguration();

    const countryCategoriesMap = useCountryCategoriesMap()
    const categories = countryCategoriesMap && Array.from(countryCategoriesMap.values()).filter(category => trip.countries?.some(country => country === category.name)).sort((a, b) => a.name.localeCompare(b.name, i18n.language))

    return (
        <PhotoTile
            src={trip.mainHighlight?.url?.thumbnail ?? trip.mainHighlight?.url?.full ?? null}
            firstLineText={getTripFullName(trip)}
            secondLineText={formatDateRange(trip.start!, trip.end! - 1, t("general.format.date.year.included"), configuration?.homeLocation?.timezone ?? deviceTimezone)}
            categories={categories ?? undefined}
            to={trip} />
    )
}