import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { v4 as uuidv4 } from "uuid"

import { createGenerativeContent } from "../clients/coreClient.ts"
import { useAuth } from "../contexts/AuthContext.tsx"
import { useLocation } from "../contexts/LocationContext.tsx"
import type { ChatMessage } from "../types/ChatMessage.ts"
import { ChatMessageRole } from "../types/ChatMessageRole.ts"
import { UserRole } from "../types/CoreSwaggerTypes.ts"
import type { UseChatResult } from "../types/UseChatResult.ts"
import { getMaximumAllowedTimetamp } from "../utils/timeUtils.ts"

const RESPONSE_TIMEOUT_MS = 15000

export const useChat = (requestedHighlightsCount?: number): UseChatResult => {
    const { i18n } = useTranslation()
    const { hasRole } = useAuth()
    const resolvedLocation = useLocation()

    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const conversationId = useRef<string | undefined>(undefined)

    const sendMessage = async (text: string): Promise<string | undefined> => {
        const trimmed = text.trim()
        if (!trimmed || isLoading) {
            return undefined
        }

        const userMessage: ChatMessage = {
            id: uuidv4(),
            role: ChatMessageRole.User,
            content: trimmed
        }

        setMessages(prev => [...prev, userMessage])
        setIsLoading(true)

        const timeoutController = new AbortController()
        const timeoutId = setTimeout(() => timeoutController.abort(), RESPONSE_TIMEOUT_MS)

        const environment = {
            "maximumTimestamp": getMaximumAllowedTimetamp(),
            "timezone": Intl.DateTimeFormat().resolvedOptions().timeZone,
            "canReadFuture": hasRole(UserRole.PortalFutureRead),
            "language": i18n.resolvedLanguage ?? i18n.language,
            "latitude": resolvedLocation?.latitude,
            "longitude": resolvedLocation?.longitude
        }

        try {
            const result = await createGenerativeContent(trimmed, conversationId.current, environment, requestedHighlightsCount)
            clearTimeout(timeoutId)

            if (!result.content) {
                setMessages(prev => prev.filter(m => m.id !== userMessage.id).concat({
                    id: uuidv4(),
                    role: ChatMessageRole.Error,
                    content: trimmed
                }))
                setIsLoading(false)
                return trimmed
            }

            conversationId.current = result.conversationId

            setMessages(prev => [...prev, {
                id: uuidv4(),
                role: ChatMessageRole.Assistant,
                content: result.content,
                highlights: result.highlights
            }])

            setIsLoading(false)
            return undefined
        }
        catch {
            clearTimeout(timeoutId)
            setMessages(prev => prev.filter(m => m.id !== userMessage.id).concat({
                id: uuidv4(),
                role: ChatMessageRole.Error,
                content: trimmed
            }))
            setIsLoading(false)
            return trimmed
        }
    }

    const clearConversation = () => {
        setMessages([])
        conversationId.current = undefined
    }

    return {
        messages,
        isLoading,
        sendMessage,
        clearConversation
    }
}
