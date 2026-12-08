import { useMemo } from "react"

import { DeviceType } from "../types/CoreSwaggerTypes.ts"
import type { UseLastSeenBridgeXDeviceResult } from "../types/UseLastSeenBridgeXDeviceResult.ts"
import { getLastSeenBridgeXDevice } from "../utils/deviceUtils.ts"
import { useDevices } from "./useDevices.ts"

export const useLastSeenBridgeXDevice = (): UseLastSeenBridgeXDeviceResult => {
    const devices = useDevices({ type: DeviceType.Bridgex })

    return useMemo(() => getLastSeenBridgeXDevice(devices), [devices])
}
