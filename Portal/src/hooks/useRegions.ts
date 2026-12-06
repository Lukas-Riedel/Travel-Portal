import type { GeoJSON } from "geojson"

import { createCompositeRegion, createGeographicalRegion } from "../clients/coreClient.ts"
import { regionsQuery } from "../queries/regionsQuery.ts"
import type { UseRegionsResult } from "../types/UseRegionsResult.ts"
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

interface UseRegionsProps {
    name?: string
    enabled?: boolean
}

export const useRegions = ({ name, enabled }: UseRegionsProps = {}): UseRegionsResult => {
    const { response, refetchResponse } = useQuery({
        ...regionsQuery({ name }),
        staleTime: ONE_DAY_SECONDS * 1000,
        enabled
    })

    return {
        regions: response,
        createGeographicalRegion: (name: string, country: string | undefined, category: string, radius: number, geoJson: GeoJSON) => createGeographicalRegion(name, country, category, radius, geoJson, false).then(refetchResponse),
        createCompositeRegion: (name: string, category: string, includedRegions: string[], excludedRegions?: string[]) => createCompositeRegion(name, category, includedRegions, excludedRegions, false).then(refetchResponse),
        createOrUpdateGeographicalRegion: (name: string, country: string | undefined, category: string, radius: number, geoJson: GeoJSON) => createGeographicalRegion(name, country, category, radius, geoJson, true).then(refetchResponse),
        createOrUpdateCompositeRegion: (name: string, category: string, includedRegions: string[], excludedRegions?: string[]) => createCompositeRegion(name, category, includedRegions, excludedRegions, true).then(refetchResponse)
    }
}
