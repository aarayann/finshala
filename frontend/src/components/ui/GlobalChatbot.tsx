"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  X, MessageSquare, ArrowUp,
  User, Loader2, RotateCcw, Sparkles
} from "lucide-react";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { LogoMark } from "@/components/brand/Brand";

// =========================================
// 1. TYPES & CONFIG
// =========================================

interface Message {
  role: "bot" | "user";
  content: string;
  timestamp?: number;
  /** A failed request, shown as an error, never as an answer */
  error?: boolean;
}

const SUGGESTED_QUESTIONS = [
  "How can I save more tax this year?",
  "What is the FIRE method for retirement?",
  "Explain Old vs New tax regime",
  "How to start SIP investment?",
  "What is a good Money Health Score?",
  "How much term insurance do I need?",
  "Best tax-saving investments under 80C",
  "How to calculate my HRA exemption?",
];

import { apiJson } from "@/lib/api";

// =========================================
// 2. MARKDOWN-LIKE RENDERER
// =========================================

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Escape first so user input or model output can never inject markup,
// then apply the small markdown subset we support.
function renderContent(text: string) {
  let html = escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-foreground/95">$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-foreground/10 text-[13px] font-mono text-foreground/80">$1</code>')
    .replace(/^[-•]\s+(.+)$/gm, '<div class="flex gap-2 items-start ml-1"><span class="text-foreground/30 mt-0.5">•</span><span>$1</span></div>')
    .replace(/\n/g, "<br/>");
  return html;
}

// =========================================
// 3. MAIN COMPONENT
// =========================================

export const GlobalChatbot: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const handleSend = useCallback(async (text?: string) => {
    const query = (text || input).trim();
    if (!query || isLoading) return;

    const userMsg: Message = { role: "user", content: query, timestamp: Date.now() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }

    try {
      const data = await apiJson<{ reply: string }>("/api/chat", {
        message: query,
        history: newMessages.filter((m) => !m.error).slice(-10),
      });
      setMessages(prev => [...prev, { role: "bot", content: data.reply, timestamp: Date.now() }]);
    } catch (err) {
      // Show the real failure, clearly marked as an error rather than an answer
      setMessages(prev => [...prev, {
        role: "bot",
        error: true,
        content: err instanceof Error ? err.message : "The AI service didn't respond. Please try again.",
        timestamp: Date.now(),
      }]);
    } finally {
      setIsLoading(false);
    }
  }, [input, messages, isLoading]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setInput("");
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
  };

  const showWelcome = messages.length === 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[1000] flex items-center justify-center p-3 md:p-6"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-2xl"
          />

          {/* Main Window — Black Liquid Glass */}
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 30 }}
            transition={{ type: "spring", stiffness: 200, damping: 25 }}
            className="relative w-full max-w-[780px] h-[88vh] md:h-[700px] flex flex-col overflow-hidden border border-border bg-card"
          >

            {/* ─── Header ─── */}
            <div className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-foreground/[0.06]">
              <div className="flex items-center gap-3">
                <LogoMark className="h-8 w-8" />
                <h3 className="font-display text-xl font-extrabold uppercase tracking-tight">
                  Ask Finshala
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleNewChat}
                  className="p-2  text-foreground/30 hover:text-foreground/70 hover:bg-foreground/[0.06] transition-all duration-200"
                  title="New Chat"
                >
                  <RotateCcw size={16} />
                </button>
                <button
                  onClick={onClose}
                  className="p-2  text-foreground/30 hover:text-foreground/70 hover:bg-foreground/[0.06] transition-all duration-200"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* ─── Chat Area ─── */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto relative z-10" style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.1) transparent" }}>
              {showWelcome ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15, duration: 0.5 }}
                  className="flex flex-col items-center justify-center h-full px-6 py-10"
                >
                  {/* Heading */}
                  <h2
                    className="text-2xl md:text-3xl font-semibold text-foreground/90 mb-2 text-center"
                    
                  >
                    How can I help you today?
                  </h2>
                  <p className="text-sm text-foreground/35 mb-10 text-center max-w-md">
                    Your personal AI financial advisor — ask about taxes, investments, FIRE planning, insurance, and more.
                  </p>

                  {/* Suggestion Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 w-full max-w-lg">
                    {SUGGESTED_QUESTIONS.map((q, i) => (
                      <motion.button
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 + i * 0.05 }}
                        onClick={() => handleSend(q)}
                        className="group relative text-left px-4 py-3.5 text-[13px] text-muted-foreground border border-border bg-background hover:text-foreground hover:border-foreground transition-colors"
                      >
                        <span className="relative z-10 leading-snug">{q}</span>
                        <MessageSquare size={14} className="absolute top-3 right-3 text-foreground/15 group-hover:text-foreground/30 transition-all" />
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <div className="px-4 md:px-0 py-6 space-y-0">
                  {messages.map((m, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className={`py-5 px-4 md:px-16 ${m.role === "bot" ? "bg-foreground/[0.02]" : ""}`}
                    >
                      <div className="flex gap-4 max-w-[680px] mx-auto">
                        <div className="flex-shrink-0 mt-0.5">
                          {m.role === "bot" ? (
                            <LogoMark className="h-7 w-7" />
                          ) : (
                            <span className="flex h-7 w-7 items-center justify-center border border-border"><User size={14} aria-hidden="true" /></span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-semibold text-foreground/40 mb-1.5 uppercase tracking-wider">
                            {m.role === "bot" ? "Finshala AI" : "You"}
                          </p>
                          <div
                            className={`text-[14px] leading-[1.7] break-words ${m.error ? "text-destructive" : "text-foreground/75"}`}
                            
                            dangerouslySetInnerHTML={{ __html: renderContent(m.content) }}
                          />
                        </div>
                      </div>
                    </motion.div>
                  ))}

                  {isLoading && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="py-5 px-4 md:px-16 bg-foreground/[0.02]"
                    >
                      <div className="flex gap-4 max-w-[680px] mx-auto">
                        <div className="flex-shrink-0 mt-0.5">
                          <LogoMark className="h-7 w-7" />
                        </div>
                        <div className="flex-1">
                          <p className="text-[11px] font-semibold text-foreground/40 mb-1.5 uppercase tracking-wider">Finshala AI</p>
                          <div className="flex items-center gap-2 text-foreground/40 text-sm">
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            >
                              <Loader2 size={14} />
                            </motion.div>
                            <span className="text-[13px]">Thinking...</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
            </div>

            {/* ─── Input Area ─── */}
            <div className="relative z-10 px-4 md:px-6 pb-5 pt-3">
              <div className="relative max-w-[680px] mx-auto">
                <div
                  className="relative flex items-end overflow-hidden border border-border bg-background transition-colors focus-within:border-foreground"
                >
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={handleTextareaInput}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask anything about finance..."
                    rows={1}
                    className="w-full bg-transparent pl-5 pr-14 py-4 text-[14px] focus:outline-none placeholder:text-foreground/20 text-foreground/85 resize-none"
                    style={{
                      maxHeight: "120px",
                      scrollbarWidth: "none",
                    }}
                  />
                  <button
                    onClick={() => handleSend()}
                    disabled={!input.trim() || isLoading}
                    aria-label="Send message"
                    className="absolute right-2 bottom-2 p-2.5 bg-primary text-primary-foreground transition-colors disabled:opacity-30"
                  >
                    <ArrowUp size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <p className="text-center text-[10px] text-foreground/20 mt-3 tracking-wide">
                Finshala AI may make mistakes. Verify important financial decisions with a certified advisor.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
