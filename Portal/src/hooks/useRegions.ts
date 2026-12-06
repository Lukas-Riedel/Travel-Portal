import type { GeoJSON } from "geojson"

import { createCompositeRegion, createGeographicalRegion } from "../clients/coreClient.ts"
import { regionsQuery } from "../queries/regionsQuery.ts"
import type { UseRegionsResult } from "../types/UseRegionsResult.ts"
import { useQuery } from "./useQuery.ts"

interface UseRegionsProps {
    name?: string
}

export const useRegions = ({ name }: UseRegionsProps = {}): UseRegionsResult => {
    const { response, revalidateResponse } = useQuery({
        ...regionsQuery({ name }),
    })

    return {
        regions: response,
        createGeographicalRegion: (name: string, country: string | undefined, category: string, radius: number, geoJson: GeoJSON) => createGeographicalRegion(name, country, category, radius, geoJson, false).then(revalidateResponse),
        createCompositeRegion: (name: string, category: string, includedRegions: string[], excludedRegions?: string[]) => createCompositeRegion(name, category, includedRegions, excludedRegions, false).then(revalidateResponse),
        createOrUpdateGeographicalRegion: (name: string, country: string | undefined, category: string, radius: number, geoJson: GeoJSON) => createGeographicalRegion(name, country, category, radius, geoJson, true).then(revalidateResponse),
        createOrUpdateCompositeRegion: (name: string, category: string, includedRegions: string[], excludedRegions?: string[]) => createCompositeRegion(name, category, includedRegions, excludedRegions, true).then(revalidateResponse)
    }
}
