"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { usePathname } from "next/navigation"
import { captureAnchor, resolveAnchor, type AnchorData, type ResolvedPosition } from "./anchor"

type Comment = {
  id: string
  page: string
  author: string
  text: string
  selector: string
  xPercent: number
  yOffset: number
  createdAt: string
  parentId: string | null
  resolved?: boolean
  resolvedBy?: string
  resolvedAt?: string
  yOffsetWithin?: number
  anchorText?: string | null
  anchorTextContext?: string | null
}

const AUTHOR_KEY = "comment-author"

function getStoredAuthor() {
  if (typeof window === "undefined") return ""
  return localStorage.getItem(AUTHOR_KEY) ?? ""
}
function setStoredAuthor(name: string) {
  localStorage.setItem(AUTHOR_KEY, name)
}

// --- Pin component ---

function CommentPin({
  thread,
  position,
  onOpen,
  isOpen,
  accentColor,
}: {
  thread: Comment[]
  position: ResolvedPosition
  onOpen: () => void
  isOpen: boolean
  accentColor: string
}) {
  const root = thread[0]
  const replyCount = thread.length - 1
  const resolved = !!root.resolved
  const isOrphaned = position.status === "orphaned"
  const pinColor = isOrphaned ? "#f59e0b" : resolved ? "#9ca3af" : accentColor
  return (
    <div
      className="absolute z-40 -translate-x-1/2 -translate-y-full group"
      style={{ left: `${position.xPercent}%`, top: position.pageY, opacity: resolved ? 0.5 : 1 }}
    >
      <button
        onClick={onOpen}
        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-lg transition-transform hover:scale-110"
        style={{
          backgroundColor: pinColor,
          transform: isOpen ? "scale(1.1)" : undefined,
        }}
        title={`${isOrphaned ? "[Unanchored] " : ""}${resolved ? "[Resolved] " : ""}${root.author}: ${root.text}`}
      >
        {resolved ? "\u2713" : replyCount > 0 ? replyCount + 1 : ""}
      </button>
      <div
        className="w-0 h-0 border-l-4 border-r-4 border-t-[6px] border-l-transparent border-r-transparent mx-auto"
        style={{ borderTopColor: pinColor }}
      />
    </div>
  )
}

// --- Thread panel ---

function ThreadPanel({
  thread,
  position,
  onClose,
  onReply,
  onResolve,
  accentColor,
}: {
  thread: Comment[]
  position: ResolvedPosition
  onClose: () => void
  onReply: (text: string, author: string) => Promise<void> | void
  onResolve: (resolved: boolean) => Promise<void> | void
  accentColor: string
}) {
  const [replyText, setReplyText] = useState("")
  const [author, setAuthor] = useState(getStoredAuthor)
  const [sending, setSending] = useState(false)
  const root = thread[0]
  const resolved = !!root.resolved

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!replyText.trim() || !author.trim() || sending) return
    setSending(true)
    setStoredAuthor(author)
    await onReply(replyText.trim(), author.trim())
    setReplyText("")
    setSending(false)
  }

  return (
    <div
      className="absolute z-50 -translate-x-1/2"
      style={{ left: `${position.xPercent}%`, top: position.pageY + 8 }}
    >
      <div className="bg-white border border-gray-200 rounded-xl shadow-2xl w-80 max-h-96 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100 bg-gray-50">
          <span className="text-xs text-gray-500 font-medium">
            {thread.length} {thread.length === 1 ? "comment" : "comments"}
            {position.status === "orphaned" && " (unanchored)"}
          </span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">
            &times;
          </button>
        </div>

        <div className={`flex-1 overflow-y-auto divide-y divide-gray-50 px-4 ${resolved ? "opacity-50" : ""}`}>
          {thread.map((c) => (
            <div key={c.id} className="py-3">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs font-semibold ${resolved ? "text-gray-500" : "text-gray-900"}`}>{c.author}</span>
                <span className="text-[10px] text-gray-400">
                  {new Date(c.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className={`text-sm leading-snug ${resolved ? "text-gray-400" : "text-gray-700"}`}>{c.text}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-100 px-4 py-2 bg-gray-50">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={resolved}
              onChange={(e) => onResolve(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 cursor-pointer"
              style={{ accentColor }}
            />
            <span className={`text-xs font-medium ${resolved ? "text-gray-500" : "text-gray-600"}`}>
              {resolved ? "Resolved" : "Mark as resolved"}
            </span>
          </label>
          {resolved && root.resolvedBy && root.resolvedAt && (
            <p className="text-[10px] text-gray-400 mt-1 ml-6">
              Resolved by {root.resolvedBy} on{" "}
              {new Date(root.resolvedAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          )}
        </div>

        {!resolved && (
          <form onSubmit={handleSubmit} className="border-t border-gray-100 p-3 space-y-2 bg-gray-50">
            {!getStoredAuthor() && (
              <input
                type="text"
                placeholder="Your name"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
                style={{ "--tw-ring-color": accentColor } as React.CSSProperties}
              />
            )}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Reply..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="flex-1 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
                style={{ "--tw-ring-color": accentColor } as React.CSSProperties}
              />
              <button
                type="submit"
                disabled={!replyText.trim() || !author.trim() || sending}
                className="px-3 py-1.5 text-sm font-medium text-white rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                style={{ backgroundColor: accentColor }}
              >
                {sending ? "..." : "Send"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

// --- New comment form ---

function NewCommentForm({
  xPercent,
  yOffset,
  onSubmit,
  onCancel,
  accentColor,
}: {
  xPercent: number
  yOffset: number
  onSubmit: (author: string, text: string) => Promise<void> | void
  onCancel: () => void
  accentColor: string
}) {
  const [author, setAuthor] = useState(getStoredAuthor)
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim() || !author.trim() || sending) return
    setSending(true)
    setStoredAuthor(author)
    await onSubmit(author.trim(), text.trim())
  }

  return (
    <div
      className="absolute z-50 -translate-x-1/2"
      style={{ left: `${xPercent}%`, top: yOffset + 8 }}
    >
      <div className="bg-white border border-gray-200 rounded-xl shadow-2xl w-72 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
          <span className="text-xs font-medium text-gray-500">New comment</span>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 text-lg leading-none">
            &times;
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-3 space-y-2">
          <input
            type="text"
            placeholder="Your name"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
            style={{ "--tw-ring-color": accentColor } as React.CSSProperties}
          />
          <input
            ref={inputRef}
            type="text"
            placeholder="Leave a comment..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
            style={{ "--tw-ring-color": accentColor } as React.CSSProperties}
          />
          <button
            type="submit"
            disabled={!text.trim() || !author.trim() || sending}
            className="w-full px-3 py-1.5 text-sm font-medium text-white rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            style={{ backgroundColor: accentColor }}
          >
            {sending ? "Sending..." : "Comment"}
          </button>
        </form>
      </div>
    </div>
  )
}

// --- Main widget ---

export type CommentWidgetProps = {
  /** Accent colour for pins, buttons, and focus rings. Default: "#16a34a" (green-600) */
  accentColor?: string
  /** Base path for the comments API. Default: "/api/comments" */
  apiPath?: string
}

export function CommentWidget({
  accentColor = "#16a34a",
  apiPath = "/api/comments",
}: CommentWidgetProps = {}) {
  const pathname = usePathname()
  const [comments, setComments] = useState<Comment[]>([])
  const [mode, setMode] = useState<"off" | "placing">("off")
  const [openThreadId, setOpenThreadId] = useState<string | null>(null)
  const [newPin, setNewPin] = useState<(AnchorData & { yOffset: number }) | null>(null)
  const [pinFilter, setPinFilter] = useState<"all" | "open" | "hidden">("all")

  const loadComments = useCallback(async () => {
    const res = await fetch(`${apiPath}?page=${encodeURIComponent(pathname)}`)
    if (res.ok) setComments(await res.json())
  }, [pathname, apiPath])

  useEffect(() => {
    loadComments()
  }, [loadComments])

  useEffect(() => {
    setOpenThreadId(null)
    setNewPin(null)
    setMode("off")
  }, [pathname])

  useEffect(() => {
    if (mode !== "placing") return
    function handleClick(e: MouseEvent) {
      const target = e.target as HTMLElement
      if (target.closest("[data-comment-widget]")) return

      e.preventDefault()
      e.stopPropagation()

      const anchor = captureAnchor(e)

      setNewPin({ ...anchor, yOffset: e.pageY })
      setMode("off")
    }
    document.addEventListener("click", handleClick, true)
    return () => document.removeEventListener("click", handleClick, true)
  }, [mode])

  async function submitComment(author: string, text: string) {
    if (!newPin) return
    const res = await fetch(apiPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        page: pathname,
        author,
        text,
        selector: newPin.selector,
        xPercent: newPin.xPercent,
        yOffset: newPin.yOffset,
        yOffsetWithin: newPin.yOffsetWithin,
        anchorText: newPin.anchorText,
        anchorTextContext: newPin.anchorTextContext,
        parentId: null,
      }),
    })
    if (res.ok) {
      setNewPin(null)
      loadComments()
    }
  }

  async function submitReply(parentId: string, text: string, author: string) {
    const parent = comments.find((c) => c.id === parentId)
    if (!parent) return
    const res = await fetch(apiPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        page: pathname,
        author,
        text,
        selector: parent.selector,
        xPercent: parent.xPercent,
        yOffset: parent.yOffset,
        yOffsetWithin: parent.yOffsetWithin,
        anchorText: parent.anchorText,
        anchorTextContext: parent.anchorTextContext,
        parentId,
      }),
    })
    if (res.ok) loadComments()
  }

  async function toggleResolve(commentId: string, resolved: boolean) {
    const author = getStoredAuthor() || "Anonymous"
    const res = await fetch(apiPath, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        page: pathname,
        commentId,
        resolved,
        resolvedBy: author,
      }),
    })
    if (res.ok) loadComments()
  }

  const rootComments = comments.filter((c) => c.parentId === null)
  const threads = rootComments.map((root) => {
    const replies = comments
      .filter((c) => c.parentId === root.id)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    return [root, ...replies]
  })

  const openThreads = threads.filter((t) => !t[0].resolved)
  const resolvedThreads = threads.filter((t) => !!t[0].resolved)
  const openCount = openThreads.length
  const resolvedCount = resolvedThreads.length
  const hasComments = threads.length > 0

  const visibleThreads =
    pinFilter === "all" ? threads : pinFilter === "open" ? openThreads : []

  // Resolve positions for all visible threads
  const resolvedPositions = useRef(new Map<string, ResolvedPosition>())
  // Recompute when comments change
  useEffect(() => {
    const map = new Map<string, ResolvedPosition>()
    for (const thread of threads) {
      const root = thread[0]
      map.set(root.id, resolveAnchor(root))
    }
    resolvedPositions.current = map
  }, [comments]) // eslint-disable-line react-hooks/exhaustive-deps

  function getPosition(rootId: string): ResolvedPosition {
    return resolvedPositions.current.get(rootId) ?? { xPercent: 50, pageY: 0, status: "orphaned" }
  }

  return (
    <div data-comment-widget>
      <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2">
        {hasComments && pinFilter !== "hidden" && (
          <div className="h-10 px-3 rounded-full text-xs font-medium shadow-lg bg-white text-gray-700 border border-gray-200 flex items-center gap-2">
            <span>{openCount} open</span>
            {resolvedCount > 0 && (
              <span className="text-gray-400">{resolvedCount} resolved</span>
            )}
          </div>
        )}
        {hasComments && (
          <div className="flex items-center bg-white border border-gray-200 rounded-full shadow-lg overflow-hidden h-10">
            <button
              onClick={() => setPinFilter("all")}
              className={`px-3 h-full text-xs font-medium transition-colors ${
                pinFilter === "all" ? "bg-gray-100 text-gray-900" : "text-gray-500 hover:text-gray-700"
              }`}
              title="Show all comments"
            >
              All
            </button>
            <button
              onClick={() => setPinFilter("open")}
              className={`px-3 h-full text-xs font-medium transition-colors ${
                pinFilter === "open" ? "bg-gray-100 text-gray-900" : "text-gray-500 hover:text-gray-700"
              }`}
              title="Hide resolved comments"
            >
              Open
            </button>
            <button
              onClick={() => setPinFilter("hidden")}
              className={`px-3 h-full text-xs font-medium transition-colors ${
                pinFilter === "hidden" ? "bg-gray-100 text-gray-900" : "text-gray-500 hover:text-gray-700"
              }`}
              title="Hide all comments"
            >
              Hide
            </button>
          </div>
        )}
        <button
          onClick={() => {
            if (mode === "placing") {
              setMode("off")
            } else {
              setMode("placing")
              setOpenThreadId(null)
              setNewPin(null)
            }
          }}
          className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg text-lg transition-all text-white"
          style={{
            backgroundColor: mode === "placing" ? "#ef4444" : accentColor,
            transform: mode === "placing" ? "scale(1.1)" : undefined,
          }}
          title={mode === "placing" ? "Cancel" : "Add comment"}
        >
          {mode === "placing" ? "\u00d7" : "\uD83D\uDCAC"}
        </button>
      </div>

      {mode === "placing" && (
        <div
          className="fixed top-0 left-0 right-0 z-50 text-white text-center py-2 text-sm font-medium shadow-lg"
          style={{ backgroundColor: accentColor }}
        >
          Click anywhere on the page to leave a comment
        </div>
      )}

      {visibleThreads.map((thread) => {
        const pos = getPosition(thread[0].id)
        return (
          <div key={thread[0].id}>
            <CommentPin
              thread={thread}
              position={pos}
              isOpen={openThreadId === thread[0].id}
              onOpen={() =>
                setOpenThreadId(openThreadId === thread[0].id ? null : thread[0].id)
              }
              accentColor={accentColor}
            />
            {openThreadId === thread[0].id && (
              <ThreadPanel
                thread={thread}
                position={pos}
                onClose={() => setOpenThreadId(null)}
                onReply={(text, author) => submitReply(thread[0].id, text, author)}
                onResolve={(resolved) => toggleResolve(thread[0].id, resolved)}
                accentColor={accentColor}
              />
            )}
          </div>
        )
      })}

      {newPin && (
        <NewCommentForm
          xPercent={newPin.xPercent}
          yOffset={newPin.yOffset}
          onSubmit={submitComment}
          onCancel={() => setNewPin(null)}
          accentColor={accentColor}
        />
      )}
    </div>
  )
}
