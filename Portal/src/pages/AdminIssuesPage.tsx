import {
    createGeographicalExtensionRegion,
    listRegularPlaces,
    logFlight,
    refreshPlaceAlbum,
    removeCandidatePlace,
    replaceFitness,
    updateCategoryMetadata,
    updatePlaceCountry
} from "../clients/coreClient.ts"
import DataConsistencyIssueCardGrid from "../components/DataConsistencyIssueCardGrid.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useAirlines } from "../hooks/useAirlines.ts"
import { useAirports } from "../hooks/useAirports.ts"
import { useDataConsistencyIssues } from "../hooks/useDataConsistencyIssues.ts"
import { useEvents } from "../hooks/useEvents.ts"
import { PlaceIncludedEntity, UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"

export { loader } from "../loaders/adminIssuesLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.issues" } as const }

export default function AdminIssuesPage() {
    const { hasRole } = useAuth()
    const { publishAllAlbumsInvalidatedEvent } = useEvents()

    const { airlines, createAirlineCode, updateAirlineLogo } = useAirlines()
    const { updateAirportLongName, updateAirportCountry } = useAirports()
    const dataConsistencyIssues = useDataConsistencyIssues()

    return hasRole(UserRole.MonitoringRead) && (
        <DataConsistencyIssueCardGrid
            dataConsistencyIssues={dataConsistencyIssues}
            airlines={airlines}
            rowSize={4}
            columnSize={8}
            onAirlineCodeAssigned={createAirlineCode}
            onFitnessReplaced={replaceFitness}
            onAirlineLogoChanged={updateAirlineLogo}
            onAirportNameChanged={updateAirportLongName}
            onAllAlbumsInvalidated={publishAllAlbumsInvalidatedEvent}
            onPhotoInvalidated={photoId => listRegularPlaces({ photoId: photoId, include: [PlaceIncludedEntity.Dates] })
                .then(places => (Promise.all(places.flatMap(place => (place.dates ?? []).flatMap(date => date.album ? [refreshPlaceAlbum(place.id, date.album.id)] : []))), undefined))}
            onGeographicalExtensionCategoryAdded={createGeographicalExtensionRegion}
            onPlaceRemoved={removeCandidatePlace}
            onFlightLogged={logFlight}
            onCategoryMetadataChanged={updateCategoryMetadata}
            onPlaceCountryChanged={updatePlaceCountry}
            onAirportCountryChanged={updateAirportCountry} />
    )
}
