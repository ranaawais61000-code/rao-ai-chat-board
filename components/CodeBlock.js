"use client";

import { useState } from "react";
import { CopyIcon, CheckIcon } from "./Icons";

// Code ka dabba: upar language ka naam aur Copy button
export default function CodeBlock({ children }) {
  const [copied, setCopied] = useState(false);

  // react-markdown <pre> ke andar <code> element deta hai, uska text nikalna
  const codeElement = Array.isArray(children) ? children[0] : children;
  const className = codeElement?.props?.className || "";
  const language = /language-([\w-]+)/.exec(className)?.[1] || "code";

  const rawChildren = codeElement?.props?.children;
  const code = (
    Array.isArray(rawChildren)
      ? rawChildren.join("")
      : String(rawChildren ?? "")
  ).replace(/\n$/, "");

  // Sirf is code block ko copy karna
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  }

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-gray-700 bg-gray-900 text-gray-100">
      <div className="flex items-center justify-between bg-gray-800 px-4 py-2 text-xs text-gray-300">
        <span>{language}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 hover:text-white"
        >
          {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
          {copied ? "Copied" : "Copy code"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-sm leading-relaxed">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}
