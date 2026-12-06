import { initializeApp } from "firebase/app"
import type { Messaging } from "firebase/messaging"
import { getMessaging } from "firebase/messaging"

import { getEnv, IS_SERVER } from "../utils/envUtils.ts"

const firebaseConfig = {
    apiKey: getEnv("FIREBASE_API_KEY"),
    authDomain: getEnv("FIREBASE_AUTH_DOMAIN"),
    projectId: getEnv("FIREBASE_PROJECT_ID"),
    storageBucket: getEnv("FIREBASE_STORAGE_BUCKET"),
    messagingSenderId: getEnv("FIREBASE_MESSAGING_SENDER_ID"),
    appId: getEnv("FIREBASE_APP_ID"),
    measurementId: getEnv("FIREBASE_MEASUREMENT_ID")
}

let messaging: Messaging | undefined

if (!IS_SERVER) {
    const app = initializeApp(firebaseConfig)
    messaging = getMessaging(app)
}

export { messaging }
