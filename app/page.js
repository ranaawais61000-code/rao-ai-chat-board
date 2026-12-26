"use client";

import { useState, useEffect, useRef } from "react";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import ChatInput from "../components/ChatInput";
import { MenuIcon, SunIcon, MoonIcon, TrashIcon } from "../components/Icons";
import { MODELS, DEFAULT_MODEL_ID } from "../lib/models";

// localStorage mein data rakhne ke naam (keys)
const CHATS_KEY = "rao-ai-chats";
const THEME_KEY = "rao-ai-theme";
const MODEL_KEY = "rao-ai-model";
const SIDEBAR_KEY = "rao-ai-sidebar";

// Har chat aur message ke liye unique id
function makeId() {
  return Date.now().toString() + Math.random().toString(36).slice(2, 8);
}

export default function Home() {
  // chats = [{ id, title, messages: [{ id, role, content, isError? }] }]
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);

  // sidebarOpen = mobile par sidebar khula hai ya nahi
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // desktopCollapsed = laptop par sidebar band (chhupa hua) hai ya nahi
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  const [darkMode, setDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Kaun sa model chuna hua hai
  const [model, setModel] = useState(DEFAULT_MODEL_ID);

  // loaded = saved data parha ja chuka hai ya nahi.
  // Is ke baghair khali chats purani saved chats ko mita deti.
  const [loaded, setLoaded] = useState(false);

  // Stop button ke liye: chalti hui request ko rokne wala controller
  const abortRef = useRef(null);

  // 1) Page khulte hi saved chats, theme, model aur sidebar ki halat parhna
  useEffect(() => {
    try {
      const savedChats = localStorage.getItem(CHATS_KEY);
      if (savedChats) {
        const parsed = JSON.parse(savedChats);
        if (Array.isArray(parsed)) {
          // Khali AI messages (adhoore) hata do
          const cleaned = parsed.map((c) => ({
            ...c,
            messages: (c.messages || []).filter(
              (m) => !(m.role === "assistant" && m.content === ""),
            ),
          }));
          setChats(cleaned);
        }
      }
      if (localStorage.getItem(THEME_KEY) === "dark") {
        setDarkMode(true);
      }
      // Saved model sirf tab lo jab wo abhi bhi list mein ho
      const savedModel = localStorage.getItem(MODEL_KEY);
      if (savedModel && MODELS.some((m) => m.id === savedModel)) {
        setModel(savedModel);
      }
      if (localStorage.getItem(SIDEBAR_KEY) === "collapsed") {
        setDesktopCollapsed(true);
      }
    } catch (error) {
      console.error("Could not read saved data:", error);
    }
    setLoaded(true);
  }, []);

  // 2) Chats badalne par save karna (jawab aate waqt nahi, jab mukammal ho)
  useEffect(() => {
    if (!loaded || isLoading) return;
    try {
      localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
    } catch (error) {
      console.error("Could not save chats:", error);
    }
  }, [chats, isLoading, loaded]);

  // 3) Dark mode: <html> par "dark" class lagana aur theme save karna
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    if (!loaded) return;
    try {
      localStorage.setItem(THEME_KEY, darkMode ? "dark" : "light");
    } catch (error) {
      console.error("Could not save theme:", error);
    }
  }, [darkMode, loaded]);

  // 4) Model badalne par save karna
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(MODEL_KEY, model);
    } catch (error) {
      console.error("Could not save model:", error);
    }
  }, [model, loaded]);

  // 5) Sidebar ki halat save karna
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(
        SIDEBAR_KEY,
        desktopCollapsed ? "collapsed" : "open",
      );
    } catch (error) {
      console.error("Could not save sidebar state:", error);
    }
  }, [desktopCollapsed, loaded]);

  // Jo chat abhi khuli hai
  const activeChat = chats.find((c) => c.id === activeId);
  const messages = activeChat ? activeChat.messages : [];

  // Kisi ek chat ko update karne ka chhota helper
  function updateChat(chatId, updater) {
    setChats((prev) => prev.map((c) => (c.id === chatId ? updater(c) : c)));
  }

  // R logo par click: sidebar band karna (mobile aur laptop dono par)
  function handleCollapseSidebar() {
    setSidebarOpen(false);
    setDesktopCollapsed(true);
  }

  // Menu button par click: sidebar kholna (mobile aur laptop dono par)
  function handleOpenSidebar() {
    setSidebarOpen(true);
    setDesktopCollapsed(false);
  }

  // New Chat: welcome screen par wapas
  function handleNewChat() {
    setActiveId(null);
    setSidebarOpen(false);
  }

  // Sidebar se purani chat kholna
  function handleSelectChat(id) {
    setActiveId(id);
    setSidebarOpen(false);
  }

  // Chat delete karna
  function handleDeleteChat(id) {
    if (id === activeId) {
      abortRef.current?.abort(); // agar jawab aa raha ho to rok do
      setActiveId(null);
    }
    setChats((prev) => prev.filter((c) => c.id !== id));
  }

  // Chat ka naam badalna (max 40 characters)
  function handleRenameChat(id, newTitle) {
    updateChat(id, (c) => ({ ...c, title: newTitle.slice(0, 40) }));
  }

  // Clear chat: sirf messages saaf karna
  function handleClearChat() {
    abortRef.current?.abort();
    updateChat(activeId, (c) => ({ ...c, title: "New Chat", messages: [] }));
  }

  // Stop button dabane par
  function handleStop() {
    abortRef.current?.abort();
  }

  // Groq se jawab lena aur AI ke message (aiId) mein likhte jana.
  // Ye function handleSend, handleRegenerate aur handleEdit teeno use karte hain.
  async function streamReply(chatId, aiId, history) {
    setIsLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;

    let fullText = "";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // model bhi bhejna, server approved list mein check karega
        body: JSON.stringify({ messages: history, model }),
        signal: controller.signal,
      });

      // Agar server ne error bheja
      if (!res.ok) {
        let message = "Something went wrong. Please try again.";
        try {
          const data = await res.json();
          if (data.error) message = data.error;
        } catch {}
        throw new Error(message);
      }

      if (!res.body) {
        throw new Error("No response was received. Please try again.");
      }

      // Jawab ke tukde ek ek karke parhna
      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        fullText += decoder.decode(value, { stream: true });
        const snapshot = fullText;

        // AI ke message ka text barhate jao
        updateChat(chatId, (c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === aiId ? { ...m, content: snapshot } : m,
          ),
        }));
      }

      if (fullText.trim() === "") {
        throw new Error("The AI sent an empty reply. Please try again.");
      }
    } catch (error) {
      if (error.name === "AbortError") {
        // User ne Stop dabaya: jo text aa chuka wo rakho, khali message hata do
        updateChat(chatId, (c) => ({
          ...c,
          messages: c.messages.filter(
            (m) => !(m.id === aiId && m.content === ""),
          ),
        }));
      } else {
        // Dost-numa error message
        const message =
          error instanceof TypeError
            ? "Could not reach the server. Check your internet and make sure npm run dev is running."
            : error.message || "Something went wrong. Please try again.";

        if (fullText === "") {
          // Khali AI message ko error se badal do
          updateChat(chatId, (c) => ({
            ...c,
            messages: c.messages.map((m) =>
              m.id === aiId ? { ...m, content: message, isError: true } : m,
            ),
          }));
        } else {
          // Adha jawab aa chuka tha: use rakho aur neeche error jodo
          updateChat(chatId, (c) => ({
            ...c,
            messages: [
              ...c.messages,
              {
                id: makeId(),
                role: "assistant",
                content: message,
                isError: true,
              },
            ],
          }));
        }
      }
    } finally {
      setIsLoading(false);
      abortRef.current = null;
    }
  }

  // Message bhejna (suggestion cards bhi isi function ko use karte hain)
  function handleSend(text) {
    if (isLoading) return;

    const userMsg = { id: makeId(), role: "user", content: text };
    const aiId = makeId();
    const emptyAiMsg = { id: aiId, role: "assistant", content: "" };

    let chatId = activeId;
    const previousMessages = activeChat ? activeChat.messages : [];

    if (!chatId) {
      // Nayi chat banao
      chatId = makeId();
      const newChat = {
        id: chatId,
        title: text.slice(0, 30),
        messages: [userMsg, emptyAiMsg],
      };
      setChats((prev) => [newChat, ...prev]);
      setActiveId(chatId);
    } else {
      // Maujooda chat mein user ka message aur khali AI message jodo
      updateChat(chatId, (c) => ({
        ...c,
        title: c.messages.length === 0 ? text.slice(0, 30) : c.title,
        messages: [...c.messages, userMsg, emptyAiMsg],
      }));
    }

    // Groq ko sirf role aur content bhejna (error aur khali messages nahi)
    const history = [...previousMessages, userMsg]
      .filter((m) => !m.isError && m.content.trim() !== "")
      .map((m) => ({ role: m.role, content: m.content }));

    streamReply(chatId, aiId, history);
  }

  // Aakhri jawab dobara banwana
  function handleRegenerate() {
    if (isLoading || !activeChat) return;

    // Aakhri user message dhoondna
    const msgs = activeChat.messages;
    let lastUserIndex = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === "user") {
        lastUserIndex = i;
        break;
      }
    }
    if (lastUserIndex === -1) return;

    // Us ke baad ke saare AI messages (purana jawab ya error) hata do
    const kept = msgs.slice(0, lastUserIndex + 1);
    const aiId = makeId();
    const emptyAiMsg = { id: aiId, role: "assistant", content: "" };

    updateChat(activeChat.id, (c) => ({
      ...c,
      messages: [...kept, emptyAiMsg],
    }));

    const history = kept
      .filter((m) => !m.isError && m.content.trim() !== "")
      .map((m) => ({ role: m.role, content: m.content }));

    streamReply(activeChat.id, aiId, history);
  }

  // User ka purana message badalna aur naya jawab maangna
  function handleEdit(messageId, newText) {
    if (isLoading || !activeChat) return;

    const msgs = activeChat.messages;
    const index = msgs.findIndex((m) => m.id === messageId);
    if (index === -1) return;

    // Is message se pehle ke messages + naye text wala message.
    // Is ke baad ke saare messages hata diye jate hain.
    const editedMsg = { ...msgs[index], content: newText };
    const kept = [...msgs.slice(0, index), editedMsg];

    const aiId = makeId();
    const emptyAiMsg = { id: aiId, role: "assistant", content: "" };

    updateChat(activeChat.id, (c) => ({
      ...c,
      // Agar pehla message badla hai to chat ka naam bhi naya
      title: index === 0 ? newText.slice(0, 30) : c.title,
      messages: [...kept, emptyAiMsg],
    }));

    const history = kept
      .filter((m) => !m.isError && m.content.trim() !== "")
      .map((m) => ({ role: m.role, content: m.content }));

    streamReply(activeChat.id, aiId, history);
  }

  // Menu button aur header ka naam: laptop par sirf tab dikhao jab sidebar band ho
  const menuVisibility = desktopCollapsed ? "" : "md:hidden";

  return (
    <div className="rao-app-bg flex h-dvh bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <Sidebar
        chats={chats}
        activeId={activeId}
        isOpen={sidebarOpen}
        collapsed={desktopCollapsed}
        onClose={() => setSidebarOpen(false)}
        onCollapse={handleCollapseSidebar}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        onRenameChat={handleRenameChat}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Upar ki header */}
        <header className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenSidebar}
              className={`rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 ${menuVisibility}`}
              aria-label="Open sidebar"
              title="Open sidebar"
            >
              <MenuIcon />
            </button>
            <span
              className={`rao-gradient-text text-lg font-semibold ${menuVisibility}`}
            >
              RAO AI
            </span>
          </div>

          <div className="flex items-center gap-1">
            {/* Model chunne ka dropdown (jawab aate waqt band rehta hai) */}
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              disabled={isLoading}
              aria-label="Choose model"
              className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-gray-700 outline-none hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>

            {messages.length > 0 && (
              <button
                onClick={handleClearChat}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <TrashIcon size={16} />
                Clear
              </button>
            )}
            <button
              onClick={() => setDarkMode((prev) => !prev)}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Toggle theme"
            >
              {darkMode ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        </header>

        <ChatWindow
          messages={messages}
          isLoading={isLoading}
          onRegenerate={handleRegenerate}
          onEdit={handleEdit}
          onSuggestion={handleSend}
        />
        <ChatInput
          onSend={handleSend}
          onStop={handleStop}
          isGenerating={isLoading}
        />
      </div>
    </div>
  );
}
