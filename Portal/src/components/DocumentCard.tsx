import { Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"

import { useTimezone } from "../contexts/TimezoneContext.tsx"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import type { Document } from "../types/CoreSwaggerTypes.ts"
import { formatTimestamp } from "../utils/timeUtils.ts"
import Card from "./Card.tsx"
import LoadingCard from "./LoadingCard.tsx"
import PropertyCardContent from "./PropertyCardContent.tsx"

interface DocumentCardProps {
    document: Document | null
    onDocumentRemoved?: (documentId: string) => Promise<void>
}

export default function DocumentCard({ document, onDocumentRemoved }: DocumentCardProps) {
    const { t } = useTranslation()

    const deviceTimezone = useTimezone()
    const { showRemoveDocumentToast } = usePredefinedUserInput()

    const handleDocumentRemoved = () => {
        if (onDocumentRemoved) {
            showRemoveDocumentToast(() => onDocumentRemoved(document!.id))
        }
    }

    const properties = document && ({
        [t("document.label.code")]: document.code,
        [t("document.label.issuer")]: document.issuer,
        [t("document.label.expiration")]: document.expiration && formatTimestamp(document.expiration, t("general.format.date.year.included"), deviceTimezone)
    })

    if (!document) {
        return (
            <LoadingCard />
        )
    }

    return (
        <Card>
            <div className="flex justify-start items-center">
                <span className="text-lg font-semibold">
                    {document.name}
                </span>
                {onDocumentRemoved && (
                    <button
                        onClick={handleDocumentRemoved}
                        className="btn-ghost-danger ml-auto">
                        <Trash2 size={16} />
                    </button>
                )}
            </div>
            <PropertyCardContent properties={properties} />
        </Card>
    )
}