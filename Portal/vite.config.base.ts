import { reactRouter } from "@react-router/dev/vite"
import { defineConfig, loadEnv } from "vite"
import { VitePWA } from "vite-plugin-pwa"

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');

    return {
        plugins: [
            reactRouter(),
            VitePWA({
                strategies: "injectManifest",
                srcDir: "src",
                filename: "firebase-messaging-sw.js",
                injectManifest: {
                    globPatterns: ["**/*.{js,css,html,ico,png,svg}"],
                    maximumFileSizeToCacheInBytes: 4 * 1024 * 1024
                },
                workbox: {
                    maximumFileSizeToCacheInBytes: 4 * 1024 * 1024
                },
                manifest: {
                    name: "Osobní portál",
                    short_name: "Osobní portál",
                    lang: "cs",
                    start_url: ".",
                    display: "standalone",
                    background_color: "#ffffff",
                    theme_color: "#55acee",
                    icons: [
                        { src: "icon-192.png", sizes: "192x192", type: "image/png" },
                        { src: "icon-512.png", sizes: "512x512", type: "image/png" }
                    ]
                }
            })
        ],
        ssr: {
            noExternal: true,
            external: ["css-tree", "csso", "svgo"]
        },
        define: {
            __PORTAL_BASE_URL__: env.PORTAL_BASE_URL ? JSON.stringify(env.PORTAL_BASE_URL) : "self.env.PORTAL_BASE_URL",
            __FIREBASE_API_KEY__: env.FIREBASE_API_KEY ? JSON.stringify(env.FIREBASE_API_KEY) : "self.env.FIREBASE_API_KEY",
            __FIREBASE_AUTH_DOMAIN__: env.FIREBASE_AUTH_DOMAIN ? JSON.stringify(env.FIREBASE_AUTH_DOMAIN) : "self.env.FIREBASE_AUTH_DOMAIN",
            __FIREBASE_PROJECT_ID__: env.FIREBASE_PROJECT_ID ? JSON.stringify(env.FIREBASE_PROJECT_ID) : "self.env.FIREBASE_PROJECT_ID",
            __FIREBASE_STORAGE_BUCKET__: env.FIREBASE_STORAGE_BUCKET ? JSON.stringify(env.FIREBASE_STORAGE_BUCKET) : "self.env.FIREBASE_STORAGE_BUCKET",
            __FIREBASE_MESSAGING_SENDER_ID__: env.FIREBASE_MESSAGING_SENDER_ID ? JSON.stringify(env.FIREBASE_MESSAGING_SENDER_ID) : "self.env.FIREBASE_MESSAGING_SENDER_ID",
            __FIREBASE_APP_ID__: env.FIREBASE_APP_ID ? JSON.stringify(env.FIREBASE_APP_ID) : "self.env.FIREBASE_APP_ID",
            __FIREBASE_MEASUREMENT_ID__: env.FIREBASE_MEASUREMENT_ID ? JSON.stringify(env.FIREBASE_MEASUREMENT_ID) : "self.env.FIREBASE_MEASUREMENT_ID"
        }
    }
})
