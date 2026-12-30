import type { UserRole } from "./CoreSwaggerTypes.ts"
import type { Credentials } from "./Credentials.ts"

export interface UseAuthResult {
    hasRole: (role: UserRole) => boolean
    isLoggedIn: boolean
    userId?: string
    username?: string
    login: (credentials: Credentials) => Promise<void>
    logout: () => Promise<void>
}
