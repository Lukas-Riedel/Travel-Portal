package cz.lriedel.bridgex.notification

import android.content.Context
import cz.lriedel.bridgex.R

class ProcessingFailedNotificationFactory(
    private val context: Context
) : NotificationFactory {
    override suspend fun create(args: Map<String, Any>): Notification? {
        val name = args["name"] as? String ?: return null
        val innerArgs = args["args"] as? Map<*, *> ?: return null

        return when (name) {
            PHOTOS_UPLOADING_TRIGGERED_EVENT_NAME -> {
                val sendNotification = innerArgs["sendNotification"] as? Boolean ?: false
                if (!sendNotification) {
                    return null
                }

                val placeId = innerArgs["placeId"] as? String ?: return null
                val placeName = innerArgs["placeName"] as? String ?: return null
                Notification(
                    context.getString(R.string.title_photos_not_uploaded),
                    context.getString(R.string.message_photos_not_uploaded, placeName),
                    mapOf<String, Any>("placeId" to placeId)
                )
            }
            PHOTO_REPLACING_TRIGGERED_EVENT_NAME -> {
                val sendNotification = innerArgs["sendNotification"] as? Boolean ?: false
                if (!sendNotification) {
                    return null
                }

                val placeId = innerArgs["placeId"] as? String ?: return null
                val placeName = innerArgs["placeName"] as? String ?: return null
                Notification(
                    context.getString(R.string.title_photo_not_replaced),
                    context.getString(R.string.message_photo_not_replaced, placeName),
                    mapOf<String, Any>("placeId" to placeId)
                )
            }
            PHOTO_FLAGGED_EVENT_NAME -> {
                val sendNotification = innerArgs["sendNotification"] as? Boolean ?: false
                if (!sendNotification) {
                    return null
                }

                val albumName = innerArgs["albumName"] as? String ?: return null
                Notification(
                    context.getString(R.string.title_photo_not_flagged),
                    context.getString(R.string.message_photo_not_flagged, albumName),
                    emptyMap()
                )
            }
            else -> null
        }
    }

    companion object {
        private const val PHOTOS_UPLOADING_TRIGGERED_EVENT_NAME = "PhotosUploadingTriggered"
        private const val PHOTO_REPLACING_TRIGGERED_EVENT_NAME = "PhotoReplacingTriggered"
        private const val PHOTO_FLAGGED_EVENT_NAME = "PhotoFlagged"
    }
}
