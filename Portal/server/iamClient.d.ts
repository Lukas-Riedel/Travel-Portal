export interface IamClientCredentialsResponse {
    accessToken: string
    expiresIn: number
}

export interface IamUser {
    id: string
    name: string
}

export function getIamResponseWithClientCredentials(clientId: string, clientSecret: string): Promise<IamClientCredentialsResponse>
export function listUsersWithRole(role: string, accessToken: string): Promise<IamUser[]>
