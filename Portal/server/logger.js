import pino from "pino"

import { getRequestContext } from "./requestContext.js"

export const pinoLogger = pino({
    level: "debug",
    base: null,
    messageKey: "message",
    timestamp: () => `,"datetime":"${new Date().toISOString()}"`,
    formatters: {
        level: label => ({
            level: {
                trace: 0,
                debug: 10,
                info: 20,
                warn: 30,
                error: 40,
                fatal: 50,
            }[label],
            level_name: label.toUpperCase(),
        }),
    },
})

const serialize = value => {
    if (value instanceof Error) {
        return value.stack || value.message
    }

    if (typeof value === "string") {
        return value
    }

    try {
        return JSON.stringify(value)
    }
    catch {
        return String(value)
    }
}

const getLogContext = context => {
    const requestContext = getRequestContext()

    return {
        transaction_id: context?.transactionId ?? requestContext?.transactionId ?? "",
        request_origin: context?.requestOrigin ?? requestContext?.requestOrigin ?? "",
    }
}

const writeLog = (level, message, error, context) => {
    const fields = getLogContext(context)

    if (context?.event) {
        fields.ctxt_name = context.event.name
        fields.ctxt_args = serialize(context.event.args)
    }

    if (error) {
        fields.exception = serialize(error)
    }

    pinoLogger[level](fields, message)
}

export const logger = {
    debug: (message, context) => writeLog("debug", message, undefined, context),
    info: (message, context) => writeLog("info", message, undefined, context),
    warn: (message, context) => writeLog("warn", message, undefined, context),
    error: (message, error, context) => writeLog("error", message, error, context),
}
