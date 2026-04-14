import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Bot, Plus, Trash2, Edit2, Check, X, MessageSquare, Code2, ToggleLeft, ToggleRight, Eye, EyeOff, RefreshCw, ChevronDown, ChevronUp, Smartphone, Monitor, Tablet, Loader2 } from "lucide-react";
import { toast } from "sonner";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface ChatbotSettings {
  id: number;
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

interface QaPair {
  id: number;
  question: string;
  answer: string;
  category?: string;
  isActive: boolean;
}

interface ConversationMsg {
  id: number;
  role: string;
  content: string;
  createdAt: string;
}

interface Conversation {
  id: number;
  sessionId: string;
  guestCount?: number;
  budget?: number;
  visitorPhone?: string;
  createdAt: string;
  messages: ConversationMsg[];
}

interface EmbedToken {
  id: number;
  token: string;
  label: string;
  allowedDomain?: string;
  isActive: boolean;
  createdAt: string;
}

function adminFetch(url: string, token: string, opts: RequestInit = {}) {
  return fetch(url, {
    ...opts,
    headers: {
      "content-type": "application/json",
      "x-admin-token": token,
      ...(opts.headers || {}),
    },
  });
}

export function ChatbotAdminPanel() {
  const { token } = useAuth();
  const [tab, setTab] = useState<"settings" | "qa" | "conversations" | "embed">("settings");

  // ── Settings ────────────────────────────────────────────────────────────────
  const [settings, setSettings] = useState<ChatbotSettings | null>(null);
  const [settingsSaving, setSettingsSaving] = useState(false);

  const loadSettings = async () => {
    if (!token) return;
    const res = await adminFetch(`${API_BASE}/api/admin/chatbot/settings`, token);
    if (res.ok) setSettings(await res.json());
  };

  useEffect(() => { loadSettings(); }, [token]);

  const saveSettings = async () => {
    if (!settings || !token) return;
    setSettingsSaving(true);
    try {
      const res = await adminFetch(`${API_BASE}/api/admin/chatbot/settings`, token, {
        method: "PUT",
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSettings(await res.json());
        toast.success("Chatbot settings saved");
      }
    } finally {
      setSettingsSaving(false);
    }
  };

  // ── Q&A Pairs ───────────────────────────────────────────────────────────────
  const [qaPairs, setQaPairs] = useState<QaPair[]>([]);
  const [qaLoading, setQaLoading] = useState(false);
  const [newQa, setNewQa] = useState({ question: "", answer: "", category: "" });
  const [editingQa, setEditingQa] = useState<QaPair | null>(null);

  const loadQa = async () => {
    if (!token) return;
    setQaLoading(true);
    const res = await adminFetch(`${API_BASE}/api/admin/chatbot/qa`, token);
    if (res.ok) setQaPairs(await res.json());
    setQaLoading(false);
  };

  useEffect(() => { if (tab === "qa") loadQa(); }, [tab, token]);

  const addQa = async () => {
    if (!newQa.question.trim() || !newQa.answer.trim() || !token) return;
    const res = await adminFetch(`${API_BASE}/api/admin/chatbot/qa`, token, {
      method: "POST",
      body: JSON.stringify(newQa),
    });
    if (res.ok) {
      setNewQa({ question: "", answer: "", category: "" });
      loadQa();
      toast.success("Q&A pair added");
    }
  };

  const updateQa = async () => {
    if (!editingQa || !token) return;
    const res = await adminFetch(`${API_BASE}/api/admin/chatbot/qa/${editingQa.id}`, token, {
      method: "PUT",
      body: JSON.stringify(editingQa),
    });
    if (res.ok) { setEditingQa(null); loadQa(); toast.success("Q&A updated"); }
  };

  const toggleQa = async (pair: QaPair) => {
    if (!token) return;
    await adminFetch(`${API_BASE}/api/admin/chatbot/qa/${pair.id}`, token, {
      method: "PUT",
      body: JSON.stringify({ ...pair, isActive: !pair.isActive }),
    });
    loadQa();
  };

  const deleteQa = async (id: number) => {
    if (!token || !confirm("Delete this Q&A pair?")) return;
    await adminFetch(`${API_BASE}/api/admin/chatbot/qa/${id}`, token, { method: "DELETE" });
    loadQa();
    toast.success("Deleted");
  };

  // ── Conversations ────────────────────────────────────────────────────────────
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [convLoading, setConvLoading] = useState(false);
  const [expandedConv, setExpandedConv] = useState<number | null>(null);
  const [promoteModal, setPromoteModal] = useState<{ convId: number; question: string; answer: string } | null>(null);

  const deleteConversation = async (id: number) => {
    if (!token) return;
    if (!confirm("Delete this conversation and all its messages? This cannot be undone.")) return;
    const res = await adminFetch(`${API_BASE}/api/admin/chatbot/conversations/${id}`, token, { method: "DELETE" });
    if (res.ok) {
      setConversations(prev => prev.filter(c => c.id !== id));
      if (expandedConv === id) setExpandedConv(null);
      toast.success("Conversation deleted");
    } else {
      toast.error("Failed to delete conversation");
    }
  };

  const loadConversations = async () => {
    if (!token) return;
    setConvLoading(true);
    const res = await adminFetch(`${API_BASE}/api/admin/chatbot/conversations`, token);
    if (res.ok) setConversations(await res.json());
    setConvLoading(false);
  };

  useEffect(() => { if (tab === "conversations") loadConversations(); }, [tab, token]);

  const promoteToQa = async () => {
    if (!promoteModal || !token) return;
    const res = await adminFetch(`${API_BASE}/api/admin/chatbot/conversations/${promoteModal.convId}/promote`, token, {
      method: "POST",
      body: JSON.stringify({ question: promoteModal.question, answer: promoteModal.answer }),
    });
    if (res.ok) {
      setPromoteModal(null);
      toast.success("Added to training Q&A!");
    }
  };

  // ── Embed Tokens ─────────────────────────────────────────────────────────────
  const [embedTokens, setEmbedTokens] = useState<EmbedToken[]>([]);
  const [newTokenLabel, setNewTokenLabel] = useState("");
  const [newTokenDomain, setNewTokenDomain] = useState("");
  const [embedLoading, setEmbedLoading] = useState(false);

  const loadEmbedTokens = async () => {
    if (!token) return;
    setEmbedLoading(true);
    const res = await adminFetch(`${API_BASE}/api/admin/chatbot/embed-tokens`, token);
    if (res.ok) setEmbedTokens(await res.json());
    setEmbedLoading(false);
  };

  useEffect(() => { if (tab === "embed") loadEmbedTokens(); }, [tab, token]);

  const createToken = async () => {
    if (!newTokenLabel.trim() || !token) return;
    const res = await adminFetch(`${API_BASE}/api/admin/chatbot/embed-tokens`, token, {
      method: "POST",
      body: JSON.stringify({ label: newTokenLabel, allowedDomain: newTokenDomain || undefined }),
    });
    if (res.ok) {
      setNewTokenLabel("");
      setNewTokenDomain("");
      loadEmbedTokens();
      toast.success("Embed token created");
    } else {
      const err = await res.json();
      toast.error(err.error || "Failed to create token");
    }
  };

  const deleteToken = async (id: number) => {
    if (!token || !confirm("Delete this embed token?")) return;
    await adminFetch(`${API_BASE}/api/admin/chatbot/embed-tokens/${id}`, token, { method: "DELETE" });
    loadEmbedTokens();
    toast.success("Deleted");
  };

  const toggleToken = async (t: EmbedToken) => {
    if (!token) return;
    await adminFetch(`${API_BASE}/api/admin/chatbot/embed-tokens/${t.id}`, token, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !t.isActive }),
    });
    loadEmbedTokens();
  };

  const copyEmbed = (t: EmbedToken) => {
    const domain = window.location.origin;
    const script = `<!-- GYB Chatbot Widget -->
<script>
  (function() {
    var s = document.createElement('script');
    s.src = '${domain}/chatbot-embed.js?token=${t.token}';
    s.async = true;
    document.head.appendChild(s);
  })();
</script>`;
    navigator.clipboard.writeText(script);
    toast.success("Embed code copied!");
  };

  const copyIframe = (t: EmbedToken) => {
    const domain = window.location.origin;
    const url = `${domain}/chatbot-embed?token=${t.token}`;
    navigator.clipboard.writeText(url);
    toast.success("Embed URL copied!");
  };

  const POSITIONS = [
    { value: "bottom-right", label: "Bottom Right" },
    { value: "bottom-left", label: "Bottom Left" },
    { value: "top-right", label: "Top Right" },
    { value: "top-left", label: "Top Left" },
  ];

  if (!settings) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
          <Bot className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold">Chatbot</h2>
          <p className="text-muted-foreground text-sm">AI assistant powered by GPT</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => {
              const s = { ...settings, enabled: !settings.enabled };
              setSettings(s);
              adminFetch(`${API_BASE}/api/admin/chatbot/settings`, token!, {
                method: "PUT",
                body: JSON.stringify(s),
              }).then(r => r.ok && toast.success(s.enabled ? "Chatbot enabled" : "Chatbot disabled"));
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${settings.enabled ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}
          >
            {settings.enabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
            {settings.enabled ? "Enabled" : "Disabled"}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted p-1 rounded-xl">
        {(["settings", "qa", "conversations", "embed"] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors capitalize ${tab === t ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            {t === "qa" ? "Q&A Training" : t === "conversations" ? "Conversations" : t === "embed" ? "Embed" : "Settings"}
          </button>
        ))}
      </div>

      {/* ── SETTINGS TAB ─────────────────────────────────────────────────────── */}
      {tab === "settings" && (
        <div className="space-y-6">
          {/* Device visibility */}
          <div className="bg-card rounded-2xl border border-border p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Monitor className="w-4 h-4" />Device Visibility</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: "mobileEnabled" as const, icon: Smartphone, label: "Mobile" },
                { key: "tabletEnabled" as const, icon: Tablet, label: "Tablet" },
                { key: "desktopEnabled" as const, icon: Monitor, label: "Desktop" },
              ].map(({ key, icon: Icon, label }) => (
                <button
                  key={key}
                  onClick={() => setSettings(s => s ? { ...s, [key]: !s[key] } : s)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${settings[key] ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-xs font-medium">{label}</span>
                  {settings[key] ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </button>
              ))}
            </div>
          </div>

          {/* Position */}
          <div className="bg-card rounded-2xl border border-border p-5">
            <h3 className="font-semibold mb-4">Widget Position</h3>
            <div className="grid grid-cols-2 gap-3">
              {POSITIONS.map(p => (
                <button
                  key={p.value}
                  onClick={() => setSettings(s => s ? { ...s, position: p.value } : s)}
                  className={`py-2.5 px-4 rounded-xl border-2 text-sm font-medium transition-all ${settings.position === p.value ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bot identity */}
          <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
            <h3 className="font-semibold">Bot Identity & Contact</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">Bot Name</label>
                <input
                  value={settings.botName}
                  onChange={e => setSettings(s => s ? { ...s, botName: e.target.value } : s)}
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                  placeholder="Marina"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">Accent Color</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={settings.accentColor}
                    onChange={e => setSettings(s => s ? { ...s, accentColor: e.target.value } : s)}
                    className="w-10 h-10 rounded-lg border border-border cursor-pointer"
                  />
                  <input
                    value={settings.accentColor}
                    onChange={e => setSettings(s => s ? { ...s, accentColor: e.target.value } : s)}
                    className="flex-1 px-3 py-2.5 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm font-mono"
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">Welcome Message</label>
              <textarea
                value={settings.welcomeMessage}
                onChange={e => setSettings(s => s ? { ...s, welcomeMessage: e.target.value } : s)}
                rows={2}
                className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">Contact Phone</label>
                <input
                  value={settings.contactPhone || ""}
                  onChange={e => setSettings(s => s ? { ...s, contactPhone: e.target.value } : s)}
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                  placeholder="+91 98765 43210"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">Contact Name</label>
                <input
                  value={settings.contactName || ""}
                  onChange={e => setSettings(s => s ? { ...s, contactName: e.target.value } : s)}
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                  placeholder="Expert Team"
                />
              </div>
            </div>
          </div>

          <button
            onClick={saveSettings}
            disabled={settingsSaving}
            className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {settingsSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Settings
          </button>
        </div>
      )}

      {/* ── Q&A TRAINING TAB ─────────────────────────────────────────────────── */}
      {tab === "qa" && (
        <div className="space-y-4">
          {/* Add new */}
          <div className="bg-card rounded-2xl border border-border p-5 space-y-3">
            <h3 className="font-semibold text-sm flex items-center gap-2"><Plus className="w-4 h-4" />Add Q&A Pair</h3>
            <input
              value={newQa.question}
              onChange={e => setNewQa(p => ({ ...p, question: e.target.value }))}
              placeholder="Question the bot should know…"
              className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
            />
            <textarea
              value={newQa.answer}
              onChange={e => setNewQa(p => ({ ...p, answer: e.target.value }))}
              placeholder="Answer to give…"
              rows={3}
              className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm resize-none"
            />
            <div className="flex gap-3">
              <input
                value={newQa.category}
                onChange={e => setNewQa(p => ({ ...p, category: e.target.value }))}
                placeholder="Category (optional)"
                className="flex-1 px-3 py-2.5 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
              />
              <button
                onClick={addQa}
                disabled={!newQa.question.trim() || !newQa.answer.trim()}
                className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 hover:bg-primary/90 transition-colors"
              >
                Add
              </button>
            </div>
          </div>

          {/* List */}
          {qaLoading ? (
            <div className="flex items-center justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
          ) : qaPairs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Bot className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No Q&A pairs yet. Add your first one above.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {qaPairs.map(pair => (
                <div key={pair.id} className={`bg-card rounded-2xl border p-4 transition-opacity ${pair.isActive ? "border-border" : "border-border opacity-50"}`}>
                  {editingQa?.id === pair.id ? (
                    <div className="space-y-2">
                      <input
                        value={editingQa.question}
                        onChange={e => setEditingQa(p => p ? { ...p, question: e.target.value } : p)}
                        className="w-full px-3 py-2 rounded-lg bg-background border border-border outline-none text-sm"
                      />
                      <textarea
                        value={editingQa.answer}
                        onChange={e => setEditingQa(p => p ? { ...p, answer: e.target.value } : p)}
                        rows={3}
                        className="w-full px-3 py-2 rounded-lg bg-background border border-border outline-none text-sm resize-none"
                      />
                      <div className="flex gap-2">
                        <button onClick={updateQa} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium"><Check className="w-3 h-3" />Save</button>
                        <button onClick={() => setEditingQa(null)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs"><X className="w-3 h-3" />Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          {pair.category && <span className="text-[10px] font-semibold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full mb-1.5 inline-block">{pair.category}</span>}
                          <p className="font-medium text-sm">Q: {pair.question}</p>
                          <p className="text-muted-foreground text-sm mt-1 line-clamp-2">A: {pair.answer}</p>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button onClick={() => toggleQa(pair)} className="p-1.5 rounded-lg hover:bg-muted transition-colors" title={pair.isActive ? "Disable" : "Enable"}>
                            {pair.isActive ? <Eye className="w-4 h-4 text-green-500" /> : <EyeOff className="w-4 h-4 text-muted-foreground" />}
                          </button>
                          <button onClick={() => setEditingQa(pair)} className="p-1.5 rounded-lg hover:bg-muted transition-colors"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => deleteQa(pair.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── CONVERSATIONS TAB ────────────────────────────────────────────────── */}
      {tab === "conversations" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">{conversations.length} conversation{conversations.length !== 1 ? "s" : ""} recorded</p>
            <button onClick={loadConversations} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <RefreshCw className="w-4 h-4" />Refresh
            </button>
          </div>

          {convLoading ? (
            <div className="flex items-center justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No conversations yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {conversations.map(conv => (
                <div key={conv.id} className="bg-card rounded-2xl border border-border overflow-hidden">
                  <div className="flex items-center">
                    <button
                      onClick={() => setExpandedConv(expandedConv === conv.id ? null : conv.id)}
                      className="flex-1 flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors text-left"
                    >
                      <div className="text-left">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium">Session #{conv.id}</span>
                          {conv.visitorPhone && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">{conv.visitorPhone}</span>}
                          {conv.guestCount && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{conv.guestCount} guests</span>}
                          {conv.budget && <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">₹{conv.budget.toLocaleString()}</span>}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{conv.messages.length} messages · {new Date(conv.createdAt).toLocaleDateString()}</p>
                      </div>
                      {expandedConv === conv.id ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); deleteConversation(conv.id); }}
                      className="p-3 text-muted-foreground hover:text-destructive transition-colors flex-shrink-0"
                      title="Delete conversation"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {expandedConv === conv.id && (
                    <div className="border-t border-border">
                      <div className="p-4 space-y-2 max-h-72 overflow-y-auto bg-muted/30">
                        {conv.messages.map(msg => (
                          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                            <div className={`max-w-[80%] px-3 py-2 rounded-xl text-xs ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-background border border-border"}`}>
                              <p className="font-medium opacity-60 mb-0.5">{msg.role}</p>
                              {msg.content}
                            </div>
                          </div>
                        ))}
                      </div>
                      {conv.messages.length >= 2 && (
                        <div className="p-3 border-t border-border">
                          <button
                            onClick={() => {
                              const userMsgs = conv.messages.filter(m => m.role === "user");
                              const botMsgs = conv.messages.filter(m => m.role === "assistant");
                              setPromoteModal({
                                convId: conv.id,
                                question: userMsgs[0]?.content || "",
                                answer: botMsgs[0]?.content || "",
                              });
                            }}
                            className="flex items-center gap-1.5 text-xs text-primary font-medium hover:underline"
                          >
                            <Plus className="w-3 h-3" />Promote exchange to Q&A training
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Promote modal */}
          {promoteModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
              <div className="bg-card rounded-2xl border border-border p-6 w-full max-w-lg space-y-4">
                <h3 className="font-bold text-lg">Promote to Q&A Training</h3>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">Question</label>
                  <input
                    value={promoteModal.question}
                    onChange={e => setPromoteModal(p => p ? { ...p, question: e.target.value } : p)}
                    className="w-full px-3 py-2.5 rounded-xl bg-background border border-border outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">Answer</label>
                  <textarea
                    value={promoteModal.answer}
                    onChange={e => setPromoteModal(p => p ? { ...p, answer: e.target.value } : p)}
                    rows={4}
                    className="w-full px-3 py-2.5 rounded-xl bg-background border border-border outline-none text-sm resize-none"
                  />
                </div>
                <div className="flex gap-3 justify-end">
                  <button onClick={() => setPromoteModal(null)} className="px-4 py-2 rounded-xl border border-border text-sm">Cancel</button>
                  <button onClick={promoteToQa} className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium">Add to Training</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── EMBED TAB ─────────────────────────────────────────────────────────── */}
      {tab === "embed" && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-700">
            <p className="font-semibold mb-1">Embed on any website</p>
            <p className="text-xs opacity-80">Generate up to 5 tokens. Each token lets you embed the chatbot on an external site via script or iframe URL.</p>
          </div>

          {/* Create token */}
          {embedTokens.length < 5 && (
            <div className="bg-card rounded-2xl border border-border p-5 space-y-3">
              <h3 className="font-semibold text-sm">Create New Embed Token</h3>
              <input
                value={newTokenLabel}
                onChange={e => setNewTokenLabel(e.target.value)}
                placeholder="Label (e.g. Main Website, Partner Site)"
                className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
              />
              <input
                value={newTokenDomain}
                onChange={e => setNewTokenDomain(e.target.value)}
                placeholder="Allowed domain (optional, e.g. example.com)"
                className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
              />
              <button
                onClick={createToken}
                disabled={!newTokenLabel.trim()}
                className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />Create Token ({embedTokens.length}/5 used)
              </button>
            </div>
          )}

          {/* Token list */}
          {embedLoading ? (
            <div className="flex items-center justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
          ) : embedTokens.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Code2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No embed tokens yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {embedTokens.map(t => (
                <div key={t.id} className={`bg-card rounded-2xl border p-4 ${t.isActive ? "border-border" : "border-border opacity-50"}`}>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <p className="font-semibold text-sm">{t.label}</p>
                      {t.allowedDomain && <p className="text-xs text-muted-foreground mt-0.5">Domain: {t.allowedDomain}</p>}
                      <p className="text-xs text-muted-foreground mt-0.5">Created {new Date(t.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => toggleToken(t)} className="p-1.5 rounded-lg hover:bg-muted transition-colors" title={t.isActive ? "Disable" : "Enable"}>
                        {t.isActive ? <ToggleRight className="w-4 h-4 text-green-500" /> : <ToggleLeft className="w-4 h-4 text-muted-foreground" />}
                      </button>
                      <button onClick={() => deleteToken(t.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                  <div className="bg-muted rounded-xl p-3 font-mono text-xs text-muted-foreground break-all mb-3">
                    {t.token}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => copyEmbed(t)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-border text-xs font-medium hover:bg-muted transition-colors"
                    >
                      <Code2 className="w-3.5 h-3.5" />Copy Script Tag
                    </button>
                    <button
                      onClick={() => copyIframe(t)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-border text-xs font-medium hover:bg-muted transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />Copy Embed URL
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
