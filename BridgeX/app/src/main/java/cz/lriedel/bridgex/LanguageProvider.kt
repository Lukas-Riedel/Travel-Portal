package cz.lriedel.bridgex

import android.util.Log
import android.webkit.CookieManager
import java.net.URLDecoder
import java.util.Locale

object LanguageProvider {
    private const val LANGUAGE_COOKIE_NAME = "portalLanguage"

    fun getLanguage(): String {
        val cookieLanguage = try {
            CookieManager.getInstance().getCookie(BuildConfig.PORTAL_BASE_URL)
                ?.split(";")
                ?.map { it.trim() }
                ?.firstOrNull { it.startsWith("$LANGUAGE_COOKIE_NAME=") }
                ?.substringAfter("=")
                ?.let { URLDecoder.decode(it, "UTF-8") }
        }
        catch (e: Exception) {
            Log.w(LanguageProvider::class.java.simpleName, "Unable to read the Portal language cookie.", e)
            null
        }

        return cookieLanguage?.takeIf { it.isNotBlank() } ?: Locale.getDefault().language
    }
}
