export interface RequestContext {
    transactionId: string
    requestOrigin: string
    language: string
}

export function runWithRequestContext<T>(context: RequestContext, callback: () => T): T
export function getRequestContext(): RequestContext | undefined
