import { useAppNavigate } from "../hooks/useAppNavigate"
import type { Category } from "../types/CoreSwaggerTypes"
import type { Place } from "../types/CoreSwaggerTypes.ts"
import Map from "./LazyMap"

interface PlaceMapProps {
    places: Place[] | null
    placeMainCategorySelector?: (place: Place) => Category | null
    onRightClick?: (latitude: number, longitude: number) => Promise<void>
}

export default function PlaceMap({ places, placeMainCategorySelector, onRightClick }: PlaceMapProps) {
    const navigate = useAppNavigate()

    return (
        <Map
            points={places?.map(place => ({
                name: place.name,
                latitude: place.latitude,
                longitude: place.longitude,
                color: placeMainCategorySelector?.(place)?.metadata?.color,
                unicode: placeMainCategorySelector?.(place)?.metadata?.unicode,
                onClick: () => Promise.resolve(navigate(place))
            }))}
            onRightClick={onRightClick} />
    )
}