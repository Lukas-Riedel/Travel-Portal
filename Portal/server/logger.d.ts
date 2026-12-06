interface LogContext {
    transactionId?: string
    requestOrigin?: string
    event?: {
        name: string
        args?: unknown
    }
}

interface Logger {
    debug(message: string, context?: LogContext): void
    info(message: string, context?: LogContext): void
    warn(message: string, context?: LogContext): void
    error(message: string, error?: unknown, context?: LogContext): void
}

export const logger: Logger
