import { useState } from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { aiService } from '../../services/aiService';
import { handleApiError } from '../../services/api/apiErrorHandler';
import type { AiChatMessage } from '../../types/ai.types';

const QUICK_PROMPTS = [
  'Track my latest order',
  'Show my payment history',
  'Find pizza under ₹400',
  'Show available restaurants',
];

export function CustomerAssistantWidget() {
  const { isAuthenticated, session } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hi! I am your SwipeBite AI Assistant. Ask me to track your order, check payment status, or discover food & restaurants.',
    },
  ]);

  if (!isAuthenticated || session?.role !== 'CUSTOMER') {
    return null;
  }

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    const userMsg: AiChatMessage = { role: 'user', content: trimmed };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);

    try {
      const history = nextMessages.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await aiService.sendCustomerMessage({ message: trimmed, history });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          toolsUsed: res.toolsUsed,
          data: res.data,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: handleApiError(err).message,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 md:bottom-6 md:right-6">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open SwipeBite AI Assistant"
          className="flex items-center gap-2 rounded-full bg-brand-500 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-brand-600 focus:outline-none"
        >
          <Sparkles className="h-4 w-4" />
          <span>Ask AI</span>
        </button>
      ) : (
        <div className="flex h-[480px] w-[340px] sm:w-[380px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-brand-500 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <div>
                <p className="text-sm font-extrabold leading-tight">SwipeBite AI</p>
                <p className="text-[11px] text-white/85">MCP-powered order &amp; food assistant</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close AI Assistant"
              className="rounded-full p-1 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-brand-500 text-white'
                      : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  {msg.content}
                </div>
                {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                  <span className="mt-1 text-[10px] text-slate-400">
                    MCP: {msg.toolsUsed.join(', ')}
                  </span>
                )}
              </div>
            ))}
            {isSending && (
              <div className="text-xs text-slate-400">Thinking with SwipeBite MCP...</div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-3 py-2 bg-slate-50/70">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => void sendMessage(q)}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-brand-300 hover:text-brand-600"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-slate-200 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about orders, payments, food..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send message"
              className="rounded-xl bg-brand-500 p-2.5 text-white hover:bg-brand-600 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
