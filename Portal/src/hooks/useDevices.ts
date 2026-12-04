import { devicesQuery } from "../queries/devicesQuery.ts"
import type { DeviceType } from "../types/CoreSwaggerTypes.ts"
import type { UseDevicesResults } from "../types/UseDevicesResult.ts"
import { ONE_MINUTE_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

interface UseDevicesProps {
    type?: DeviceType
}

export const useDevices = ({ type }: UseDevicesProps = {}): UseDevicesResults => {
    const { response } = useQuery({
        ...devicesQuery({ type }),
        staleTime: ONE_MINUTE_SECONDS * 1000
    })

    return response
}