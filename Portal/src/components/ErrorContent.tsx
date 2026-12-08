import { useTranslation } from "react-i18next"
import { isRouteErrorResponse, useRouteError } from "react-router"

export default function ErrorContent() {
    const error = useRouteError()
    const { t } = useTranslation()

    const status = isRouteErrorResponse(error) ? error.status : undefined
    const detail = import.meta.env.DEV && error instanceof Error ? error.stack : undefined

    return (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
            {status && (
                <span className="text-5xl font-bold text-gray-300">
                    {status}
                </span>
            )}
            <h1 className="text-xl font-semibold">
                {t([`error.title.${status}`, "error.title.default"])}
            </h1>
            <p className="text-gray-600">
                {t([`error.message.${status}`, "error.message.default"])}
            </p>
            {detail && (
                <pre className="mt-4 max-w-full overflow-auto rounded bg-gray-100 p-3 text-left text-xs">
                    {detail}
                </pre>
            )}
        </div>
    )
}
