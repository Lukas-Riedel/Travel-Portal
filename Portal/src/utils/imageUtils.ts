// The browser build is used on both sides: the default "svgo" entry imports Node's "os", which throws when the client bundle runs it during hydration.
import { optimize } from "svgo/browser"

export function getSafeSvgString(svgString: string, prefix: string): string {
    const result = optimize(svgString, {
        plugins: [
            {
                name: "prefixIds",
                params: {
                    prefix,
                    delim: "-",
                    prefixIds: true,
                    prefixClassNames: true
                }
            }
        ]
    })

    if ("data" in result) {
        return result.data
    }

    return svgString
}