import fs from "node:fs"
import path from "node:path"

export const loadClientEnv = () => {
    try {
        const envPath = path.join(process.cwd(), "build/client/env.js")
        if (fs.existsSync(envPath)) {
            const fileContent = fs.readFileSync(envPath, "utf8")
            const match = fileContent.match(/window\.env\s*=\s*({[\s\S]*?});?/)
            if (match) {
                const envObj = JSON.parse(match[1])
                for (const [key, value] of Object.entries(envObj)) {
                    process.env[key] = value
                }
                console.log("Successfully loaded env.js into process.env.")
            }
        }
    }
    catch (error) {
        console.error("Failed to load env.js into process.env.", error)
    }
}
