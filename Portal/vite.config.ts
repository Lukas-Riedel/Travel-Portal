import { defineConfig, mergeConfig } from "vite"

import baseConfig from "./vite.config.base.ts"

export default defineConfig(async (configEnv) => {
    const base = typeof baseConfig === "function" ? baseConfig(configEnv) : baseConfig
    
    if (configEnv.mode === "development") {
        try {
            const devConfigModule = await import("./vite.config.development.ts")
            const devConfig = devConfigModule.default
            const dev = typeof devConfig === "function" ? devConfig(configEnv) : devConfig
            return mergeConfig(base, dev)
        } catch {
            // Dev config not found (e.g. in Docker build) - safely ignore and use base
        }
    }
    
    return base
})
