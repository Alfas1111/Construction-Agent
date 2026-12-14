'use client';

import React, { useEffect, useState } from 'react';
import {
  Bot,
  Copy,
  Download,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useBuildWise } from '@/components/providers/BuildWiseProvider';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface Conversation {
  id: string;
  projectId: string | null;
  title: string;
  messages: Message[];
  updatedAt: string;
}

const SUGGESTED_PROMPTS = [
  'Calculate concrete requirements for my project (M25, 14 m3).',
  'Estimate cement and steel requirements for 2400 sqft.',
  'Compare current material prices in Kochi vs Kozhikode.',
  'Analyze my construction budget and waste risks.',
  'Explain M25 concrete vs M20 nominal mix per IS 456.',
];

export default function AssistantPage() {
  const { authenticated, aiStatus, addToast } = useBuildWise();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [attachmentNote, setAttachmentNote] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [projects, setProjects] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  async function loadConversations() {
    if (!authenticated) return;
    const [convRes, projRes] = await Promise.all([fetch('/api/ai/chat'), fetch('/api/projects')]);
    if (convRes.ok) {
      const d = await convRes.json();
      setConversations(d.conversations || []);
    }
    if (projRes.ok) {
      const p = await projRes.json();
      setProjects(p.projects || []);
    }
  }

  useEffect(() => {
    loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated]);

  function selectConversation(c: Conversation) {
    setActiveId(c.id);
    setMessages(c.messages);
    setSelectedProjectId(c.projectId || '');
  }

  function startNewChat() {
    setActiveId(null);
    setMessages([]);
    setAttachmentNote('');
  }

  async function sendMessage(textOverride?: string) {
    const prompt = (textOverride ?? input).trim();
    if (!prompt) return;

    if (!authenticated) {
      addToast({
        title: 'Sign in required',
        message: 'Sign in or click One-Click Demo Login above to converse with BUILDWISE AI.',
        variant: 'error',
      });
      return;
    }

    const optimisticUser: Message = { role: 'user', content: prompt };
    setMessages((prev) => [...prev, optimisticUser]);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeId || undefined,
          projectId: selectedProjectId || null,
          message: prompt,
          attachmentNote: attachmentNote || undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        addToast({ title: 'Assistant Error', message: d.error, variant: 'error' });
        return;
      }
      setActiveId(d.conversationId);
      setMessages(d.messages);
      setAttachmentNote('');
      loadConversations();
    } finally {
      setSending(false);
    }
  }

  async function deleteConversation(id: string) {
    await fetch(`/api/ai/chat?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (activeId === id) startNewChat();
    loadConversations();
  }

  function handleVoiceInput() {
    const SpeechRec =
      (window as unknown as { webkitSpeechRecognition?: new () => unknown; SpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      addToast({
        title: 'Voice Input Unavailable',
        message: 'Web Speech recognition is not supported in this browser; please type your query.',
        variant: 'info',
      });
      return;
    }

    const recognition = new (SpeechRec as new () => {
      lang: string;
      interimResults: boolean;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    })();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript;
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  }

  async function handleFileAttach(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachmentNote(`${file.name} (${Math.round(file.size / 1024)} KB, ${file.type || 'document'})`);
    addToast({ title: 'Attachment Linked', message: file.name, variant: 'info' });
  }

  function exportMarkdown() {
    const md = messages.map((m) => `### ${m.role.toUpperCase()}\n\n${m.content}`).join('\n\n---\n\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'buildwise-assistant-transcript.md';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell
      title="BUILDWISE AI Assistant"
      subtitle="Configurable server-side LLM + deterministic IS-code engineering tools"
    >
      <div className="grid lg:grid-cols-12 gap-5 min-h-[72vh]">
        {/* History Sidebar */}
        <div className="lg:col-span-3 bw-card p-4 flex flex-col gap-3">
          <button onClick={startNewChat} className="bw-btn-primary w-full py-2 text-xs flex items-center justify-center gap-1.5">
            <Plus className="w-3.5 h-3.5" /> New Engineering Chat
          </button>

          <div className="p-2.5 rounded bg-[#101114] border border-[#303238] text-[11px] space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[#A5A5A5]">LLM Provider</span>
              <span className={aiStatus.llmConfigured ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                {aiStatus.llmConfigured ? `${aiStatus.provider} Live` : 'Unconfigured'}
              </span>
            </div>
            <p className="text-[#A5A5A5]">
              {aiStatus.llmConfigured
                ? `Model: ${aiStatus.model}`
                : 'Runs deterministic engineering calculations until LLM_API_KEY is set on server.'}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#A5A5A5] px-1">
              Conversations
            </p>
            {conversations.length === 0 ? (
              <p className="text-xs text-[#A5A5A5] px-1">No saved chats yet.</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-1 px-2.5 py-2 rounded text-xs cursor-pointer ${
                    activeId === c.id ? 'bg-[#E32636]/20 text-white border border-[#E32636]/40' : 'text-[#D4D4D8] hover:bg-white/5'
                  }`}
                >
                  <span onClick={() => selectConversation(c)} className="truncate flex-1">
                    {c.title}
                  </span>
                  <button
                    onClick={() => deleteConversation(c.id)}
                    className="text-[#A5A5A5] hover:text-[#E32636]"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Workspace */}
        <div className="lg:col-span-9 bw-card flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-[#303238] flex flex-wrap items-center justify-between gap-2 bg-[#101114]/70">
            <div className="flex items-center gap-2 text-xs">
              <Bot className="w-4 h-4 text-[#E32636]" />
              <span className="font-semibold text-white">Engineering Context:</span>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="bg-[#191A1E] border border-[#303238] rounded px-2 py-1 text-xs text-white"
              >
                <option value="">General Construction Knowledge</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            {messages.length > 0 && (
              <button onClick={exportMarkdown} className="bw-btn-secondary px-2.5 py-1 text-xs flex items-center gap-1">
                <Download className="w-3.5 h-3.5 text-[#E32636]" /> Export MD
              </button>
            )}
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="max-w-2xl mx-auto py-8 space-y-5 text-center">
                <div className="w-12 h-12 rounded-xl bg-[#E32636]/15 border border-[#E32636]/30 flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6 text-[#E32636]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Ask BUILDWISE AI about your build</h2>
                  <p className="text-xs text-[#A5A5A5] mt-1">
                    Supports concrete mix proportioning, BOQ cost estimation, IS 456 terminology, and project diagnostics.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {SUGGESTED_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => sendMessage(p)}
                      className="px-3 py-2 text-xs text-left rounded-lg bg-[#101114] border border-[#303238] hover:border-[#E32636] text-[#D4D4D8] transition-colors"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-3xl rounded-xl p-4 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#E32636] text-white'
                        : 'bg-[#101114] border border-[#303238] text-[#E5E7EB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 mb-1.5 opacity-75 text-[10px] font-bold uppercase tracking-wider">
                      <span>{m.role === 'user' ? 'Engineer' : 'BUILDWISE AI'}</span>
                      {m.role === 'assistant' && (
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(m.content);
                            addToast({ title: 'Copied response', variant: 'success' });
                          }}
                          className="hover:text-white inline-flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                      )}
                    </div>
                    {m.content}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="text-xs text-[#A5A5A5] animate-pulse">Running engineering evaluation...</div>
            )}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 sm:p-4 border-t border-[#303238] bg-[#101114]/90 space-y-2"
          >
            {attachmentNote && (
              <div className="text-[11px] text-emerald-300 flex items-center justify-between bg-emerald-500/10 px-3 py-1 rounded">
                <span>Attached: {attachmentNote}</span>
                <button type="button" onClick={() => setAttachmentNote('')} className="text-white">
                  ✕
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <label className="p-2.5 rounded-md border border-[#303238] text-[#A5A5A5] hover:text-white cursor-pointer" title="Attach file or drawing">
                <Paperclip className="w-4 h-4" />
                <input type="file" className="hidden" onChange={handleFileAttach} />
              </label>
              <button
                type="button"
                onClick={handleVoiceInput}
                className={`p-2.5 rounded-md border border-[#303238] ${listening ? 'bg-[#E32636] text-white' : 'text-[#A5A5A5] hover:text-white'}`}
                title="Voice input"
                aria-label="Voice input"
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about M25 concrete, 2400 sqft cost, rebar spacing, or site defects..."
                className="bw-input flex-1"
              />
              <button type="submit" disabled={sending} className="bw-btn-primary px-4 py-2.5 text-xs flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </div>
            <p className="text-[10px] text-[#A5A5A5] flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-[#E32636]" />
              Structural specifications always require sign-off by a licensed Civil/Structural Engineer.
            </p>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
