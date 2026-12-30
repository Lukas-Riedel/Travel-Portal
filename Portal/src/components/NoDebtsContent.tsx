import { Laugh } from "lucide-react"
import { useTranslation } from "react-i18next"

export default function NoDebtsContent() {
    const { t } = useTranslation()

    return (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Laugh
                size={64}
                className="text-gray-300" />
            <h1 className="text-xl font-semibold">
                {t("debt.empty.title")}
            </h1>
            <p className="text-gray-600">
                {t("debt.empty.message")}
            </p>
        </div>
    )
}
