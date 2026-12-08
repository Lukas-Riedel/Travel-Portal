import type { AxiosInstance } from "axios"
import axios from "axios"

import type { AuthenticatedSession } from "../types/AuthenticatedSession.ts"
import type { Credentials } from "../types/Credentials.ts"

export const loginWithCredentials = async (credentials: Credentials): Promise<AuthenticatedSession> =>
    serverClient.post<AuthenticatedSession>("auth/login", credentials).then(response => response.data)

export const refreshSession = async (): Promise<AuthenticatedSession> =>
    serverClient.post<AuthenticatedSession>("auth/refresh").then(response => response.data)

export const logout = async (): Promise<AuthenticatedSession> =>
    serverClient.post<AuthenticatedSession>("auth/logout").then(response => response.data)

const serverClient: AxiosInstance = axios.create({
    baseURL: "/",
    withCredentials: true,
    headers: {
        "Content-Type": "application/json"
    }
})
