import "yet-another-react-lightbox/styles.css"
import "yet-another-react-lightbox/plugins/counter.css"

import { ExternalLink, Images, RefreshCcw } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { TailSpin } from "react-loader-spinner"
import Lightbox, { type SlideImage } from "yet-another-react-lightbox"
import Counter from "yet-another-react-lightbox/plugins/counter"
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen"

import { useTimezone } from "../contexts/TimezoneContext.tsx"
import { usePlaceAlbumPhotos } from "../hooks/usePlaceAlbumPhotos.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import type { Place } from "../types/CoreSwaggerTypes.ts"
import type { Album, Date } from "../types/CoreSwaggerTypes.ts"
import { InternalCategoryCategory } from "../types/InternalCategoryCategory.ts"
import { getPlaceCategory } from "../utils/placeUtils.ts"
import { formatTimestamp } from "../utils/timeUtils.ts"
import AppLink from "./AppLink.tsx"
import PhotoTile from "./PhotoTile.tsx"

interface DateTileProps {
    place: Place | null
    date: Date | null
    onAlbumRefreshed?: (albumId: string) => Promise<Album>
}

export default function DateTile({ place, date, onAlbumRefreshed }: DateTileProps) {
    const { t } = useTranslation()
    const deviceTimezone = useTimezone()
    const { showRefreshAlbumToast } = usePredefinedUserInput()
    const photos = usePlaceAlbumPhotos(place?.id, date?.album?.id)

    const [isLoading, setIsLoading] = useState(false)
    const [isGalleryOpen, setIsGalleryOpen] = useState(false)
    const [images, setImages] = useState<SlideImage[]>([])

    useEffect(() => {
        if (isLoading && photos && photos.length > 0) {
            setImages(photos.map(photo => ({ src: photo.url + "=d" })))
            setIsLoading(false)
            setIsGalleryOpen(true)
        }
    }, [photos, isLoading])

    const openGallery = () => {
        if (photos && photos.length > 0) {
            setImages(photos.map(photo => ({ src: photo.url + "=d" })))
            setIsGalleryOpen(true)
        }
        else {
            setIsLoading(true)
        }
    }

    const handleAlbumRefreshed = () => {
        if (date?.album?.id && onAlbumRefreshed) {
            showRefreshAlbumToast(() => onAlbumRefreshed(date.album!.id))
        }
    }

    return (
        <div>
            <PhotoTile
                src={date?.album?.mainImageUrl ?? null}
                firstLineText={place?.name}
                secondLineText={date ? formatTimestamp(date.start, t("general.format.date.year.included"), place?.timezone ?? deviceTimezone) : undefined}
                categories={place ? [getPlaceCategory(place, InternalCategoryCategory.MostSpecificWithMetadata)].filter((c): c is NonNullable<typeof c> => c != null) : undefined}
                onClick={openGallery} />
            {onAlbumRefreshed && date?.album && (
                <div className="flex justify-center gap-2 mt-2">
                    <a
                        href={date.album.permalink}
                        className="btn-pill"
                        target="_blank"
                        rel="noopener noreferrer">
                        <ExternalLink size={16} />
                    </a>
                    {place && (
                        <AppLink
                            to={{ place, album: date.album! }}
                            className="btn-pill">
                            <Images size={16} />
                        </AppLink>
                    )}
                    {onAlbumRefreshed != null && (
                        <button
                            onClick={handleAlbumRefreshed}
                            className="btn-pill">
                            <RefreshCcw size={16} />
                        </button>
                    )}
                </div>
            )}
            {isLoading && (
                <div style={{
                    position: "fixed",
                    top: 0,
                    left: 0,
                    width: "100vw",
                    height: "100vh",
                    backgroundColor: "rgba(0, 0, 0, 0.6)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 9999
                }}>
                    <TailSpin
                        color="#ffffff"
                        height={80}
                        width={80} />
                </div>
            )}
            <Lightbox
                open={isGalleryOpen}
                close={() => setIsGalleryOpen(false)}
                slides={images}
                plugins={[Counter, Fullscreen]} />
        </div>
    )
}