import fs from "node:fs"
import path from "node:path"

import { logger } from "./logger.js"

export const loadClientEnv = () => {
    try {
        const envPath = path.join(process.cwd(), "build/client/env.js")
        if (fs.existsSync(envPath)) {
            const fileContent = fs.readFileSync(envPath, "utf8")
            const match = fileContent.match(/const\s+envValues\s*=\s*({[\s\S]*?^\s*})/m)
            if (match) {
                const envObj = JSON.parse(match[1])
                for (const [key, value] of Object.entries(envObj)) {
                    process.env[key] = value
                }
                logger.info("Successfully loaded env.js into process.env.")
            }
            else {
                logger.warn("Found env.js, but could not find the envValues object in it. Client environment was not loaded.")
            }
        }
    }
    catch (error) {
        logger.error("Failed to load env.js into process.env.", error)
    }
}
