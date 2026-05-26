'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Send, Sparkles, MessageSquare, User, Loader2 } from 'lucide-react';
import { mentorApi, roadmapApi } from '@/lib/api';
import { MentorMessage, RoadmapListItem } from '@/types';
import { cn } from '@/lib/utils';

const STARTER_PROMPTS = [
  "What should I focus on today?",
  "Explain the current topic I'm studying",
  "I'm feeling stuck, help me get motivated",
  "How do I stay consistent with my learning?",
  "Create a quick revision plan for this week",
];

export default function MentorPage() {
  const [messages, setMessages] = useState<MentorMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatId, setChatId] = useState<number | null>(null);
  const [selectedRoadmap, setSelectedRoadmap] = useState<number | null>(null);
  const [roadmaps, setRoadmaps] = useState<RoadmapListItem[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    roadmapApi.list().then(r => setRoadmaps(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text: string) => {
    const msg = text.trim();
    if (!msg || loading) return;

    setInput('');
    const userMsg: MentorMessage = { role: 'user', content: msg, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await mentorApi.chat({
        message: msg,
        roadmap_id: selectedRoadmap || undefined,
        chat_id: chatId || undefined,
      });
      setChatId(res.data.chat_id);
      const aiMsg: MentorMessage = {
        role: 'assistant',
        content: res.data.response,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ Could not reach the AI mentor. Please ensure Ollama is running: `ollama serve`',
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-56px)]">
      {/* Header */}
      <div className="border-b border-pm-border px-6 py-4 flex items-center justify-between bg-pm-surface/40">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-pm-violet/20 border border-pm-violet/30 flex items-center justify-center">
            <Brain className="w-5 h-5 text-pm-violet" />
          </div>
          <div>
            <h1 className="font-bold text-white">AI Mentor</h1>
            <p className="text-xs text-gray-400">Your personal learning coach</p>
          </div>
        </div>

        {/* Roadmap context selector */}
        {roadmaps.length > 0 && (
          <select
            value={selectedRoadmap || ''}
            onChange={e => setSelectedRoadmap(e.target.value ? Number(e.target.value) : null)}
            className="bg-pm-surface border border-pm-border rounded-lg px-3 py-1.5 text-sm text-gray-300 focus:outline-none focus:border-pm-cyan/40 cursor-pointer"
          >
            <option value="">No roadmap context</option>
            {roadmaps.map(r => (
              <option key={r.id} value={r.id}>{r.title}</option>
            ))}
          </select>
        )}
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {/* Welcome state */}
        {messages.length === 0 && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-pm-violet/20 border border-pm-violet/30 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-pm-violet" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">How can I help you today?</h2>
              <p className="text-gray-400 text-sm">
                Ask me anything about your learning journey — concepts, planning, motivation, or strategy.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  className="glass-card p-3.5 text-left text-sm text-gray-300 hover:text-white hover:border-pm-violet/30 transition-all flex items-center gap-3 group"
                >
                  <MessageSquare className="w-4 h-4 text-pm-violet flex-shrink-0 group-hover:text-pm-cyan transition-colors" />
                  {prompt}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Messages */}
        <div className="max-w-2xl mx-auto space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={cn('flex gap-3', msg.role === 'user' ? 'flex-row-reverse' : '')}
              >
                {/* Avatar */}
                <div className={cn(
                  'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-1',
                  msg.role === 'user'
                    ? 'bg-pm-cyan/20 border border-pm-cyan/30'
                    : 'bg-pm-violet/20 border border-pm-violet/30'
                )}>
                  {msg.role === 'user'
                    ? <User className="w-3.5 h-3.5 text-pm-cyan" />
                    : <Brain className="w-3.5 h-3.5 text-pm-violet" />}
                </div>

                {/* Bubble */}
                <div className={cn(
                  'max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed',
                  msg.role === 'user'
                    ? 'bg-pm-cyan/10 border border-pm-cyan/20 text-white'
                    : 'bg-pm-card border border-pm-border text-gray-200'
                )}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  <p className="text-xs text-gray-600 mt-1.5">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing indicator */}
          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="w-7 h-7 rounded-lg bg-pm-violet/20 border border-pm-violet/30 flex items-center justify-center flex-shrink-0 mt-1">
                <Brain className="w-3.5 h-3.5 text-pm-violet" />
              </div>
              <div className="bg-pm-card border border-pm-border rounded-xl px-4 py-3 flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 text-pm-violet animate-spin" />
                <span className="text-sm text-gray-400">Thinking...</span>
              </div>
            </motion.div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input area */}
      <div className="border-t border-pm-border p-4 bg-pm-surface/40">
        <div className="max-w-2xl mx-auto">
          <div className="flex gap-3 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask your mentor anything... (Enter to send, Shift+Enter for newline)"
                rows={1}
                className="pm-input resize-none pr-12 min-h-[44px] max-h-32 overflow-y-auto"
                style={{ height: 'auto' }}
                onInput={e => {
                  const el = e.currentTarget;
                  el.style.height = 'auto';
                  el.style.height = Math.min(el.scrollHeight, 128) + 'px';
                }}
                disabled={loading}
              />
            </div>
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || loading}
              className="w-11 h-11 bg-pm-cyan disabled:bg-pm-muted rounded-xl flex items-center justify-center text-pm-bg disabled:text-gray-600 transition-all hover:bg-pm-cyan/90 active:scale-95 flex-shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-gray-600 mt-2 text-center">
            Powered by Ollama + Qwen2.5 · Running locally on your machine
          </p>
        </div>
      </div>
    </div>
  );
}
