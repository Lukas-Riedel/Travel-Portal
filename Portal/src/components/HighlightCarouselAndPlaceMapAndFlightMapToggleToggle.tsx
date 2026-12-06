import { Images, Map as MapIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import type { Place } from "../types/CoreSwaggerTypes.ts"
import type { Airport, Category, Flight, Highlight, HighlightTier, Photo } from "../types/CoreSwaggerTypes.ts"
import type { Highlightable } from "../types/Highlightable.ts"
import type { UseDevicesResults } from "../types/UseDevicesResult.ts"
import { getCurrentOrMaximumAllowedTimestamp } from "../utils/timeUtils.ts"
import HighlightCarousel from "./HighlightCarousel.tsx"
import PlaceMapAndFlightMapToggle from "./PlaceMapAndFlightMapToggle.tsx"

interface HighlightCarouselAndPlaceMapAndFlightMapToggleToggleProps {
    entity: Highlightable | null
    places: Place[] | null
    onlineAgents: UseDevicesResults
    flights?: Flight[] | null
    placeMainCategorySelector?: (place: Place) => Category | null
    airportMainCategorySelector?: (airport: Airport) => Category | null
    onPhotoReplaced?: (agentId: string, placeId: string, albumId: string, placeName: string, photoId: string, path: string, sendNotification: boolean) => Promise<void>
    onPhotoFlagged?: (agentId: string, albumName: string, photo: Photo, sendNotification: boolean) => Promise<void>
    onPhotoCorrected?: (placeId: string, albumId: string, fileName: string, base64Data: string, photoId: string) => Promise<Photo>
    onHighlightRemoved?: (highlightId: string) => Promise<void>
    onMainHighlightUpdated?: (highlightId: string) => Promise<Highlightable>
    onHighlightTierUpdated?: (highlightId: string, tier: HighlightTier) => Promise<Highlight>
    onRightClick?: (latitude: number, longitude: number) => Promise<void>
}

export default function HighlightCarouselAndPlaceMapAndFlightMapToggleToggle({ entity, places, onlineAgents, flights, placeMainCategorySelector, airportMainCategorySelector, onPhotoReplaced, onPhotoFlagged, onPhotoCorrected, onHighlightRemoved, onMainHighlightUpdated, onHighlightTierUpdated, onRightClick }: HighlightCarouselAndPlaceMapAndFlightMapToggleToggleProps) {
    const [showMap, setShowMap] = useState(false)
    const [height, setHeight] = useState(0)
    const carouselRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        const carouselElement = carouselRef.current
        if (!carouselElement) {
            return
        }

        const updateHeight = () => {
            const renderedCarousel = carouselElement.firstElementChild
            const renderedHeight = renderedCarousel instanceof HTMLElement
                ? renderedCarousel.getBoundingClientRect().height
                : 0
            const width = carouselElement.getBoundingClientRect().width
            const nextHeight = Math.ceil(renderedHeight || (width * 2) / 3)

            setHeight(previousHeight => previousHeight === nextHeight ? previousHeight : nextHeight)
        }

        const resizeObserver = new ResizeObserver(updateHeight)
        resizeObserver.observe(carouselElement)
        updateHeight()

        return () => resizeObserver.disconnect()
    }, [])

    const filteredHighlights = entity?.highlights?.filter(highlight => (highlight.photo.timestamp ?? 0) < getCurrentOrMaximumAllowedTimestamp()) ?? []
    if (entity && (!Array.isArray(entity.highlights) || filteredHighlights.length === 0)) {
        return (
            <div className="w-full [aspect-ratio:3/2] my-4">
                <PlaceMapAndFlightMapToggle
                    places={places}
                    flights={flights}
                    placeMainCategorySelector={placeMainCategorySelector}
                    airportMainCategorySelector={airportMainCategorySelector}
                    onRightClick={onRightClick} />
            </div>
        )
    }

    return (
        <div className="relative w-full my-4">
            <div
                ref={carouselRef}
                style={showMap ? { position: "absolute", left: "-9999px", top: 0, width: "100%" } : { width: "100%" }}>
                <HighlightCarousel
                    place={undefined}
                    onlineAgents={onlineAgents}
                    highlights={entity && filteredHighlights}
                    onPhotoReplaced={onPhotoReplaced}
                    onPhotoFlagged={onPhotoFlagged}
                    onPhotoCorrected={onPhotoCorrected}
                    onHighlightRemoved={onHighlightRemoved}
                    onMainHighlightUpdated={onMainHighlightUpdated}
                    onHighlightTierUpdated={onHighlightTierUpdated} />
            </div>
            {showMap && (
                <div style={{ height, width: "100%" }}>
                    <PlaceMapAndFlightMapToggle
                        places={places}
                        flights={flights}
                        placeMainCategorySelector={placeMainCategorySelector}
                        airportMainCategorySelector={airportMainCategorySelector}
                        onRightClick={onRightClick} />
                </div>
            )}
            {entity && places && (
                <button
                    onClick={() => setShowMap(previous => !previous)}
                    className="absolute bottom-3 right-3 btn-chip">
                    {showMap ? (
                        <Images size={16} />
                    ) : (
                        <MapIcon size={16} />
                    )}
                </button>
            )}
        </div>
    )
}
