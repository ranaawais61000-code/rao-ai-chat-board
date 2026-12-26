"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import CodeBlock from "./CodeBlock";
import { CopyIcon, CheckIcon, RefreshIcon, PencilIcon } from "./Icons";

// Chhota helper: HTML tag par dir="auto" lagata hai, taake Urdu script
// right-to-left aur English left-to-right khud dikhe
const auto = (Tag) =>
  function AutoDir({ node, ...props }) {
    return <Tag dir="auto" {...props} />;
  };

// Markdown ke hisson ka design
const markdownComponents = {
  // Code block ka dabba (language aur Copy code button ke saath)
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,

  // Link naye tab mein khulta hai
  a: ({ node, children, href }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),

  // Table: chhoti screen par side mein scroll ho sake
  table: ({ node, ...props }) => (
    <div className="table-wrap">
      <table {...props} />
    </div>
  ),

  p: auto("p"),
  h1: auto("h1"),
  h2: auto("h2"),
  h3: auto("h3"),
  h4: auto("h4"),
  ul: auto("ul"),
  ol: auto("ol"),
  li: auto("li"),
  blockquote: auto("blockquote"),
};

// Ek single message: user ka (right side), AI ka (left side) ya error
// onRegenerate: sirf aakhri AI message ko milta hai
// onEdit: user ke message ko milta hai (jab jawab na aa raha ho)
export default function MessageBubble({
  id,
  role,
  content,
  isError,
  onRegenerate,
  onEdit,
}) {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState("");

  // AI ka poora jawab copy karne ka function
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  }

  // Error message: lal rang ka dabba aur "Try again" button
  if (isError) {
    return (
      <div className="flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-100 text-sm font-bold text-red-600 dark:bg-red-950">
          !
        </div>
        <div className="min-w-0 flex-1">
          <div className="break-words rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
            {content}
          </div>
          {onRegenerate && (
            <button
              onClick={onRegenerate}
              className="mt-2 flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-200"
            >
              <RefreshIcon size={14} />
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  // ---------- User ka message ----------
  if (role === "user") {
    // Edit shuru karna
    function startEdit() {
      setEditText(content);
      setIsEditing(true);
    }

    // Edit save karke naya jawab maangna
    function saveEdit() {
      const trimmed = editText.trim();
      if (!trimmed || !onEdit) return;
      setIsEditing(false);
      onEdit(id, trimmed);
    }

    // Enter = save, Shift + Enter = nayi line, Esc = cancel
    function handleEditKeyDown(e) {
      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
        e.preventDefault();
        saveEdit();
      } else if (e.key === "Escape") {
        setIsEditing(false);
      }
    }

    // Edit mode: textarea aur Cancel / Send buttons
    // (agar jawab aana shuru ho jaye to edit mode khud band ho jata hai)
    if (isEditing && onEdit) {
      return (
        <div className="flex justify-end">
          <div className="w-full max-w-[85%] rounded-2xl border border-purple-300 bg-white p-3 dark:border-purple-500 dark:bg-gray-800">
            <textarea
              autoFocus
              dir="auto"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onKeyDown={handleEditKeyDown}
              onFocus={(e) =>
                e.target.setSelectionRange(
                  e.target.value.length,
                  e.target.value.length,
                )
              }
              rows={3}
              className="w-full resize-y bg-transparent text-gray-900 outline-none dark:text-gray-100"
            />
            <div className="mt-2 flex justify-end gap-2">
              <button
                onClick={() => setIsEditing(false)}
                className="rounded-full px-4 py-1.5 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
                disabled={!editText.trim()}
                className="rao-gradient rounded-full px-4 py-1.5 text-sm font-medium text-white disabled:opacity-40"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Normal user message, saath mein edit ka pencil
    return (
      <div className="group flex items-start justify-end gap-2">
        {onEdit && (
          <button
            onClick={startEdit}
            className="mt-2 text-gray-400 hover:text-blue-500 focus:opacity-100 md:opacity-0 md:group-hover:opacity-100"
            aria-label="Edit message"
          >
            <PencilIcon size={16} />
          </button>
        )}
        <div
          dir="auto"
          className="rao-soft-gradient max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md px-4 py-2.5 text-gray-900 dark:text-gray-100"
        >
          {content}
        </div>
      </div>
    );
  }

  // ---------- AI ka message (Markdown ke sath) ----------
  return (
    <div className="flex items-start gap-3">
      <div className="rao-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white">
        R
      </div>
      <div className="min-w-0 flex-1">
        <div className="markdown pt-1 text-gray-800 dark:text-gray-100">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={markdownComponents}
          >
            {content}
          </ReactMarkdown>
        </div>

        {/* Copy aur Regenerate buttons */}
        <div className="mt-2 flex items-center gap-4">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
            {copied ? "Copied" : "Copy"}
          </button>

          {onRegenerate && (
            <button
              onClick={onRegenerate}
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <RefreshIcon size={14} />
              Regenerate
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
