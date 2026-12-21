import { useTranslation } from "react-i18next"

import type { UseIsDataLanguageResult } from "../types/UseIsDataLanguageResult.ts"
import { getEnv } from "../utils/envUtils.ts"

const getBaseLanguage = (language: string | undefined) => language?.split("-")[0]

export const useIsDataLanguage = (): UseIsDataLanguageResult => {
    const { i18n } = useTranslation()
    const dataLanguage = getBaseLanguage(getEnv("DATA_LANGUAGE"))

    return !dataLanguage || getBaseLanguage(i18n.resolvedLanguage ?? i18n.language) === dataLanguage
}
