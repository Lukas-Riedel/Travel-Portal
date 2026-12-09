import { Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"

import { useTimezone } from "../contexts/TimezoneContext.tsx"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import type { Subscription } from "../types/CoreSwaggerTypes.ts"
import { formatTimestamp } from "../utils/timeUtils.ts"
import Card from "./Card.tsx"
import LoadingCard from "./LoadingCard.tsx"
import PropertyCardContent from "./PropertyCardContent.tsx"

interface SubscriptionCardProps {
    subscription: Subscription | null
    onSubscriptionRemoved?: (subscriptionId: string) => Promise<void>
}

export default function SubscriptionCard({ subscription, onSubscriptionRemoved }: SubscriptionCardProps) {
    const { t } = useTranslation()

    const deviceTimezone = useTimezone()
    const { showRemoveSubscriptionToast } = usePredefinedUserInput()

    const handleSubscriptionRemoved = () => {
        if (onSubscriptionRemoved) {
            showRemoveSubscriptionToast(() => onSubscriptionRemoved(subscription!.id))
        }
    }

    const properties = subscription && ({
        [t("subscription.label.value")]: `${subscription.value} ${subscription.currency}`,
        [t("subscription.label.expiration")]: formatTimestamp(subscription.expiration, t("general.format.date.year.included"), deviceTimezone),
        [t("subscription.label.occurrences")]: subscription.occurrences
    })

    if (!subscription) {
        return (
            <LoadingCard />
        )
    }

    return (
        <Card>
            <div className="flex justify-start items-center">
                <span className="text-lg font-semibold">
                    {subscription.description}
                </span>
                {onSubscriptionRemoved && (
                    <button
                        onClick={handleSubscriptionRemoved}
                        className="btn-ghost-danger ml-auto">
                        <Trash2 size={16} />
                    </button>
                )}
            </div>
            <PropertyCardContent properties={properties} />
        </Card>
    )
}
