let languageResolver: () => string | undefined = () => undefined

export const setLanguageResolver = (resolver: () => string | undefined) => {
    languageResolver = resolver
}

export const getLanguage = (): string | undefined => languageResolver()
