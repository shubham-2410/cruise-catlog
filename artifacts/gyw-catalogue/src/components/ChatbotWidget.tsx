import { useState, useEffect, useRef, useCallback } from "react";
import { MessageCircle, X, Send, Loader2, Phone, ChevronDown } from "lucide-react";
import { Link } from "wouter";
import { FaWhatsapp } from "react-icons/fa";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatConfig {
  enabled: boolean;
  mobileEnabled: boolean;
  tabletEnabled: boolean;
  desktopEnabled: boolean;
  position: string;
  welcomeMessage: string;
  botName: string;
  contactPhone?: string;
  contactName?: string;
  accentColor: string;
}

function useDeviceType() {
  const [device, setDevice] = useState<"mobile" | "tablet" | "desktop">("desktop");
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      setDevice(w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop");
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return device;
}

// Render markdown-style links [text](url) as clickable elements
function renderMessageContent(content: string, accent: string) {
  // Split on markdown links: [text](url)
  const parts = content.split(/(\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    const match = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (match) {
      const [, text, url] = match;
      const isInternal = url.startsWith("/");
      if (isInternal) {
        return (
          <Link key={i} href={url}
            className="underline font-semibold inline-block"
            style={{ color: accent }}
          >
            {text}
          </Link>
        );
      }
      return (
        <a key={i} href={url} target="_blank" rel="noreferrer"
          className="underline font-semibold inline-block"
          style={{ color: accent }}
        >
          {text}
        </a>
      );
    }
    // Plain text — preserve newlines
    return <span key={i} style={{ whiteSpace: "pre-wrap" }}>{part}</span>;
  });
}

function parsePosition(position: string) {
  const map: Record<string, string> = {
    "bottom-right": "bottom-20 right-4 md:bottom-4",
    "bottom-left": "bottom-20 left-4 md:bottom-4",
    "top-right": "top-20 right-4",
    "top-left": "top-20 left-4",
  };
  return map[position] || "bottom-20 right-4 md:bottom-4";
}

export function ChatbotWidget({ embedToken }: { embedToken?: string } = {}) {
  const [config, setConfig] = useState<ChatConfig | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [showContactPrompt, setShowContactPrompt] = useState(false);
  const [contactNumbers, setContactNumbers] = useState<{ phone1?: string; phone2?: string; whatsapp?: string }>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const device = useDeviceType();

  // Load config + payment settings contact numbers
  useEffect(() => {
    fetch(`${API_BASE}/api/chatbot/config`)
      .then(r => r.json())
      .then(setConfig)
      .catch(console.error);
    fetch(`${API_BASE}/api/payment-settings`)
      .then(r => r.json())
      .then(d => setContactNumbers({ phone1: d.bookingPhone1 || "", phone2: d.bookingPhone2 || "", whatsapp: d.inquiryWhatsapp || "" }))
      .catch(console.error);
  }, []);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 100);
  }, [isOpen]);

  const isEnabled = config && config.enabled && (
    (device === "mobile" && config.mobileEnabled) ||
    (device === "tablet" && config.tabletEnabled) ||
    (device === "desktop" && config.desktopEnabled)
  );

  const startConversation = useCallback(async () => {
    if (conversationId || isStarting) return;
    setIsStarting(true);
    try {
      const res = await fetch(`${API_BASE}/api/chatbot/conversations`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ embedToken }),
      });
      const data = await res.json();
      setConversationId(data.conversationId);
      setMessages([{
        id: "welcome",
        role: "assistant",
        content: config?.welcomeMessage || "Hi! How can I help you today? 🛥️",
      }]);
    } catch {
      console.error("Failed to start conversation");
    } finally {
      setIsStarting(false);
    }
  }, [conversationId, isStarting, config, embedToken]);

  const handleOpen = () => {
    setIsOpen(true);
    if (!conversationId) startConversation();
  };

  const sendMessage = async () => {
    if (!input.trim() || !conversationId || isStreaming) return;

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: input.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsStreaming(true);

    const assistantMsgId = (Date.now() + 1).toString();
    setMessages(prev => [...prev, { id: assistantMsgId, role: "assistant", content: "" }]);

    try {
      const res = await fetch(`${API_BASE}/api/chatbot/conversations/${conversationId}/message`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: userMsg.content }),
      });

      if (!res.body) throw new Error("No stream");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const parsed = JSON.parse(line.slice(6));
            if (parsed.content) {
              setMessages(prev =>
                prev.map(m => m.id === assistantMsgId
                  ? { ...m, content: m.content + parsed.content }
                  : m
                )
              );
            }
            if (parsed.done) break;
          } catch {}
        }
      }
    } catch {
      setMessages(prev =>
        prev.map(m => m.id === assistantMsgId
          ? { ...m, content: "Sorry, I had trouble responding. Please try again or contact us directly." }
          : m
        )
      );
    } finally {
      setIsStreaming(false);
    }
  };

  if (!config || !isEnabled) return null;

  const positionClass = parsePosition(config.position);
  const accent = config.accentColor || "#2563eb";

  return (
    <div className={`fixed ${positionClass} z-50 flex flex-col items-end gap-3`}>
      {/* Chat window */}
      {isOpen && (
        <div
          className="w-[340px] sm:w-[380px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden"
          style={{ maxHeight: "520px" }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 text-white" style={{ background: accent }}>
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-lg">
              🛥️
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm leading-none">{config.botName}</p>
              <p className="text-xs opacity-75 mt-0.5">Goayachtworld · Online</p>
            </div>
            {config.contactPhone && (
              <a
                href={`tel:${config.contactPhone}`}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                title={`Call ${config.contactName}`}
              >
                <Phone className="w-4 h-4" />
              </a>
            )}
            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50" style={{ minHeight: "280px", maxHeight: "360px" }}>
            {isStarting && (
              <div className="flex items-center gap-2 text-gray-400 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                Starting chat…
              </div>
            )}
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-sm mr-2 flex-shrink-0 mt-0.5" style={{ background: accent + "20" }}>
                    🛥️
                  </div>
                )}
                <div
                  className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "text-white rounded-br-sm"
                      : "bg-white text-gray-800 shadow-sm rounded-bl-sm"
                  }`}
                  style={msg.role === "user" ? { background: accent } : {}}
                >
                  {msg.content ? (
                    msg.role === "user"
                      ? <span style={{ whiteSpace: "pre-wrap" }}>{msg.content}</span>
                      : <span>{renderMessageContent(msg.content, accent)}</span>
                  ) : (
                    <span className="text-xs text-gray-400 italic">{config?.botName || "Assistant"} is typing…</span>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 bg-white border-t border-gray-100 space-y-2.5">
            <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2 border border-gray-200 focus-within:border-blue-300 transition-colors">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
                placeholder="Type a message…"
                disabled={isStreaming || !conversationId}
                className="flex-1 bg-transparent text-sm outline-none text-gray-800 placeholder-gray-400 disabled:opacity-50"
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || isStreaming || !conversationId}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white transition-opacity disabled:opacity-40"
                style={{ background: accent }}
              >
                {isStreaming ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Contact pill buttons */}
            {(contactNumbers.phone1 || contactNumbers.phone2 || contactNumbers.whatsapp) && (
              <div className="flex gap-2">
                {contactNumbers.phone1 && (
                  <a
                    href={`tel:${contactNumbers.phone1}`}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-gray-100 text-gray-700 text-[11px] font-semibold hover:bg-gray-200 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{contactNumbers.phone1}</span>
                  </a>
                )}
                {(contactNumbers.whatsapp || contactNumbers.phone2) && (
                  <a
                    href={`https://wa.me/${(contactNumbers.whatsapp || contactNumbers.phone2)!.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-[#25D366] text-white text-[11px] font-semibold hover:bg-[#1ebe5d] transition-colors"
                  >
                    <FaWhatsapp className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{contactNumbers.whatsapp || contactNumbers.phone2}</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Toggle button */}
      <button
        onClick={isOpen ? () => setIsOpen(false) : handleOpen}
        className="w-14 h-14 rounded-full shadow-xl flex items-center justify-center text-white transition-all hover:scale-105 active:scale-95"
        style={{ background: accent }}
        aria-label="Chat with us"
      >
        {isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <MessageCircle className="w-6 h-6" />
        )}
      </button>
    </div>
  );
}
