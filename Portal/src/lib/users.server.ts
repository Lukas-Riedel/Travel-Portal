import { getIamResponseWithClientCredentials, listUsersWithRole as listIamUsersWithRole } from "../../server/iamClient.js"
import type { User, UserRole } from "../types/CoreSwaggerTypes.ts"

const TOKEN_EXPIRATION_MARGIN_MILLISECONDS = 30_000

let cachedServiceToken: { accessToken: string, expiresAt: number } | undefined

const getServiceAccessToken = async (): Promise<string> => {
    if (cachedServiceToken && cachedServiceToken.expiresAt > Date.now()) {
        return cachedServiceToken.accessToken
    }

    const { accessToken, expiresIn } = await getIamResponseWithClientCredentials(process.env.PORTAL_CLIENT_ID!, process.env.PORTAL_CLIENT_SECRET!)
    cachedServiceToken = { accessToken, expiresAt: Date.now() + expiresIn * 1000 - TOKEN_EXPIRATION_MARGIN_MILLISECONDS }
    return accessToken
}

export const listUsersWithRole = async (role: UserRole): Promise<User[]> =>
    listIamUsersWithRole(role, await getServiceAccessToken())
