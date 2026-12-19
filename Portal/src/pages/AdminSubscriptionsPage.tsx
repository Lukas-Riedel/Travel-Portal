import { Plus } from "lucide-react"

import FloatingButton from "../components/FloatingButton.tsx"
import SubscriptionCardGrid from "../components/SubscriptionCardGrid.tsx"
import { useAuth } from "../contexts/AuthContext.tsx"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import { useSubscriptions } from "../hooks/useSubscriptions.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import { PageTitleType } from "../types/PageTitleType.ts"
import { getNoonTimestamp, isTodayOrFutureDay } from "../utils/timeUtils.ts"

export { loader } from "../loaders/adminSubscriptionsLoader.ts"
export const handle = { pageTitle: { type: PageTitleType.Section, key: "menu.tab.label.subscriptions" } as const }

export default function AdminSubscriptionsPage() {
    const { hasRole } = useAuth()
    const { showCreateSubscriptionToast } = usePredefinedUserInput()

    const { subscriptions, createSubscription, removeSubscription } = useSubscriptions()

    const handleSubscriptionCreated = () => {
        showCreateSubscriptionToast(async (description, value, currency, expiration) => {
            if (!isTodayOrFutureDay(expiration)) {
                return Promise.reject("Expiration must be in the future.")
            }

            return createSubscription(description, value, currency, getNoonTimestamp(expiration))
        })
    }

    return hasRole(UserRole.SubscriptionEdit) && (
        <>
            <SubscriptionCardGrid
                rowSize={5}
                subscriptions={subscriptions}
                onSubscriptionRemoved={removeSubscription} />
            <FloatingButton
                icon={Plus}
                onClick={handleSubscriptionCreated} />
        </>
    )
}
