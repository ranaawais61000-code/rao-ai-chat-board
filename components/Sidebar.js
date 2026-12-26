"use client";

import { useRef, useState } from "react";
import {
  PlusIcon,
  TrashIcon,
  PencilIcon,
  SearchIcon,
  CloseIcon,
} from "./Icons";

// Sidebar: RAO AI logo, New Chat button, search aur purani chats ki list
export default function Sidebar({
  chats,
  activeId,
  isOpen,
  collapsed,
  onClose,
  onCollapse,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onRenameChat,
}) {
  // Kaun si chat ka naam badla ja raha hai aur naya text kya hai
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");

  // Search box ka text
  const [query, setQuery] = useState("");

  // Esc dabane par rename cancel karne ke liye
  const cancelRef = useRef(false);

  // Search: chat ke naam ya kisi bhi message mein text mile to chat dikhao
  const q = query.trim().toLowerCase();
  const visibleChats = q
    ? chats.filter(
        (chat) =>
          chat.title.toLowerCase().includes(q) ||
          chat.messages.some((m) => m.content.toLowerCase().includes(q)),
      )
    : chats;

  // Rename shuru karna
  function startEdit(chat) {
    setEditingId(chat.id);
    setEditText(chat.title);
  }

  // Rename khatam karna: naam save karna (ya cancel hone par chhor dena)
  function finishEdit() {
    if (!cancelRef.current) {
      const trimmed = editText.trim();
      // Khali naam save nahi hota, purana naam rehta hai
      if (trimmed && editingId) onRenameChat(editingId, trimmed);
    }
    cancelRef.current = false;
    setEditingId(null);
  }

  // Enter = save, Esc = cancel
  function handleEditKeyDown(e) {
    if (e.key === "Enter") {
      e.currentTarget.blur(); // blur hone par finishEdit chalta hai
    } else if (e.key === "Escape") {
      cancelRef.current = true;
      e.currentTarget.blur();
    }
  }

  // Search box mein Esc dabane par search saaf
  function handleSearchKeyDown(e) {
    if (e.key === "Escape") setQuery("");
  }

  return (
    <>
      {/* Mobile par sidebar khulne par peeche ka dhundla parda */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* collapsed hone par laptop par sidebar poora chhup jata hai (md:hidden) */}
      <aside
        className={`rao-sidebar-bg fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-gray-200 bg-gray-50 transition-transform md:static md:translate-x-0 dark:border-gray-800 dark:bg-gray-900 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "md:hidden" : ""}`}
      >
        {/* Logo aur naam. R logo par click karne se sidebar band hota hai */}
        <div className="flex items-center gap-3 px-4 py-5">
          <button
            onClick={onCollapse}
            title="Close sidebar"
            aria-label="Close sidebar"
            className="rao-gradient flex h-9 w-9 items-center justify-center rounded-xl text-lg font-bold text-white transition hover:opacity-85"
          >
            R
          </button>
          <span className="rao-gradient-text text-xl font-semibold">
            RAO AI
          </span>
        </div>

        {/* New Chat button */}
        <div className="px-3 pb-3">
          <button
            onClick={onNewChat}
            className="flex w-full items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <PlusIcon size={18} />
            New Chat
          </button>
        </div>

        {/* Search box (jab kam az kam ek chat ho) */}
        {chats.length > 0 && (
          <div className="px-3 pb-3">
            <div className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-2 focus-within:border-purple-300 dark:border-gray-700 dark:bg-gray-800">
              <span className="text-gray-400">
                <SearchIcon size={16} />
              </span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search chats..."
                className="min-w-0 flex-1 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400 dark:text-gray-100"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  aria-label="Clear search"
                >
                  <CloseIcon size={16} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Chat history */}
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <p className="px-2 pb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
            {q ? "Search results" : "Recent"}
          </p>

          {chats.length === 0 && (
            <p className="px-2 text-sm text-gray-400">No chats yet</p>
          )}

          {chats.length > 0 && visibleChats.length === 0 && (
            <p className="px-2 text-sm text-gray-400">No chats found</p>
          )}

          {visibleChats.map((chat) => (
            <div
              key={chat.id}
              className={`group mb-1 flex items-center rounded-lg ${
                chat.id === activeId
                  ? "bg-blue-100 dark:bg-gray-700"
                  : "hover:bg-gray-200 dark:hover:bg-gray-800"
              }`}
            >
              {editingId === chat.id ? (
                // Rename ka input box
                <input
                  autoFocus
                  value={editText}
                  maxLength={40}
                  onChange={(e) => setEditText(e.target.value)}
                  onKeyDown={handleEditKeyDown}
                  onBlur={finishEdit}
                  onFocus={(e) => e.target.select()}
                  className="mx-1 my-1 min-w-0 flex-1 rounded-md border border-purple-300 bg-white px-2 py-1 text-sm text-gray-800 outline-none dark:border-purple-500 dark:bg-gray-800 dark:text-gray-100"
                />
              ) : (
                <>
                  <button
                    onClick={() => onSelectChat(chat.id)}
                    className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm text-gray-700 dark:text-gray-200"
                  >
                    {chat.title}
                  </button>
                  <button
                    onClick={() => startEdit(chat)}
                    className="px-1.5 text-gray-400 hover:text-blue-500"
                    aria-label="Rename chat"
                  >
                    <PencilIcon size={16} />
                  </button>
                  <button
                    onClick={() => onDeleteChat(chat.id)}
                    className="pl-1.5 pr-2 text-gray-400 hover:text-red-500"
                    aria-label="Delete chat"
                  >
                    <TrashIcon size={16} />
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      </aside>
    </>
  );
}
