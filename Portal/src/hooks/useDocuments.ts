import { createDocument, removeDocument } from "../clients/coreClient.ts"
import { documentsQuery } from "../queries/documentsQuery.ts"
import type { UseDocumentsResult } from "../types/UseDocumentsResult.ts"
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

interface UseDocumentsProps {
    enabled?: boolean
}

export const useDocuments = ({ enabled }: UseDocumentsProps = {}): UseDocumentsResult => {
    const { response, refetchResponse } = useQuery({
        ...documentsQuery(),
        staleTime: ONE_DAY_SECONDS * 1000,
        enabled
    })

    return {
        documents: response,
        createDocument: (name: string, code: string, issuer: string, expiration?: number) => createDocument(name, code, issuer, expiration).then(refetchResponse),
        removeDocument: (documentId: string) => removeDocument(documentId).then(refetchResponse)
    }
}
