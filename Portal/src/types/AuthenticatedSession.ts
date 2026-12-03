import type { UserRole } from "./CoreSwaggerTypes.ts"

export interface AuthenticatedSession {
    accessToken: string
    roles: UserRole[]
    user: {
        id?: string
        username?: string
        name?: string
    } | null
}
