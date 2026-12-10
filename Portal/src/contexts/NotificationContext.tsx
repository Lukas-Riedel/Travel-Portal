import { FirebaseError } from "firebase/app"
import { getToken, onMessage } from "firebase/messaging"
import { createContext, type ReactNode, useContext, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { createDevice } from "../clients/coreClient.ts"
import { messaging } from "../lib/firebase.ts"
import type { Message } from "../types/Message.ts"
import type { UseNotificationsResult } from "../types/UseNotificationsResult.ts"
import { getEnv } from "../utils/envUtils.ts"
import { useAuth } from "./AuthContext.tsx"
import { useConfiguration } from "./ConfigContext.tsx"

const NotificationContext = createContext<UseNotificationsResult | undefined>(undefined)

interface NotificationProviderProps {
    children: ReactNode
}

export const NotificationProvider = ({ children }: NotificationProviderProps) => {
    const { i18n } = useTranslation()
    const { isLoggedIn } = useAuth()
    const { deviceId } = useConfiguration()

    const [messages, setMessages] = useState<Message[]>([])
    const [fcmToken, setFcmToken] = useState<string | null>(null)

    const fetchToken = async (registration: ServiceWorkerRegistration) => {
        if (!messaging) {
            return
        }

        try {
            const token = await getToken(messaging, {
                vapidKey: getEnv("FIREBASE_VAPID_KEY"),
                serviceWorkerRegistration: registration
            })

            if (token) {
                setFcmToken(token)
            }
        }
        catch (error) {
            if (error instanceof FirebaseError && error.code === "messaging/permission-blocked") {
                console.warn("Notification permission is blocked, push notifications are disabled.")
                return
            }

            throw error
        }
    }

    useEffect(() => {
        if (!messaging) {
            return
        }

        if ("serviceWorker" in navigator) {
            const swVersion = getEnv("VERSION_TAG") || Date.now()
            navigator.serviceWorker.register("/firebase-messaging-sw.js?v=" + swVersion).then(fetchToken)
        }

        const unsubscribe = onMessage(messaging, payload => {
            const deserializedArgs = payload.data?.args ? JSON.parse(payload.data.args) : undefined

            setMessages(previous => [
                ...previous,
                {
                    ...payload,
                    data: {
                        ...payload.data,
                        args: deserializedArgs
                    }
                }
            ])
        })

        return () => unsubscribe()
    }, [])

    useEffect(() => {
        if ("serviceWorker" in navigator) {
            navigator.serviceWorker.ready.then(fetchToken);
        }
    }, [isLoggedIn])

    useEffect(() => {
        if ("serviceWorker" in navigator) {
            navigator.serviceWorker.ready.then(registration => registration.update())
        }
    }, [i18n.language])

    useEffect(() => {
        if (fcmToken) {
            createDevice(deviceId, { fcmToken }, i18n.language)
        }
    }, [fcmToken, isLoggedIn, i18n.language])

    return (
        <NotificationContext.Provider value={{ messages }}>
            {children}
        </NotificationContext.Provider>
    )
}

export const useNotifications = (): UseNotificationsResult => {
    const context = useContext(NotificationContext)
    if (!context) {
        throw new Error("The useNotifications hook must be used within NotificationProvider.")
    }

    return context
}
