import { PassThrough } from "node:stream"

import { createReadableStreamFromReadable } from "@react-router/node"
import axios from "axios"
import { isbot } from "isbot"
import type { RenderToPipeableStreamOptions } from "react-dom/server"
import { renderToPipeableStream } from "react-dom/server"
import type { AppLoadContext, EntryContext, HandleErrorFunction } from "react-router"
import { isRouteErrorResponse, ServerRouter } from "react-router"

import { logger } from "../server/logger.js"

export const handleError: HandleErrorFunction = (error, { request }) => {
    if (request.signal.aborted) {
        return
    }

    if (isRouteErrorResponse(error) && error.status < 500) {
        return
    }

    if (axios.isAxiosError(error)) {
        return
    }

    logger.error(`An error occurred when processing the '${request.method} ${new URL(request.url).pathname}' request.`, error)
}

export default function handleRequest(
    request: Request,
    responseStatusCode: number,
    responseHeaders: Headers,
    routerContext: EntryContext,
    _loadContext: AppLoadContext
) {
    if (request.method.toUpperCase() === "HEAD") {
        return new Response(null, {
            status: responseStatusCode,
            headers: responseHeaders,
        })
    }

    return new Promise((resolve, reject) => {
        let shellRendered = false
        const userAgent = request.headers.get("user-agent")

        const readyOption: keyof RenderToPipeableStreamOptions =
            (userAgent && isbot(userAgent)) || routerContext.isSpaMode
                ? "onAllReady"
                : "onShellReady"

        const { pipe } = renderToPipeableStream(
            <ServerRouter context={routerContext} url={request.url} />,
            {
                [readyOption]() {
                    shellRendered = true
                    const body = new PassThrough()
                    const stream = createReadableStreamFromReadable(body)

                    responseHeaders.set("Content-Type", "text/html")

                    pipe(body)

                    resolve(
                        new Response(stream, {
                            headers: responseHeaders,
                            status: responseStatusCode,
                        }),
                    )
                },
                onShellError(error: unknown) {
                    logger.error("An SSR shell error occurred.", error)
                    reject(error)
                },
                onError(error: unknown) {
                    responseStatusCode = 500
                    if (shellRendered) {
                        logger.error("An SSR render error occurred.", error)
                    }
                },
            },
        )
    })
}
