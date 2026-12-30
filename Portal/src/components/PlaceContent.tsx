import { getTime, parseISO } from "date-fns"
import { ImagePlus, LocationEdit, RefreshCcw, SquarePen } from "lucide-react"
import { TailSpin } from "react-loader-spinner"

import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import type { Place } from "../types/CoreSwaggerTypes.ts"
import { InternalCategoryCategory } from "../types/InternalCategoryCategory.ts"
import type { UseDevicesResults } from "../types/UseDevicesResult.ts"
import { getPlaceCategory, getPlaceDate, isPlacePermanent } from "../utils/placeUtils.ts"
import PlaceMap from "./PlaceMap.jsx"

interface PlaceContentProps {
    place: Place | null
    onlineAgents: UseDevicesResults
    onPhotosAdded?: (agentId: string, placeId: string, placeName: string, path: string, sendNotification: boolean, replaceExisting: boolean, albumId?: string, timestamp?: number, mainPhotoPosition?: number) => Promise<void>
    onExcerptChanged?: (excerpt: string) => Promise<Place>
    onAddressChanged?: (address: string) => Promise<Place>
    onExcerptRefreshed?: () => Promise<Place>
    onLocationChanged?: (latitude: number, longitude: number) => Promise<Place>
}

export default function PlaceContent({ place, onlineAgents, onPhotosAdded, onExcerptChanged, onAddressChanged, onExcerptRefreshed, onLocationChanged }: PlaceContentProps) {
    const { showUploadPhotosToast, showRefreshPlaceExcerptToast, showUpdatePlaceLocationToast, showUpdatePlaceExcerptToast, showUpdatePlaceAddressToast } = usePredefinedUserInput()

    const handleExcerptChanged = () => {
        if (onExcerptChanged && place) {
            showUpdatePlaceExcerptToast(place, onExcerptChanged)
        }
    }

    const handleExcerptRefreshed = () => {
        if (onExcerptRefreshed) {
            showRefreshPlaceExcerptToast(onExcerptRefreshed)
        }
    }

    const handleLocationUpdated = (latitude: number, longitude: number) => {
        if (onLocationChanged) {
            showUpdatePlaceLocationToast(() => onLocationChanged(latitude, longitude))
        }
    }

    const handlePhotosAdded = () => {
        if (onlineAgents && onPhotosAdded && place) {
            showUploadPhotosToast(onlineAgents, (date, path, agentId, sendNotification, replaceExisting, mainPhotoPosition) => {
                const placeDate = getPlaceDate(place, parseISO(date))
                const timestamp = Math.floor(getTime(parseISO(date)) / 1000)
                if (!isPlacePermanent(place) && !placeDate) {
                    return Promise.reject("Unable to upload photos for the regular place for the date that does not exist.")
                }

                return onPhotosAdded(agentId, place.id, place.name, path, sendNotification, replaceExisting, placeDate?.album?.id, timestamp, mainPhotoPosition)
            })
        }
    }

    const handleAddressChanged = () => {
        if (onAddressChanged && place) {
            showUpdatePlaceAddressToast(place, onAddressChanged)
        }
    }

    if (!place) {
        return (
            <div className="flex justify-center items-center min-h-[400px]">
                <TailSpin
                    color="black"
                    height={80}
                    width={80} />
            </div>
        )
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <div className="relative mx-2 sm:mx-0 text-gray-700 leading-relaxed">
                <p className="text-justify">
                    {place.excerpt}
                </p>
                {(onAddressChanged || onExcerptRefreshed || onExcerptChanged || onPhotosAdded) && (
                    <div className="flex justify-end space-x-2 mt-2">
                        {onAddressChanged && (
                            <button
                                onClick={handleAddressChanged}
                                className="btn-chip">
                                <LocationEdit size={16} />
                            </button>
                        )}
                        {onExcerptRefreshed && (
                            <button
                                onClick={handleExcerptRefreshed}
                                className="btn-chip">
                                <RefreshCcw size={16} />
                            </button>
                        )}
                        {onExcerptChanged && (
                            <button
                                onClick={handleExcerptChanged}
                                className="btn-chip">
                                <SquarePen size={16} />
                            </button>
                        )}
                        {onPhotosAdded && (
                            <button
                                onClick={handlePhotosAdded}
                                className="btn-chip">
                                <ImagePlus size={16} />
                            </button>
                        )}
                    </div>
                )}
            </div>
            <PlaceMap
                places={[place]}
                placeMainCategorySelector={place => (getPlaceCategory(place, InternalCategoryCategory.MostSpecificWithMetadata) ?? null)}
                onRightClick={onLocationChanged ? ((latitude, longitude) => Promise.resolve(handleLocationUpdated(latitude, longitude))) : undefined} />
        </div>
    )
}
