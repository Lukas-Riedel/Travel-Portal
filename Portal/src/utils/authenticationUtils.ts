import type { Credentials } from "../types/Credentials.ts"
import { getEnv } from "./envUtils.ts"

export const GUEST_CREDENTIALS: Credentials = {
    username: getEnv("VITE_DEFAULT_USERNAME") || "",
    password: getEnv("VITE_DEFAULT_PASSWORD") || ""
}