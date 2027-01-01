package cz.lriedel.bridgex.notification

import android.content.Context
import cz.lriedel.bridgex.R

class ExpenseDebtCreatedNotificationFactory(
    private val context: Context
) : NotificationFactory {
    override suspend fun create(args: Map<String, Any>): Notification? {
        val description = args["description"] as? String ?: return null
        val value = args["value"] as? Double ?: return null
        val currency = args["currency"] as? String ?: return null

        val valueFormatted = value.toBigDecimal().stripTrailingZeros().toPlainString()

        return Notification(
            context.getString(R.string.title_expense_debt_created),
            context.getString(R.string.message_expense_debt_created, valueFormatted, currency, description),
            mapOf("debt" to true)
        )
    }
}
