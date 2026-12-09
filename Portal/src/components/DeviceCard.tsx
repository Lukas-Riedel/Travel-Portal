import { FolderSync } from "lucide-react"
import { useTranslation } from "react-i18next"

import { useTimezone } from "../contexts/TimezoneContext.tsx"
import type { Device } from "../types/CoreSwaggerTypes.ts"
import { isDeviceOnline } from "../utils/deviceUtils.ts"
import { formatDeviceType } from "../utils/formattingUtils.ts"
import { formatTimestamp } from "../utils/timeUtils.ts"
import Card from "./Card.tsx"
import LoadingCard from "./LoadingCard.tsx"
import PropertyCardContent from "./PropertyCardContent.tsx"

interface SynchronizedFolder {
    path: string
    expiration: number
}

interface DeviceCardProps {
    device: Device | null
    onFolderSynchronizationRequested?: (deviceId: string) => void
}

export default function DeviceCard({ device, onFolderSynchronizationRequested }: DeviceCardProps) {
    const { t } = useTranslation()

    const deviceTimezone = useTimezone()

    const isOnline = device ? isDeviceOnline(device) : false

    const handleFolderSynchronizedRequested = () => {
        if (onFolderSynchronizationRequested) {
            onFolderSynchronizationRequested(device!.id)
        }
    }

    const properties = device && ({
        [t("device.label.type")]: formatDeviceType(device.type),
        [t("device.label.status")]: (
            <span className={isOnline ? "text-green-600" : "text-red-600"}>
                {isOnline ? t("device.label.online") : t("device.label.offline")}
            </span>
        ),
        [t("device.label.lastSeen")]: !isOnline && formatTimestamp(device.lastSeen, t("general.format.datetime.year.excluded"), deviceTimezone),
        [t("device.label.synchronizedFolders")]: device.data?.synchronizedFolders?.length && (
            <ul className="list-disc list-inside">
                {device.data.synchronizedFolders.map((folder: SynchronizedFolder) => (
                    <li className="break-all whitespace-normal font-mono">
                        {formatTimestamp(folder.expiration, t("general.format.datetime.year.included"), deviceTimezone)} - {decodeURIComponent(folder.path)}
                    </li>))}
            </ul>
        )
    })

    if (!device) {
        return (
            <LoadingCard />
        )
    }

    return (
        <Card className="relative">
            <div className="text-lg font-semibold">
                {device.name}
            </div>
            <PropertyCardContent properties={properties} />
            {onFolderSynchronizationRequested && isOnline && (
                <button
                    onClick={handleFolderSynchronizedRequested}
                    className="absolute bottom-2 right-2 btn-ghost-success">
                    <FolderSync size={16} />
                </button>
            )}
        </Card>
    )
}