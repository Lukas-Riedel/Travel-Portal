import { Plus } from "lucide-react"

import DocumentCardGrid from "../components/DocumentCardGrid.tsx"
import FloatingButton from "../components/FloatingButton.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useDocuments } from "../hooks/useDocuments.ts"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getNoonTimestamp, isTodayOrFutureDay } from "../utils/timeUtils.ts"

export { loader } from "../loaders/adminDocumentsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.documents" } as const }

export default function AdminDocumentsPage() {
    const { hasRole } = useAuth()
    const { showCreateDocumentToast } = usePredefinedUserInput()

    const { documents, createDocument, removeDocument } = useDocuments()

    const handleDocumentCreated = () => {
        showCreateDocumentToast(async (name, code, issuer, expiration) => {
            if (!expiration) {
                return createDocument(name, code, issuer, undefined)
            }

            if (!isTodayOrFutureDay(expiration)) {
                return Promise.reject("Expiration must be in the future.")
            }

            return createDocument(name, code, issuer, getNoonTimestamp(expiration))
        })
    }

    return hasRole(UserRole.DocumentEdit) && (
        <>
            <DocumentCardGrid
                rowSize={4}
                documents={documents}
                onDocumentRemoved={hasRole(UserRole.DocumentEdit) ? removeDocument : undefined} />
            <FloatingButton
                icon={Plus}
                onClick={handleDocumentCreated} />
        </>
    )
}
