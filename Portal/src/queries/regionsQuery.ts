import { listRegions } from "../clients/coreClient.ts"
import type { CompositeRegion, GeographicalRegion } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

interface RegionsQueryProps {
    name?: string
}

export const regionsQuery = ({ name }: RegionsQueryProps = {}): QueryDefinition<(GeographicalRegion | CompositeRegion)[]> => ({
    queryKey: ["listRegions", name],
    queryFn: () => listRegions({ name })
})
