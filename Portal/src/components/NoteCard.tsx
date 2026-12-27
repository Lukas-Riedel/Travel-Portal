import { Bold, Check, Edit2, Italic, Link, Plus, Trash2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import ReactMarkdown from "react-markdown"

import { useTimezone } from "../contexts/TimezoneContext.tsx"
import { usePredefinedUserInput } from "../hooks/usePredefinedUserInput.ts"
import type { Note } from "../types/CoreSwaggerTypes.ts"
import { formatTimestamp } from "../utils/timeUtils.ts"
import Card from "./Card.tsx"
import LoadingCard from "./LoadingCard.tsx"

interface NoteCardProps {
    note?: Note | null
    displayContent?: string
    defaultContent?: string
    onNoteCreated?: (content: string) => Promise<Note>
    onNoteContentUpdated?: (noteId: string, content: string) => Promise<Note>
    onNoteRemoved?: (noteId: string) => Promise<void>
}

export default function NoteCard({ note, displayContent, defaultContent, onNoteCreated, onNoteContentUpdated, onNoteRemoved }: NoteCardProps) {
    const { t } = useTranslation()

    const deviceTimezone = useTimezone()
    const { showCreateNoteToast, showRemoveNoteToast, showUpdateNoteToast } = usePredefinedUserInput()

    const textareaRef = useRef<HTMLTextAreaElement | null>(null)
    const [isBeingEdited, setIsBeingEdited] = useState(!!onNoteCreated)

    const handleNoteRemoved = () => {
        if (note && onNoteRemoved) {
            showRemoveNoteToast(() => onNoteRemoved(note.id))
        }
    }

    const handleNoteCreated = () => {
        const content = textareaRef.current?.value.trim()
        if (!content) {
            return
        }

        if (onNoteCreated) {
            showCreateNoteToast(() => onNoteCreated(content).then(note => {
                if (textareaRef.current) {
                    textareaRef.current.value = ""
                }

                return note
            }))
        }
    }

    const handleNoteUpdated = () => {
        const content = textareaRef.current?.value.trim()
        if (!content || !note) {
            return
        }

        if (content === note.content) {
            setIsBeingEdited(false)
            return
        }

        if (onNoteContentUpdated) {
            showUpdateNoteToast(() => onNoteContentUpdated(note.id, content).then(note => {
                if (textareaRef.current) {
                    textareaRef.current.value = ""
                }

                setIsBeingEdited(false)
                return note
            }))
        }
    }

    const insertAtCursor = (before: string, after: string) => {
        const textarea = textareaRef.current
        if (!textarea) {
            return
        }

        const { selectionStart, selectionEnd, value } = textarea
        const newValue = value.slice(0, selectionStart) + before + value.slice(selectionStart, selectionEnd) + after + value.slice(selectionEnd)

        textarea.value = newValue

        const newCursorPosition = selectionStart + before.length

        textarea.setSelectionRange(newCursorPosition, newCursorPosition)
        textarea.focus()
    }

    const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key !== "Enter" || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing) {
            return
        }

        const textarea = event.currentTarget
        const { selectionStart, selectionEnd, value } = textarea

        const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1
        const lineEndIndex = value.indexOf("\n", selectionEnd)
        const lineEnd = lineEndIndex === -1 ? value.length : lineEndIndex

        const match = /^(\s*)([-*+]|\d+\.)\s+/.exec(value.slice(lineStart, selectionStart))
        if (!match) {
            return
        }

        event.preventDefault()

        const prefix = match[0]
        const indent = match[1] ?? ""
        const marker = match[2] ?? ""
        const isItemEmpty = selectionStart - lineStart === prefix.length && lineEnd === selectionEnd

        if (isItemEmpty) {
            textarea.setRangeText("", lineStart, selectionEnd, "end")
        }
        else {
            const nextMarker = /^\d+\.$/.test(marker) ? `${parseInt(marker) + 1}.` : marker
            textarea.setRangeText(`\n${indent}${nextMarker} `, selectionStart, selectionEnd, "end")
        }

        adjustHeight()
    }

    const adjustHeight = () => {
        const textarea = textareaRef.current
        if (!textarea) {
            return
        }

        textarea.style.height = "auto"
        textarea.style.height = textarea.scrollHeight + "px"
    }

    useEffect(() => {
        adjustHeight()
    }, [note?.content])

    if (!note && !onNoteCreated) {
        return (
            <LoadingCard />
        )
    }

    return (
        <Card className="relative min-h-[100px] flex flex-col justify-between">
            {isBeingEdited ? (
                <textarea
                    ref={textareaRef}
                    defaultValue={note?.content ?? defaultContent}
                    placeholder={!note ? t("note.placeholder.new") : undefined}
                    onInput={adjustHeight}
                    onKeyDown={handleKeyDown}
                    className="w-full resize-none border border-gray-300 rounded-md p-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-400 mb-2 flex-grow" />
            ) : (
                note && (
                    <div className="prose prose-sm max-w-none text-gray-800 mb-6">
                        <ReactMarkdown>
                            {displayContent ?? note.content}
                        </ReactMarkdown>
                    </div>
                )
            )}
            <div className="mt-2 flex items-center justify-between">
                {!isBeingEdited && note && (
                    <span className="text-sm text-gray-400">
                        {formatTimestamp(note.timestamp, t("general.format.datetime.year.included"), deviceTimezone)}
                    </span>
                )}
                {!!(onNoteCreated || onNoteContentUpdated || onNoteRemoved) && (
                    <>
                        <div className="flex space-x-1">
                            {isBeingEdited && (
                                <>
                                    <button
                                        className="p-1 rounded hover:bg-gray-100"
                                        onClick={() => insertAtCursor("**", "**")}>
                                        <Bold size={16} />
                                    </button>
                                    <button
                                        className="p-1 rounded hover:bg-gray-100"
                                        onClick={() => insertAtCursor("*", "*")}>
                                        <Italic size={16} />
                                    </button>
                                    <button
                                        className="p-1 rounded hover:bg-gray-100"
                                        onClick={() => insertAtCursor('[Placeholder](', ")")}>
                                        <Link size={16} />
                                    </button>
                                </>
                            )}
                        </div>
                        <div className="flex space-x-1">
                            {note ? (
                                <>
                                    {isBeingEdited && (
                                        <button
                                            onClick={handleNoteUpdated}
                                            className="btn-ghost">
                                            <Check size={16} />
                                        </button>
                                    )}
                                    {!isBeingEdited && onNoteContentUpdated && (
                                        <button
                                            onClick={() => setIsBeingEdited(previous => !previous)}
                                            className="btn-ghost">
                                            <Edit2 size={16} />
                                        </button>
                                    )}
                                    {onNoteRemoved && (
                                        <button
                                            onClick={handleNoteRemoved}
                                            className="btn-ghost">
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </>
                            ) : (
                                <>
                                    {onNoteCreated && (
                                        <button
                                            className="p-1 rounded hover:bg-gray-100 ml-auto"
                                            onClick={handleNoteCreated}>
                                            <Plus size={16} />
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                    </>
                )}
            </div>
        </Card>
    )
}
