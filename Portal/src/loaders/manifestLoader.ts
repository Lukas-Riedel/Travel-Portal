import { createI18n } from "../i18n.ts"
import type { LoaderContext } from "../types/LoaderContext.ts"

interface LoaderProps {
    context: LoaderContext
}

export function loader({ context }: LoaderProps): Response {
    const i18n = createI18n(context.language, process.env.DEFAULT_LANGUAGE)
    const name = i18n.t("general.metadata.title")

    return Response.json({
        name,
        short_name: name,
        lang: i18n.resolvedLanguage,
        start_url: ".",
        scope: "/",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#55acee",
        icons: [
            { src: "icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "icon-512.png", sizes: "512x512", type: "image/png" }
        ]
    }, {
        headers: {
            "Content-Type": "application/manifest+json",
            "Cache-Control": "no-cache",
            "Vary": "Accept-Language, Cookie"
        }
    })
}
