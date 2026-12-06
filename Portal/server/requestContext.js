import { AsyncLocalStorage } from "node:async_hooks"

const REQUEST_CONTEXT_KEY = Symbol.for("travel-portal.request-context")

const state = globalThis[REQUEST_CONTEXT_KEY] ?? {
    storage: new AsyncLocalStorage(),
}

globalThis[REQUEST_CONTEXT_KEY] = state

export const runWithRequestContext = (context, callback) => state.storage.run(context, callback)
export const getRequestContext = () => state.storage.getStore()
