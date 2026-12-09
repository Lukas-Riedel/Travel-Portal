const normalizeTag = value => typeof value === "string" ? value.trim().toLowerCase().replace("_", "-") : ""

export const parseLanguageList = value => (value ?? "")
    .split(",")
    .map(normalizeTag)
    .filter(Boolean)

export const getLanguageConfiguration = (supportedLanguagesValue, defaultLanguageValue) => {
    const supportedLanguages = parseLanguageList(supportedLanguagesValue)
    const configuredDefault = normalizeTag(defaultLanguageValue)
    const defaultLanguage = supportedLanguages.includes(configuredDefault)
        ? configuredDefault
        : supportedLanguages[0] ?? configuredDefault

    return {
        supportedLanguages: supportedLanguages.length || !defaultLanguage ? supportedLanguages : [defaultLanguage],
        defaultLanguage
    }
}

export const matchSupportedLanguage = (candidate, supportedLanguages) => {
    const tag = normalizeTag(candidate)
    if (!tag) {
        return undefined
    }

    if (supportedLanguages.includes(tag)) {
        return tag
    }

    const primaryTag = tag.split("-")[0]
    return supportedLanguages.find(language => language === primaryTag)
}

// Returns the language tags of the Accept-Language header ordered by their quality, the tags with the zero quality and the wildcard are skipped.
export const parseAcceptLanguage = header => {
    if (!header) {
        return []
    }

    return header
        .split(",")
        .map((part, index) => {
            const [tag, ...parameters] = part.split(";")
            const qualityParameter = parameters.map(parameter => parameter.trim()).find(parameter => parameter.startsWith("q="))
            const quality = qualityParameter ? Number(qualityParameter.slice(2)) : 1
            return { tag: normalizeTag(tag), quality, index }
        })
        .filter(({ tag, quality }) => tag && tag !== "*" && quality > 0)
        .sort((a, b) => b.quality - a.quality || a.index - b.index)
        .map(({ tag }) => tag)
}

export const resolveLanguage = ({ cookieLanguage, acceptLanguage, supportedLanguages, defaultLanguage }) => {
    for (const candidate of [cookieLanguage, ...parseAcceptLanguage(acceptLanguage)]) {
        const language = matchSupportedLanguage(candidate, supportedLanguages)
        if (language) {
            return language
        }
    }

    return defaultLanguage
}
