import { devicesQuery } from "../queries/devicesQuery.ts"
import type { DeviceType } from "../types/CoreSwaggerTypes.ts"
import type { UseDevicesResults } from "../types/UseDevicesResult.ts"
import { useQuery } from "./useQuery.ts"

interface UseDevicesProps {
    type?: DeviceType
}

export const useDevices = ({ type }: UseDevicesProps = {}): UseDevicesResults => {
    const { response } = useQuery({
        ...devicesQuery({ type }),
    })

    return response
}