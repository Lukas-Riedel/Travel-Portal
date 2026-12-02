import type { UserRole } from "./CoreSwaggerTypes.ts"

export interface AuthenticatedSession {
    accessToken: string
    roles: UserRole[]
    user: {
        name?: string
    } | null
}
