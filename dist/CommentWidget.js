"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";
const AUTHOR_KEY = "comment-author";
function getStoredAuthor() {
    if (typeof window === "undefined")
        return "";
    return localStorage.getItem(AUTHOR_KEY) ?? "";
}
function setStoredAuthor(name) {
    localStorage.setItem(AUTHOR_KEY, name);
}
// --- Pin component ---
function CommentPin({ thread, onOpen, isOpen, accentColor, }) {
    const root = thread[0];
    const replyCount = thread.length - 1;
    return (_jsxs("div", { className: "absolute z-40 -translate-x-1/2 -translate-y-full group", style: { left: `${root.xPercent}%`, top: root.yOffset }, children: [_jsx("button", { onClick: onOpen, className: "w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-lg transition-transform hover:scale-110", style: {
                    backgroundColor: accentColor,
                    transform: isOpen ? "scale(1.1)" : undefined,
                }, title: `${root.author}: ${root.text}`, children: replyCount > 0 ? replyCount + 1 : "" }), _jsx("div", { className: "w-0 h-0 border-l-4 border-r-4 border-t-[6px] border-l-transparent border-r-transparent mx-auto", style: { borderTopColor: accentColor } })] }));
}
// --- Thread panel ---
function ThreadPanel({ thread, onClose, onReply, accentColor, }) {
    const [replyText, setReplyText] = useState("");
    const [author, setAuthor] = useState(getStoredAuthor);
    const [sending, setSending] = useState(false);
    const root = thread[0];
    async function handleSubmit(e) {
        e.preventDefault();
        if (!replyText.trim() || !author.trim() || sending)
            return;
        setSending(true);
        setStoredAuthor(author);
        await onReply(replyText.trim(), author.trim());
        setReplyText("");
        setSending(false);
    }
    return (_jsx("div", { className: "absolute z-50 -translate-x-1/2", style: { left: `${root.xPercent}%`, top: root.yOffset + 8 }, children: _jsxs("div", { className: "bg-white border border-gray-200 rounded-xl shadow-2xl w-80 max-h-96 flex flex-col overflow-hidden", children: [_jsxs("div", { className: "flex items-center justify-between px-4 py-2.5 border-b border-gray-100 bg-gray-50", children: [_jsxs("span", { className: "text-xs text-gray-500 font-medium", children: [thread.length, " ", thread.length === 1 ? "comment" : "comments"] }), _jsx("button", { onClick: onClose, className: "text-gray-400 hover:text-gray-600 text-lg leading-none", children: "\u00D7" })] }), _jsx("div", { className: "flex-1 overflow-y-auto divide-y divide-gray-50 px-4", children: thread.map((c) => (_jsxs("div", { className: "py-3", children: [_jsxs("div", { className: "flex items-center gap-2 mb-1", children: [_jsx("span", { className: "text-xs font-semibold text-gray-900", children: c.author }), _jsx("span", { className: "text-[10px] text-gray-400", children: new Date(c.createdAt).toLocaleDateString("en-GB", {
                                            day: "numeric",
                                            month: "short",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        }) })] }), _jsx("p", { className: "text-sm text-gray-700 leading-snug", children: c.text })] }, c.id))) }), _jsxs("form", { onSubmit: handleSubmit, className: "border-t border-gray-100 p-3 space-y-2 bg-gray-50", children: [!getStoredAuthor() && (_jsx("input", { type: "text", placeholder: "Your name", value: author, onChange: (e) => setAuthor(e.target.value), className: "w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent", style: { "--tw-ring-color": accentColor } })), _jsxs("div", { className: "flex gap-2", children: [_jsx("input", { type: "text", placeholder: "Reply...", value: replyText, onChange: (e) => setReplyText(e.target.value), className: "flex-1 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent", style: { "--tw-ring-color": accentColor } }), _jsx("button", { type: "submit", disabled: !replyText.trim() || !author.trim() || sending, className: "px-3 py-1.5 text-sm font-medium text-white rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors", style: { backgroundColor: accentColor }, children: sending ? "..." : "Send" })] })] })] }) }));
}
// --- New comment form ---
function NewCommentForm({ xPercent, yOffset, onSubmit, onCancel, accentColor, }) {
    const [author, setAuthor] = useState(getStoredAuthor);
    const [text, setText] = useState("");
    const [sending, setSending] = useState(false);
    const inputRef = useRef(null);
    useEffect(() => {
        inputRef.current?.focus();
    }, []);
    async function handleSubmit(e) {
        e.preventDefault();
        if (!text.trim() || !author.trim() || sending)
            return;
        setSending(true);
        setStoredAuthor(author);
        await onSubmit(author.trim(), text.trim());
    }
    return (_jsx("div", { className: "absolute z-50 -translate-x-1/2", style: { left: `${xPercent}%`, top: yOffset + 8 }, children: _jsxs("div", { className: "bg-white border border-gray-200 rounded-xl shadow-2xl w-72 overflow-hidden", children: [_jsxs("div", { className: "px-4 py-2.5 border-b border-gray-100 bg-gray-50 flex items-center justify-between", children: [_jsx("span", { className: "text-xs font-medium text-gray-500", children: "New comment" }), _jsx("button", { onClick: onCancel, className: "text-gray-400 hover:text-gray-600 text-lg leading-none", children: "\u00D7" })] }), _jsxs("form", { onSubmit: handleSubmit, className: "p-3 space-y-2", children: [_jsx("input", { type: "text", placeholder: "Your name", value: author, onChange: (e) => setAuthor(e.target.value), className: "w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent", style: { "--tw-ring-color": accentColor } }), _jsx("input", { ref: inputRef, type: "text", placeholder: "Leave a comment...", value: text, onChange: (e) => setText(e.target.value), className: "w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:border-transparent", style: { "--tw-ring-color": accentColor } }), _jsx("button", { type: "submit", disabled: !text.trim() || !author.trim() || sending, className: "w-full px-3 py-1.5 text-sm font-medium text-white rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors", style: { backgroundColor: accentColor }, children: sending ? "Sending..." : "Comment" })] })] }) }));
}
export function CommentWidget({ accentColor = "#16a34a", apiPath = "/api/comments", } = {}) {
    const pathname = usePathname();
    const [comments, setComments] = useState([]);
    const [mode, setMode] = useState("off");
    const [openThreadId, setOpenThreadId] = useState(null);
    const [newPin, setNewPin] = useState(null);
    const [showPins, setShowPins] = useState(true);
    const loadComments = useCallback(async () => {
        const res = await fetch(`${apiPath}?page=${encodeURIComponent(pathname)}`);
        if (res.ok)
            setComments(await res.json());
    }, [pathname, apiPath]);
    useEffect(() => {
        loadComments();
    }, [loadComments]);
    useEffect(() => {
        setOpenThreadId(null);
        setNewPin(null);
        setMode("off");
    }, [pathname]);
    useEffect(() => {
        if (mode !== "placing")
            return;
        function handleClick(e) {
            const target = e.target;
            if (target.closest("[data-comment-widget]"))
                return;
            e.preventDefault();
            e.stopPropagation();
            const bodyRect = document.body.getBoundingClientRect();
            const xPercent = Math.round(((e.pageX) / bodyRect.width) * 1000) / 10;
            const yOffset = e.pageY;
            setNewPin({ xPercent, yOffset });
            setMode("off");
        }
        document.addEventListener("click", handleClick, true);
        return () => document.removeEventListener("click", handleClick, true);
    }, [mode]);
    async function submitComment(author, text) {
        if (!newPin)
            return;
        const res = await fetch(apiPath, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                page: pathname,
                author,
                text,
                selector: "body",
                xPercent: newPin.xPercent,
                yOffset: newPin.yOffset,
                parentId: null,
            }),
        });
        if (res.ok) {
            setNewPin(null);
            loadComments();
        }
    }
    async function submitReply(parentId, text, author) {
        const parent = comments.find((c) => c.id === parentId);
        if (!parent)
            return;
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
                parentId,
            }),
        });
        if (res.ok)
            loadComments();
    }
    const rootComments = comments.filter((c) => c.parentId === null);
    const threads = rootComments.map((root) => {
        const replies = comments
            .filter((c) => c.parentId === root.id)
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        return [root, ...replies];
    });
    const commentCount = comments.length;
    return (_jsxs("div", { "data-comment-widget": true, children: [_jsxs("div", { className: "fixed bottom-5 right-5 z-50 flex items-center gap-2", children: [commentCount > 0 && (_jsx("button", { onClick: () => setShowPins(!showPins), className: `h-10 px-3 rounded-full text-xs font-medium shadow-lg transition-colors ${showPins
                            ? "bg-white text-gray-700 border border-gray-200"
                            : "bg-gray-200 text-gray-500"}`, children: showPins ? `${commentCount} comment${commentCount !== 1 ? "s" : ""}` : "Show comments" })), _jsx("button", { onClick: () => {
                            if (mode === "placing") {
                                setMode("off");
                            }
                            else {
                                setMode("placing");
                                setOpenThreadId(null);
                                setNewPin(null);
                            }
                        }, className: "w-12 h-12 rounded-full flex items-center justify-center shadow-lg text-lg transition-all text-white", style: {
                            backgroundColor: mode === "placing" ? "#ef4444" : accentColor,
                            transform: mode === "placing" ? "scale(1.1)" : undefined,
                        }, title: mode === "placing" ? "Cancel" : "Add comment", children: mode === "placing" ? "\u00d7" : "\uD83D\uDCAC" })] }), mode === "placing" && (_jsx("div", { className: "fixed top-0 left-0 right-0 z-50 text-white text-center py-2 text-sm font-medium shadow-lg", style: { backgroundColor: accentColor }, children: "Click anywhere on the page to leave a comment" })), showPins && threads.map((thread) => (_jsxs("div", { children: [_jsx(CommentPin, { thread: thread, isOpen: openThreadId === thread[0].id, onOpen: () => setOpenThreadId(openThreadId === thread[0].id ? null : thread[0].id), accentColor: accentColor }), openThreadId === thread[0].id && (_jsx(ThreadPanel, { thread: thread, onClose: () => setOpenThreadId(null), onReply: (text, author) => submitReply(thread[0].id, text, author), accentColor: accentColor }))] }, thread[0].id))), newPin && (_jsx(NewCommentForm, { xPercent: newPin.xPercent, yOffset: newPin.yOffset, onSubmit: submitComment, onCancel: () => setNewPin(null), accentColor: accentColor }))] }));
}
