import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, MessageCircle, Send, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface ChatMsg {
  id: number;
  from: 'bot' | 'user';
  text: string;
  link?: { label: string; to: string };
}

const QUICK_PROMPTS = [
  'Find workers near me',
  'How do I book a service?',
  'Demo login accounts',
  'Are workers penalized?',
  'AI photo estimate',
];

function getBotReply(query: string, role?: string): { text: string; link?: { label: string; to: string } } {
  const q = query.toLowerCase();

  if (q.includes('near') || q.includes('location') || q.includes('gps') || q.includes('detect')) {
    return {
      text: 'Open Find Services and click "Detect My Location". We calculate real distances, drop a blue marker on the map, and sort nearby cooperative workers closest-first.',
      link: { label: 'Open Find Services', to: role === 'customer' ? '/customer/services' : '/login' },
    };
  }
  if (q.includes('book') || q.includes('request') || q.includes('hire')) {
    return {
      text: 'Choose a service category, describe the issue, optionally upload a photo for a preliminary estimate, inspect explainable worker recommendations, and confirm your time slot.',
      link: { label: 'Start New Request', to: role === 'customer' ? '/customer/request' : '/services' },
    };
  }
  if (q.includes('estimate') || q.includes('quote') || q.includes('photo') || q.includes('price') || q.includes('ai')) {
    return {
      text: 'You can upload a problem photo in New Request to get a clearly labelled preliminary AI-assisted estimate with assumptions and follow-up questions. A human worker or admin must approve it before it becomes official.',
      link: { label: 'Try AI Estimate', to: role === 'customer' ? '/customer/request' : '/login' },
    };
  }
  if (q.includes('penal') || q.includes('decline') || q.includes('reject') || q.includes('worker')) {
    return {
      text: 'Workers are never charged or penalized for declining unsuitable job offers. Lower active workloads also receive a fairness boost in matching.',
      link: { label: 'Worker Portal', to: role === 'worker' ? '/worker' : '/register?role=worker' },
    };
  }
  if (q.includes('demo') || q.includes('login') || q.includes('password') || q.includes('account')) {
    return {
      text: 'Demo accounts:\n• Admin: admin@gigconnect.coop / Admin@123\n• Customer: customer@gigconnect.coop / Customer@123\n• Worker: worker@gigconnect.coop / Worker@123',
      link: { label: 'Go to Login', to: '/login' },
    };
  }
  if (q.includes('dispute') || q.includes('complaint') || q.includes('proof')) {
    return {
      text: 'Workers upload before-and-after completion photos. If something looks wrong, raise a dispute inside the booking so a human cooperative admin can review evidence and resolve it.',
      link: { label: 'How It Works', to: '/how-it-works' },
    };
  }
  if (q.includes('equity') || q.includes('welfare') || q.includes('fair') || q.includes('admin')) {
    return {
      text: 'Cooperative admins can audit job distribution fairness (Gini index), review explainable welfare early-warning alerts, and explore locality demand forecasts.',
      link: { label: 'Open Equity Audit', to: role === 'admin' ? '/admin/equity' : '/login' },
    };
  }
  if (q.includes('language') || q.includes('telugu') || q.includes('hindi') || q.includes('voice')) {
    return {
      text: 'Switch between English, తెలుగు (Telugu), and हिन्दी (Hindi) from the language selector in the top bar. You can also use voice search on Find Services.',
    };
  }
  return {
    text: 'I can help you find nearby workers, book a service, generate a preliminary photo estimate, check demo logins, or explain how fair matching and disputes work. Pick a quick topic below!',
  };
}

export const HelpBot: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 1,
      from: 'bot',
      text: 'Namaste! I am your GIG CONNECT helper. Ask me about booking a service, finding nearby workers, demo accounts, or how our cooperative works.',
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendText = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const reply = getBotReply(clean, user?.role);
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), from: 'user', text: clean },
      { id: Date.now() + 1, from: 'bot', text: reply.text, link: reply.link },
    ]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendText(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open && (
        <div className="mb-3 flex h-[430px] w-[340px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-[#D6D3D1] bg-white shadow-[0_20px_50px_rgba(28,25,23,0.18)]">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#14532D] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/25 ring-1 ring-emerald-300/30">
                <Bot className="h-4 w-4 text-emerald-100" />
              </div>
              <div>
                <p className="font-display text-sm font-semibold leading-tight">Cooperative Helper</p>
                <p className="text-[10px] text-emerald-200">Quick local guide • Online</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-emerald-200 transition-colors hover:bg-emerald-800 hover:text-white"
              aria-label="Close help bot"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF8F4] p-3.5">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.from === 'user'
                      ? 'bg-[#14532D] text-white'
                      : 'border border-stone-200 bg-white text-[#1C1917]'
                  }`}
                >
                  {m.text}
                  {m.link && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigate(m.link!.to);
                      }}
                      className="mt-2 block rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#14532D] hover:bg-emerald-100"
                    >
                      {m.link.label} →
                    </button>
                  )}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-stone-200 bg-white px-3 py-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendText(prompt)}
                className="shrink-0 rounded-full border border-stone-200 bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-medium text-[#1C1917] transition-colors hover:border-[#14532D] hover:bg-emerald-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-stone-200 bg-white p-2.5">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 rounded-lg border border-stone-300 bg-[#FAF8F4] px-3 py-1.5 text-xs focus:border-[#14532D] focus:outline-none"
            />
            <button
              type="submit"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#14532D] text-white transition-colors hover:bg-[#0f3f22]"
              aria-label="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close help assistant' : 'Open help assistant'}
        className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-[#14532D] text-white shadow-[0_10px_28px_rgba(20,83,45,0.35)] transition-all duration-200 hover:scale-105 hover:bg-[#0f3f22] active:scale-95"
      >
        {!open && (
          <span className="absolute right-0.5 top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#F59E0B]" />
        )}
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
};
