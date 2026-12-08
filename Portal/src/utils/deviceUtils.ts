import type { BridgeXDeviceData } from "../types/BridgeXDeviceData.ts"
import { type Device, DeviceType } from "../types/CoreSwaggerTypes.ts"
import type { SpecificDevice } from "../types/SpecificDevice.ts"
import { getCurrentTimestamp } from "./timeUtils.ts"

const AGENT_ONLINE_STATUS_THRESHOLD_SECONDS = 60

export function isDeviceOnline(device: Device): boolean {
    if (device.type === DeviceType.Agent) {
        return device.lastSeen + AGENT_ONLINE_STATUS_THRESHOLD_SECONDS > getCurrentTimestamp()
    }

    // TODO: Implement the logic for other device types.
    return true
}

export function getLastSeenBridgeXDevice(devices: Device[] | null | undefined): SpecificDevice<BridgeXDeviceData> | undefined {
    return devices
        ?.filter(device => device.data && device.data.latitude && device.data.longitude && device.data.address)
        ?.reduce<SpecificDevice<BridgeXDeviceData> | undefined>((lastSeenCandidate, current) => (!lastSeenCandidate || current.lastSeen > lastSeenCandidate.lastSeen ? current as SpecificDevice<BridgeXDeviceData> : lastSeenCandidate), undefined)
}