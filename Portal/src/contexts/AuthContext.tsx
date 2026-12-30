import { jwtDecode, type JwtPayload } from "jwt-decode"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react"

import { loginWithCredentials, logout as logoutFromServer, refreshSession } from "../clients/serverClient.ts"
import { setAccessTokenRefresher, setAccessTokenResolver } from "../holders/AuthStateHolder.ts"
import type { AuthenticatedSession } from "../types/AuthenticatedSession.ts"
import type { UserRole } from "../types/CoreSwaggerTypes.ts"
import type { Credentials } from "../types/Credentials.ts"
import type { UseAuthResult } from "../types/UseAuthResult.ts"
import { hasRole as hasRoleIn } from "../utils/roleUtils.ts"

interface AccessTokenPayload extends JwtPayload {
    preferred_username?: string
    name?: string
}

const AuthContext = createContext<UseAuthResult | undefined>(undefined)

interface AuthProviderProps {
    children: ReactNode
    initialAuth?: AuthenticatedSession | null
    defaultUsername: string
}

export const AuthProvider = ({ children, initialAuth, defaultUsername }: AuthProviderProps) => {
    const [auth, setAuth] = useState(initialAuth ?? null)
    const accessToken = auth?.accessToken
    const roles = auth?.roles ?? []

    useEffect(() => {
        setAuth(initialAuth ?? null)
    }, [initialAuth])

    useEffect(() => {
        setAccessTokenResolver(() => accessToken)
    }, [accessToken])

    useEffect(() => {
        setAccessTokenRefresher(async () => {
            const refreshedAuth = await refreshSession()

            // Applied immediately so the retried request does not wait for the effect above.
            setAccessTokenResolver(() => refreshedAuth.accessToken)
            setAuth(refreshedAuth)

            return refreshedAuth.accessToken
        })

        return () => setAccessTokenRefresher(undefined)
    }, [])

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
        !!(decodedAccessToken?.preferred_username && decodedAccessToken.preferred_username !== defaultUsername),
    [decodedAccessToken, defaultUsername])

    const username = useMemo(() => decodedAccessToken?.name ?? null, [decodedAccessToken])

    const hasRole = useCallback((role: UserRole) => hasRoleIn(roles, role), [roles])

    return (
        <AuthContext.Provider value={{
            hasRole,
            isLoggedIn,
            userId: isLoggedIn ? decodedAccessToken?.sub : undefined,
            username: isLoggedIn ? username ?? undefined : undefined,
            login,
            logout: async () => setAuth(await logoutFromServer())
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
