"use client";

import { useState, useEffect, useRef } from "react";
import { Send, Add } from "@carbon/icons-react";

type Message = {
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: string;
};
type Conversation = { id: string; title: string; createdAt: string };

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

export default function CareerAssistantPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/recruit/jobseeker/career/conversations")
      .then((r) => r.json())
      .then((d) => {
        setConversations(d.data?.items ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeId) return;
    fetch(`/api/recruit/jobseeker/career/conversations/${activeId}`)
      .then((r) => r.json())
      .then((d) => setMessages(d.data?.messages ?? []));
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const newConversation = async () => {
    const title = `Career Chat ${new Date().toLocaleDateString()}`;
    const res = await fetch("/api/recruit/jobseeker/career/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    if (res.ok) {
      const data = await res.json();
      const conv = data.data;
      setConversations((prev) => [conv, ...prev]);
      setActiveId(conv.id);
      setMessages([]);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeId) return;
    const text = input.trim();
    setInput("");
    setSending(true);
    setMessages((m) => [
      ...m,
      { role: "USER", content: text, createdAt: new Date().toISOString() },
    ]);
    const res = await fetch(
      `/api/recruit/jobseeker/career/conversations/${activeId}/messages`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text, role: "USER" }),
      },
    );
    if (res.ok) {
      const data = await res.json();
      if (data.data?.assistantMessage) {
        setMessages((m) => [...m, data.data.assistantMessage]);
      }
    }
    setSending(false);
  };

  return (
    <div className="flex h-[calc(100vh-12rem)] gap-4 overflow-hidden">
      <aside className="flex w-56 shrink-0 flex-col gap-2 overflow-y-auto rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-xs">
        <button
          type="button"
          onClick={newConversation}
          className="flex items-center gap-2 rounded-lg bg-(--frappe-primary-soft) px-3 py-2 text-sm font-bold text-(--frappe-primary-strong) transition hover:bg-(--frappe-primary-soft-border)"
        >
          <Add size={16} />
          New Chat
        </button>
        <p className="mt-2 px-1 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          Previous
        </p>
        {loading && <p className="px-1 text-xs text-slate-500 dark:text-slate-400">Loading...</p>}
        {conversations.map((c) => (
          <button
            type="button"
            key={c.id}
            onClick={() => setActiveId(c.id)}
            className={`rounded-lg px-3 py-2 text-left text-sm transition ${
              activeId === c.id
                ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            }`}
          >
            <span className="line-clamp-2">{c.title}</span>
          </button>
        ))}
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        {!activeId ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 dark:bg-sky-950/30">
              <Send size={24} className="text-sky-600 dark:text-sky-400" />
            </div>
            <p className="font-bold text-slate-800 dark:text-slate-100">Career Assistant</p>
            <p className="max-w-xs text-sm text-slate-500 dark:text-slate-400">
              AI-powered career advice — completely private. Start a new chat or
              select a previous conversation.
            </p>
            <button
              type="button"
              onClick={newConversation}
              className="py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99]"
            >
              Start Chat
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 && (
                <p className="pt-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Ask anything about your career, interview prep, or job search
                  strategy.
                </p>
              )}
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === "USER" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      msg.role === "USER"
                        ? "bg-(--frappe-primary) text-white"
                        : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 px-4 py-2.5 text-sm text-slate-500 dark:text-slate-400">
                    Thinking…
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
            <form
              onSubmit={sendMessage}
              className="flex gap-2 border-t border-slate-200 dark:border-slate-800 p-3"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask your career assistant..."
                className={`flex-1 ${inputClass}`}
                disabled={sending}
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                className="flex items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 px-4 text-white shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
              >
                <Send size={16} />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
