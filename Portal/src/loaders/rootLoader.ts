import { listConfigurationEntries } from "../clients/coreClient.ts"
import { withAccessToken } from "../lib/serverRequestContext.server.ts"
import type { AuthenticatedSession } from "../types/AuthenticatedSession.ts"
import type { RootLoaderResult } from "../types/RootLoaderResult.ts"

export async function loader({ context }: { context: { authSession?: AuthenticatedSession | null } }): Promise<RootLoaderResult> {
    const authSession = context.authSession ?? null

    const configuration = await withAccessToken(authSession?.accessToken, () => listConfigurationEntries())

    return {
        // The session stored on the server contains more than the browser may see (e.g. the refresh token), so only the declared fields are passed on.
        authSession: authSession && {
            accessToken: authSession.accessToken,
            roles: authSession.roles,
            user: authSession.user && {
                id: authSession.user.id,
                username: authSession.user.username,
                name: authSession.user.name
            }
        },
        configuration
    }
}
