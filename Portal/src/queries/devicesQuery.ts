import { listDevices } from "../clients/coreClient.ts"
import type { Device, DeviceType } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

interface DevicesQueryProps {
    type?: DeviceType
}

export const devicesQuery = ({ type }: DevicesQueryProps = {}): QueryDefinition<Device[]> => ({
    queryKey: ["listDevices", type ?? ""],
    queryFn: () => listDevices({ type })
})
