import { useEffect, useRef, useState } from "react"

import { useTimezone } from "../contexts/TimezoneContext.tsx"
import type { Place } from "../types/CoreSwaggerTypes.ts"
import { formatTimestamp, getCurrentTimestamp, getDate } from "../utils/timeUtils.ts"
import SunAltitudeIcon from "./SunAltitudeIcon.tsx"

interface SunAltitudeBarProps {
    place: Place | null
}

const DISPLAYED_ALTITUDES = [+0, +20, +30, -30, -20, -0]

export default function SunAltitudeBar({ place }: SunAltitudeBarProps) {
    const deviceTimezone = useTimezone()
    const [date, setDate] = useState(new Date())
    const dateInputRef = useRef<HTMLInputElement | null>(null)

    useEffect(() => {
        if (!place?.dates) {
            return
        }

        const nextDate = place.dates.find(date => date.start > getCurrentTimestamp())
        if (nextDate) {
            setDate(getDate(nextDate.start))
        }
    }, [place?.dates])

    return (
        <div
            className="grid grid-cols-3 sm:grid-cols-6 gap-4 my-6 text-center relative hover:cursor-pointer"
            onClick={() => dateInputRef.current!.showPicker()}>
            <input
                ref={dateInputRef}
                type="date"
                value={formatTimestamp(date, "yyyy-MM-dd", deviceTimezone)}
                onChange={e => setDate(e.target.value ? new Date(e.target.value) : new Date())}
                className="absolute opacity-0 pointer-events-none" />
            {DISPLAYED_ALTITUDES.map((altitude, index) => (
                <SunAltitudeIcon
                    key={index}
                    place={place}
                    altitude={altitude}
                    date={date} />
            ))}
        </div>
    )
}