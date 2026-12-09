import { createInstance, type i18n as I18n } from "i18next"

// Every locales/<language>/common.json is registered automatically, so a new language only needs its translation file.
const localeModules = import.meta.glob<Record<string, unknown>>("./locales/*/common.json", { eager: true, import: "default" })

const resources = Object.fromEntries(
    Object.entries(localeModules).map(([path, common]) => [path.split("/")[2]!, { common }])
)

// The instance is created per request (server) or per language (client), because the global singleton would be shared by concurrent SSR requests.
export const createI18n = (language: string | undefined, defaultLanguage: string | undefined): I18n => {
    const instance = createInstance()
    instance.init({
        resources,
        lng: language,
        fallbackLng: defaultLanguage ? [defaultLanguage] : Object.keys(resources),
        ns: ["common"],
        defaultNS: "common",
        initAsync: false,
        interpolation: {
            escapeValue: false
        }
    })

    return instance
}
