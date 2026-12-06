import { createSubscription, removeSubscription } from "../clients/coreClient.ts"
import { subscriptionsQuery } from "../queries/subscriptionsQuery.ts"
import type { ExpenseCurrency } from "../types/CoreSwaggerTypes.ts"
import type { UseSubscriptionsResult } from "../types/UseSubscriptionsResult.ts"
import { useQuery } from "./useQuery.ts"

export const useSubscriptions = (): UseSubscriptionsResult => {
    const { response, revalidateResponse } = useQuery({
        ...subscriptionsQuery(),
    })

    return {
        subscriptions: response,
        createSubscription: (description: string, value: number, currency: ExpenseCurrency, expiration: number) =>
            createSubscription(description, value, currency, expiration).then(revalidateResponse),
        removeSubscription: (subscriptionId: string) => removeSubscription(subscriptionId).then(revalidateResponse)
    }
}
