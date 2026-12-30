const SPAYD_MESSAGE_MAX_LENGTH = 60

const normalizeSpaydMessage = (message: string): string =>
    message
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^\x20-\x7E]/g, "")
        .replace(/\*/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, SPAYD_MESSAGE_MAX_LENGTH)

export const getSpaydPayload = (account: string, amount: number, currency: string, message: string): string =>
    `SPD*1.0*ACC:${account.replace(/\s+/g, "").toUpperCase()}*AM:${amount.toFixed(2)}*CC:${currency}*MSG:${normalizeSpaydMessage(message)}`
