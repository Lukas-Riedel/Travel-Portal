import { DeviceType } from "../types/CoreSwaggerTypes"
import type { UseDevicesResults } from "../types/UseDevicesResult"
import { isDeviceOnline } from "../utils/deviceUtils"
import { useDevices } from "./useDevices"

export const useOnlineAgents = (): UseDevicesResults => useDevices({ type: DeviceType.Agent })?.filter(isDeviceOnline) ?? null