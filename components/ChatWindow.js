"use client";

import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";

const WELCOME_TEXT = "Hello! I'm RAO AI. How can I help you today?";

// Welcome screen ke tayyar sawal (cards). Dabane par seedha bhej diye jate hain.
const SUGGESTIONS = [
  {
    title: "Write code",
    text: "Write a JavaScript function that reverses a string and explain it step by step",
  },
  {
    title: "Explain simply",
    text: "Explain how the internet works in simple words with an example",
  },
  {
    title: "Write an email",
    text: "Write a polite email to my teacher asking for more time to submit my assignment",
  },
  {
    title: "Give me ideas",
    text: "Give me 5 beginner-friendly project ideas for Next.js with short descriptions",
  },
];

// Messages ki list ya welcome screen dikhata hai
export default function ChatWindow({
  messages,
  isLoading,
  onRegenerate,
  onEdit,
  onSuggestion,
}) {
  const bottomRef = useRef(null);

  // Jis AI message mein abhi tak koi text nahi aaya use bubble mein nahi dikhana
  const visibleMessages = messages.filter(
    (m) => !(m.role === "assistant" && m.content === ""),
  );
  const lastIndex = visibleMessages.length - 1;

  // Loading dots tab dikhao jab jawab ka pehla lafz abhi tak nahi aaya
  const lastMessage = messages[messages.length - 1];
  const showDots =
    isLoading &&
    lastMessage?.role === "assistant" &&
    lastMessage.content === "";

  // Naya text aane par neeche tak auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: isLoading ? "auto" : "smooth",
    });
  }, [messages, isLoading]);

  // Agar koi message nahi to welcome screen aur suggestion cards
  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-8 overflow-y-auto px-6 py-8">
        <h1 className="rao-gradient-text max-w-xl text-center text-3xl font-semibold leading-tight sm:text-4xl">
          {WELCOME_TEXT}
        </h1>

        <div className="grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
          {SUGGESTIONS.map((item) => (
            <button
              key={item.title}
              onClick={() => onSuggestion?.(item.text)}
              className="rounded-2xl border border-gray-200 bg-white/80 p-4 text-left transition hover:border-purple-300 hover:bg-white hover:shadow-sm dark:border-gray-700 dark:bg-gray-800/60 dark:hover:border-purple-500 dark:hover:bg-gray-800"
            >
              <p className="rao-gradient-text inline-block text-sm font-semibold">
                {item.title}
              </p>
              <p className="mt-1 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
                {item.text}
              </p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
        {visibleMessages.map((msg, index) => (
          <MessageBubble
            key={msg.id}
            id={msg.id}
            role={msg.role}
            content={msg.content}
            isError={msg.isError}
            // Regenerate sirf aakhri AI message par, aur jab jawab na aa raha ho
            onRegenerate={
              index === lastIndex && msg.role === "assistant" && !isLoading
                ? onRegenerate
                : undefined
            }
            // Edit sirf user ke messages par, aur jab jawab na aa raha ho
            onEdit={msg.role === "user" && !isLoading ? onEdit : undefined}
          />
        ))}

        {/* Loading indicator (teen dots) */}
        {showDots && (
          <div className="flex items-center gap-3">
            <div className="rao-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white">
              R
            </div>
            <div className="flex animate-pulse gap-1">
              <span className="h-2 w-2 rounded-full bg-blue-400" />
              <span className="h-2 w-2 rounded-full bg-purple-400" />
              <span className="h-2 w-2 rounded-full bg-blue-400" />
            </div>
          </div>
        )}

        {/* Is element tak scroll hota hai */}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
