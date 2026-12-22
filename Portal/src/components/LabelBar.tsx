import { Plus, Trash2 } from "lucide-react"

import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import type { Label } from "../types/CoreSwaggerTypes.ts"
import { getUnicode } from "../utils/formattingUtils.ts"
import AppLink from "./AppLink.tsx"
import Bar from "./Bar.tsx"
import BarItem from "./BarItem.tsx"

interface LabelBarProps {
    labels: Label[] | null
    allKnownLabels: Label[] | null
    onLabelAdded?: (label: string) => Promise<Label>
    onLabelRemoved?: (labelId: string) => Promise<void>
}

export default function LabelBar({ labels, allKnownLabels, onLabelAdded, onLabelRemoved }: LabelBarProps) {
    const { showCreateLabelToast, showAssignLabelToast, showUnassignLabelToast } = usePredefinedUserInput()

    const unassignedLabels = allKnownLabels?.filter(label => !labels?.some(existingLabel => existingLabel.id === label.id) && !label.dynamic)

    const handleKnownLabelAdded = (label: Label) => {
        if (onLabelAdded) {
            showAssignLabelToast(() => onLabelAdded(label.name))
        }
    }

    const handleUnknownLabelAdded = () => {
        if (onLabelAdded) {
            showCreateLabelToast(onLabelAdded)
        }
    }

    const handleLabelRemoved = (label: Label) => {
        if (onLabelRemoved) {
            showUnassignLabelToast(() => onLabelRemoved(label.id))
        }
    }

    return (!labels || labels.length > 0 || onLabelAdded) && (
        <Bar className="lg:flex-wrap">
            {labels && (
                <>
                    {labels.map(label => onLabelRemoved && !label.dynamic ? (
                        <BarItem
                            key={label.id}
                            className="relative">
                            <AppLink
                                to={label}
                                className="text-sm font-medium text-center lg:text-left px-6 lg:pl-0 w-full lg:pr-5">
                                {label.metadata?.unicode && (
                                    `${getUnicode(label.metadata.unicode)} `
                                )}
                                {label.name}
                            </AppLink>
                            <button
                                onClick={() => handleLabelRemoved(label)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center btn-icon">
                                <Trash2 size={16} />
                            </button>
                        </BarItem>
                    ) : (
                        <BarItem
                            key={label.id}
                            to={label}>
                            {label.metadata?.unicode && (
                                `${getUnicode(label.metadata.unicode)} `
                            )}
                            {label.name}
                        </BarItem>
                    ))}
                    {onLabelAdded && unassignedLabels?.map(label => (
                        <BarItem
                            key={label.id}
                            className="relative">
                            <AppLink
                                to={label}
                                className="text-sm font-medium text-center lg:text-left px-6 lg:pl-0 w-full lg:pr-5">
                                {label.metadata?.unicode && (
                                    `${getUnicode(label.metadata.unicode)} `
                                )}
                                {label.name}
                            </AppLink>
                            <button
                                onClick={() => handleKnownLabelAdded(label)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center btn-icon">
                                <Plus size={16} />
                            </button>
                        </BarItem>
                    ))}
                    {onLabelAdded && (
                        <BarItem>
                            <button
                                onClick={handleUnknownLabelAdded}
                                className="btn-icon">
                                <Plus size={16} />
                            </button>
                        </BarItem>
                    )}
                </>
            )}
        </Bar>
    )
}
