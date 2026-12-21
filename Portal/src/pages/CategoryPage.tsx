import { Edit2, Folder } from "lucide-react"
import { useTranslation } from "react-i18next"
import { useParams } from "react-router"

import { createPlaceAlbumPhoto, listPlaceAlbumPhotos, refreshPlaceAlbum } from "../clients/coreClient.ts"
import AppLink from "../components/AppLink.tsx"
import HighlightCarouselAndPlaceMapAndFlightMapToggleToggle from "../components/HighlightCarouselAndPlaceMapAndFlightMapToggleToggle.tsx"
import PageHeader from "../components/PageHeader.tsx"
import PlaceTileGrid from "../components/PlaceTileGrid.tsx"
import StatisticsPanel from "../components/StatisticsPanel.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useCategory } from "../hooks/useCategory.ts"
import { useEvents } from "../hooks/useEvents.ts"
import { useIsDataLanguage } from "../hooks/useIsDataLanguage.ts"
import { useOnlineAgents } from "../hooks/useOnlineAgents.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { useTimeFilteredRegularPlaces } from "../hooks/useTimeFilteredRegularPlaces.ts"
import { AppLinkTarget } from "../types/AppLinkTarget.ts"
import type { Category, Place } from "../types/CoreSwaggerTypes.ts"
import { CategoryCategory, PlaceIncludedEntity, PlaceSortingStrategy, UserRole } from "../types/CoreSwaggerTypes.ts"
import { InternalCategoryCategory } from "../types/InternalCategoryCategory.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getPlaceCategory as doGetPlaceCategory } from "../utils/placeUtils.ts"

export { loader } from "../loaders/categoryLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Entity, queryKey: ["getCategory", "$categoryId"], nameField: "name" } as const }

export default function CategoryPage() {
    const { categoryId } = useParams()
    const { t, i18n } = useTranslation()
    const { publishPhotoReplacingTriggeredEvent, publishPhotoFlaggedEvent } = useEvents()
    const { showUpdateCategoryToast } = usePredefinedUserInput()
    const isDataLanguage = useIsDataLanguage()
    const { hasRole } = useAuth()

    const { category, updateCategoryName, updateCategoryCategory, updateCategoryMetadata, removeCategory, refreshCategoryHighlights,
        removeCategoryHighlight, updateCategoryMainHighlight, updateCategoryHighlightTier } = useCategory(categoryId)
    const { places } = useTimeFilteredRegularPlaces({ categoryId, include: [PlaceIncludedEntity.Categories], sort: PlaceSortingStrategy.ValueScore })
    const onlineAgents = useOnlineAgents()

    const countryCategoriesMap = new Map(places?.map(place => doGetPlaceCategory(place, CategoryCategory.Country))
        ?.filter((c): c is NonNullable<typeof c> => c != null)?.map(category => [category.name, category]))

    const totalScore = places?.map(place => place.score)?.filter((s): s is NonNullable<typeof s> => s != null)
        ?.reduce((acc, score) => acc + score, 0)
    const totalQuality = places?.map(place => place.quality)?.filter((q): q is NonNullable<typeof q> => q != null)
        ?.reduce((acc, quality) => acc + quality, 0)
    const placesWithQualityCount = places?.map(place => place.quality)?.filter((q): q is NonNullable<typeof q> => q != null)?.length

    const attributes: Record<string, string | number | undefined> = {
        [t("category.attribute.category")]: category?.category && t(`category.category.${category?.category}`),
        [t("category.attribute.averageQuality")]: totalQuality && placesWithQualityCount && `${Math.round(totalQuality / placesWithQualityCount)}%`,
        [t("category.attribute.totalScore")]: totalScore ?? undefined,
        [t("category.attribute.highlightsCount")]: category?.highlights?.length
    }

    const handlePhotoCorrected = async (placeId: string, albumId: string, fileName: string, base64Data: string, photoId: string) => createPlaceAlbumPhoto(placeId, albumId, fileName, base64Data, photoId)
        .then(({ batchId }) => refreshPlaceAlbum(placeId, albumId, { batchId }))
        .then(_ => listPlaceAlbumPhotos(placeId, albumId))
        .then(photos => photos.find(photo => photo.id === photoId)!)

    const getPlaceCategory = (place: Place): Category | null => {
        if (countryCategoriesMap.size > 1) {
            return countryCategoriesMap.get(place?.country ?? "") ?? null
        }
        if (place?.country === category?.name) {
            return category ?? null
        }
        return doGetPlaceCategory(place, InternalCategoryCategory.MostSpecificWithMetadata) ?? null
    }

    const handleMetadataChanged = () => {
        if (category) {
            showUpdateCategoryToast(category, updateCategoryMetadata, updateCategoryCategory)
        }
    }

    return hasRole(UserRole.CategoryRead) && (
        <>
            <PageHeader
                name={category?.name ?? null}
                categories={category?.metadata ? [category] : [...countryCategoriesMap.values()].sort((a, b) => a.name.localeCompare(b.name, i18n.language))}
                internalAttributes={hasRole(UserRole.CategoryEdit) ? attributes : undefined}
                onHighlightsRefreshed={hasRole(UserRole.CategoryHighlightEdit) && (totalScore ?? 0) > 0 ? (highlightsCount => refreshCategoryHighlights(highlightsCount)) : undefined}
                onNameChanged={hasRole(UserRole.CategoryEdit) && isDataLanguage ? updateCategoryName : undefined}
                onRemoved={hasRole(UserRole.CategoryEdit) && category?.category !== CategoryCategory.Country ? removeCategory : undefined} />
            <HighlightCarouselAndPlaceMapAndFlightMapToggleToggle
                entity={category}
                places={places}
                onlineAgents={onlineAgents}
                placeMainCategorySelector={getPlaceCategory}
                onPhotoReplaced={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotoReplacingTriggeredEvent : undefined}
                onPhotoFlagged={hasRole(UserRole.PlaceAlbumEdit) ? publishPhotoFlaggedEvent : undefined}
                onPhotoCorrected={hasRole(UserRole.PlaceAlbumEdit) ? handlePhotoCorrected : undefined}
                onHighlightRemoved={hasRole(UserRole.CategoryHighlightEdit) ? removeCategoryHighlight : undefined}
                onMainHighlightUpdated={hasRole(UserRole.CategoryEdit) ? updateCategoryMainHighlight : undefined}
                onHighlightTierUpdated={hasRole(UserRole.HighlightEdit) ? updateCategoryHighlightTier : undefined} />
            <StatisticsPanel statistics={category ? (category.statistics ?? []) : null} />
            <PlaceTileGrid
                places={places}
                placeMainCategorySelector={getPlaceCategory} />
            <div className="flex justify-end">
                <div className="flex items-center gap-2">
                    {category && hasRole(UserRole.PortalFutureRead) && (
                        <AppLink
                            target={AppLinkTarget.Plans}
                            to={category}
                            className="btn-chip">
                            <Folder size={16} />
                        </AppLink>
                    )}
                    {hasRole(UserRole.CategoryEdit) && (
                        <button
                            onClick={handleMetadataChanged}
                            className="btn-chip">
                            <Edit2 size={16} />
                        </button>
                    )}
                </div>
            </div>
        </>
    )
}
