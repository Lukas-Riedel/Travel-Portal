import { createDocument, removeDocument } from "../clients/coreClient.ts"
import { documentsQuery } from "../queries/documentsQuery.ts"
import type { UseDocumentsResult } from "../types/UseDocumentsResult.ts"
import { useQuery } from "./useQuery.ts"

export const useDocuments = (): UseDocumentsResult => {
    const { response, revalidateResponse } = useQuery({
        ...documentsQuery(),
    })

    return {
        documents: response,
        createDocument: (name: string, code: string, issuer: string, expiration?: number) => createDocument(name, code, issuer, expiration).then(revalidateResponse),
        removeDocument: (documentId: string) => removeDocument(documentId).then(revalidateResponse)
    }
}
