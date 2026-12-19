import DeviceCardGrid from "../components/DeviceCardGrid.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useDevices } from "../hooks/useDevices.ts"
import { useEvents } from "../hooks/useEvents.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { DeviceType, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getNoonTimestamp, isTodayOrFutureDay } from "../utils/timeUtils.ts"

export { loader } from "../loaders/adminDevicesLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.devices" } as const }

export default function AdminDevicesPage() {
    const { hasRole } = useAuth()
    const { publishFolderSynchronizationRequestedEvent } = useEvents()
    const { showSynchronizePhotosToast } = usePredefinedUserInput()

    const devices = useDevices({ type: DeviceType.Agent })

    const handleFolderSynchronizationRequested = (agentId: string) => {
        showSynchronizePhotosToast((path, expiration) => {
            if (!isTodayOrFutureDay(expiration)) {
                return Promise.reject("Expiration must be in the future.")
            }

            return publishFolderSynchronizationRequestedEvent(agentId, path, getNoonTimestamp(expiration))
        })
    }

    return hasRole(UserRole.DeviceRead) && (
        <DeviceCardGrid
            devices={devices}
            rowSize={4}
            onFolderSynchronizationRequested={hasRole(UserRole.PlaceAlbumEdit) ? handleFolderSynchronizationRequested : undefined} />
    )
}
