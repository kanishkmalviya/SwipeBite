import { useState } from 'react';
import { BarChart3, Send, Sparkles } from 'lucide-react';
import { aiService } from '../../services/aiService';
import { handleApiError } from '../../services/api/apiErrorHandler';
import type { AiChatMessage } from '../../types/ai.types';

const ADMIN_PROMPTS = [
  'What is our total revenue and collected payments?',
  'Show order status summary and cancellation rate',
  'Which restaurants have the most orders?',
  'Show payment and delivery analytics',
];

export function AdminAnalyticsAssistant() {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Ask natural-language questions about SwipeBite revenue, orders, top restaurants, payments, and deliveries.',
    },
  ]);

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
      const res = await aiService.sendAdminMessage({ message: trimmed, history });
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
    <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
              Admin AI Analytics Assistant
              <Sparkles className="h-4 w-4 text-brand-500" />
            </h2>
            <p className="text-xs text-slate-500">
              MCP-backed live database aggregations (never estimated)
            </p>
          </div>
        </div>
      </div>

      <div className="mb-3 max-h-72 space-y-2.5 overflow-y-auto rounded-2xl bg-slate-50 p-3.5 text-sm">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-800'
              }`}
            >
              {msg.content}
            </div>
            {msg.toolsUsed && msg.toolsUsed.length > 0 && (
              <span className="mt-1 text-[10px] text-slate-400">
                MCP Tools: {msg.toolsUsed.join(', ')}
              </span>
            )}
          </div>
        ))}
        {isSending && (
          <div className="text-xs text-slate-400">Querying SwipeBite MCP Analytics...</div>
        )}
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {ADMIN_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={isSending}
            onClick={() => void sendMessage(q)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:border-brand-300 hover:text-brand-600"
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
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about revenue, orders, top restaurants, payments..."
          className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-600 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          <span>Ask</span>
        </button>
      </form>
    </div>
  );
}
