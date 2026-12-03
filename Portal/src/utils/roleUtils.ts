import type { UserRole } from "../types/CoreSwaggerTypes.ts"

export const hasRole = (roles: UserRole[], role: UserRole): boolean => {
    if (roles.includes(role)) {
        return true
    }

    const roleString = role as string
    if (roleString?.endsWith(".read")) {
        return roles.includes(roleString.replace(".read", ".edit") as UserRole)
    }

    return false
}
