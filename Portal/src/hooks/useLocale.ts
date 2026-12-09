import { cs, enGB } from "date-fns/locale"
import { useTranslation } from "react-i18next"

import type { UseLocaleResult } from "../types/UseLocaleResult.ts"
import { getEnv } from "../utils/envUtils.ts"

const locales: Record<string, UseLocaleResult> = {
    cs: cs,
    en: enGB
}

const getLocale = (language: string | undefined) => locales[language?.split("-")[0] ?? ""]

export const useLocale = (): UseLocaleResult => {
    const { i18n } = useTranslation()
    const locale = getLocale(i18n.language) ?? getLocale(getEnv("DEFAULT_LANGUAGE"))
    if (!locale) {
        throw new Error(`No date-fns locale is registered for the language '${i18n.language}' or the default language '${getEnv("DEFAULT_LANGUAGE")}'.`)
    }

    return locale
};
