export interface LanguageConfiguration {
    supportedLanguages: string[]
    defaultLanguage: string
}

export interface ResolveLanguageOptions extends LanguageConfiguration {
    cookieLanguage?: string
    acceptLanguage?: string
}

export function parseLanguageList(value: string | undefined): string[]
export function getLanguageConfiguration(supportedLanguagesValue: string | undefined, defaultLanguageValue: string | undefined): LanguageConfiguration
export function matchSupportedLanguage(candidate: string | undefined, supportedLanguages: string[]): string | undefined
export function parseAcceptLanguage(header: string | undefined): string[]
export function resolveLanguage(options: ResolveLanguageOptions): string
