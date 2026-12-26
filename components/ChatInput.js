"use client";

import { useRef, useState } from "react";
import { SendIcon } from "./Icons";

// Message likhne ka box, send button aur stop button
export default function ChatInput({ onSend, onStop, isGenerating }) {
  const [text, setText] = useState("");
  const textareaRef = useRef(null);

  // Likhte waqt box ki height khud barhti hai (max 160px)
  function handleChange(e) {
    setText(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
  }

  // Message bhejna
  function submit() {
    const trimmed = text.trim();
    if (!trimmed || isGenerating) return;
    onSend(trimmed);
    setText("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }

  // Enter = send, Shift + Enter = nayi line
  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="px-4 pb-4 pt-2">
      <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-3xl border border-gray-200 bg-gray-50 px-4 py-2 focus-within:border-purple-300 dark:border-gray-700 dark:bg-gray-800">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Message RAO AI..."
          className="max-h-40 flex-1 resize-none bg-transparent py-2 text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100"
        />

        {isGenerating ? (
          // Jawab aate waqt: Stop button
          <button
            onClick={onStop}
            className="mb-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-800 dark:bg-gray-200"
            aria-label="Stop generating"
          >
            <span className="h-3 w-3 rounded-sm bg-white dark:bg-gray-900" />
          </button>
        ) : (
          // Normal halat: Send button
          <button
            onClick={submit}
            disabled={!text.trim()}
            className="rao-gradient mb-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-40"
            aria-label="Send message"
          >
            <SendIcon size={16} />
          </button>
        )}
      </div>
      <p className="mt-2 text-center text-xs text-gray-400">
        RAO AI can make mistakes. Check important information.
      </p>
    </div>
  );
}
