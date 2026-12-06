import { createSubscription, removeSubscription } from "../clients/coreClient.ts"
import { subscriptionsQuery } from "../queries/subscriptionsQuery.ts"
import type { ExpenseCurrency } from "../types/CoreSwaggerTypes.ts"
import type { UseSubscriptionsResult } from "../types/UseSubscriptionsResult.ts"
import { ONE_DAY_SECONDS } from "../utils/timeUtils.ts"
import { useQuery } from "./useQuery.ts"

interface UseSubscriptionsProps {
    enabled?: boolean
}

export const useSubscriptions = ({ enabled }: UseSubscriptionsProps = {}): UseSubscriptionsResult => {
    const { response, refetchResponse } = useQuery({
        ...subscriptionsQuery(),
        staleTime: ONE_DAY_SECONDS * 1000,
        enabled
    })

    return {
        subscriptions: response,
        createSubscription: (description: string, value: number, currency: ExpenseCurrency, expiration: number) =>
            createSubscription(description, value, currency, expiration).then(refetchResponse),
        removeSubscription: (subscriptionId: string) => removeSubscription(subscriptionId).then(refetchResponse)
    }
}
