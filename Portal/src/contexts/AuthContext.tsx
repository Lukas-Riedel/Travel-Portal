import { jwtDecode, type JwtPayload } from "jwt-decode"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react"

import { loginWithCredentials } from "../clients/serverClient.ts"
import { setAccessTokenResolver } from "../holders/AuthStateHolder.ts"
import type { AuthenticatedSession } from "../types/AuthenticatedSession.ts"
import type { UserRole } from "../types/CoreSwaggerTypes.ts"
import type { Credentials } from "../types/Credentials.ts"
import type { UseAuthResult } from "../types/UseAuthResult.ts"
import { GUEST_CREDENTIALS } from "../utils/authenticationUtils.ts"

interface AccessTokenPayload extends JwtPayload {
    preferred_username?: string
    name?: string
}

const AuthContext = createContext<UseAuthResult | undefined>(undefined)

interface AuthProviderProps {
    children: ReactNode
    initialAuth?: AuthenticatedSession | null
}

export const AuthProvider = ({ children, initialAuth }: AuthProviderProps) => {
    const [auth, setAuth] = useState(initialAuth ?? null)
    const accessToken = auth?.accessToken
    const roles = auth?.roles ?? []

    useEffect(() => {
        setAccessTokenResolver(() => accessToken)
    }, [accessToken])

    const login = useCallback(async ({ username, password }: Credentials) => {
        if (typeof Android !== "undefined" && Android.login) {
            Android.login(username, password)
        }

        setAuth(await loginWithCredentials({ username, password }))
    }, [])

    const decodedAccessToken = useMemo(() => {
        if (!accessToken) {
            return null
        }

        try {
            return jwtDecode<AccessTokenPayload>(accessToken)
        }
        catch {
            return null
        }
    }, [accessToken])

    const isLoggedIn = useMemo(() =>
        !!(decodedAccessToken?.preferred_username && decodedAccessToken.preferred_username !== GUEST_CREDENTIALS.username),
    [decodedAccessToken])

    const username = useMemo(() => decodedAccessToken?.name ?? null, [decodedAccessToken])

    const hasRole = useCallback((role: UserRole) => {
        if (roles.includes(role)) {
            return true
        }

        const roleString = role as string
        if (roleString?.endsWith(".read")) {
            return roles.includes(roleString.replace(".read", ".edit") as UserRole)
        }

        return false
    }, [roles])

    return (
        <AuthContext.Provider value={{
            accessToken,
            hasRole,
            isLoggedIn,
            username: isLoggedIn ? username ?? undefined : undefined,
            login,
            logout: async () => {
                setAuth(await loginWithCredentials(GUEST_CREDENTIALS))
            }
        }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = (): UseAuthResult => {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error("useAuth must be used within AuthProvider")
    }
    return context
}