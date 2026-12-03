import { type ComponentProps, lazy, Suspense } from "react"
import { TailSpin } from "react-loader-spinner"

import ClientOnly from "./ClientOnly"

const Map = lazy(() => import("./Map"))

function MapFallback() {
    return (
        <div className="flex items-center justify-center w-full [aspect-ratio:3/2]">
            <TailSpin
                color="black"
                height={80}
                width={80} />
        </div>
    )
}

export default function LazyMap(props: ComponentProps<typeof Map>) {
    return (
        <ClientOnly fallback={<MapFallback />}>
            <Suspense fallback={<MapFallback />}>
                <Map {...props} />
            </Suspense>
        </ClientOnly>
    )
}
