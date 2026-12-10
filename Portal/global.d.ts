export { }

declare global {
    interface ImportMetaEnv {
        readonly SSR: boolean
        readonly DEV: boolean
        readonly VERSION_TAG: string
        readonly APP_NAME: string
        readonly PORTAL_BASE_URL: string
        readonly CORE_BASE_URL: string
        readonly IAM_BASE_URL: string
        readonly FRONTEND_GOOGLE_MAPS_API_KEY: string
        readonly FIREBASE_API_KEY: string
        readonly FIREBASE_VAPID_KEY: string
        readonly FIREBASE_AUTH_DOMAIN: string
        readonly FIREBASE_PROJECT_ID: string
        readonly FIREBASE_STORAGE_BUCKET: string
        readonly FIREBASE_MESSAGING_SENDER_ID: string
        readonly FIREBASE_APP_ID: string
        readonly FIREBASE_MEASUREMENT_ID: string
        readonly MAXIMUM_ALLOWED_TIMESTAMP: string
    }

    interface ImportMeta {
        readonly env: ImportMetaEnv
        glob<T>(pattern: string, options: { eager: true, import: string }): Record<string, T>
    }

    interface Window {
        env?: Record<string, string | undefined>
    }

    const Android: {
        login?: (username: string, password: string) => void
        refreshDevice?: () => void
        share?: (title: string, url: string) => void
    } | undefined
}
