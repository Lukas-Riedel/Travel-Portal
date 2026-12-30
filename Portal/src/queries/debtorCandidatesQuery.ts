import type { User } from "../types/CoreSwaggerTypes.ts"
import type { QueryDefinition } from "../types/QueryDefinition.ts"

// The candidates can be loaded only on the server (it requires the service token of the Portal), see listUsersWithRole() in users.server.ts.
export const debtorCandidatesQuery = (): QueryDefinition<User[]> => ({
    queryKey: ["listDebtorCandidates"],
    queryFn: () => Promise.reject(new Error("The debtor candidates can be loaded only on the server."))
})
