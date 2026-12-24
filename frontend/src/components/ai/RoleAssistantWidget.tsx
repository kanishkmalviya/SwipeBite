import { memo, useEffect, useState } from 'react';
import { Bot, Check, Copy, Send, Sparkles, Trash2, X } from 'lucide-react';
import { handleApiError } from '../../services/api/apiErrorHandler';
import type { AiChatMessage, AiChatRequest, AiChatResponse } from '../../types/ai.types';

interface RoleAssistantWidgetProps {
  title: string;
  subtitle: string;
  welcomeMessage: string;
  quickPrompts: string[];
  accentBgClass?: string;
  headerExtra?: React.ReactNode;
  statusBanner?: React.ReactNode;
  onSend: (payload: AiChatRequest) => Promise<AiChatResponse>;
}

function formatAssistantText(text: string): string {
  return text
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^\*\s+/gm, '• ');
}

export const RoleAssistantWidget = memo(function RoleAssistantWidget({
  title,
  subtitle,
  welcomeMessage,
  quickPrompts,
  accentBgClass = 'bg-brand-500 hover:bg-brand-600',
  headerExtra,
  statusBanner,
  onSend,
}: RoleAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [messages, setMessages] = useState<AiChatMessage[]>([
    { role: 'assistant', content: welcomeMessage },
  ]);

  const headerBg = accentBgClass.split(' ')[0];

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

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
      const res = await onSend({ message: trimmed, history });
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
        { role: 'assistant', content: handleApiError(err).message },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleCopy = async (content: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleClear = () => {
    setMessages([{ role: 'assistant', content: welcomeMessage }]);
  };

  return (
    <div
      className="fixed bottom-20 right-4 z-50 md:bottom-6 md:right-6"
      style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={`Open ${title}`}
          aria-expanded={isOpen}
          className={`flex items-center gap-2 rounded-full border border-white/25 px-4 py-3 text-sm font-bold text-white shadow-lg backdrop-blur-md transition-all duration-200 max-md:opacity-100 md:opacity-75 md:hover:opacity-100 hover:-translate-y-1 hover:scale-[1.03] hover:shadow-2xl focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:ring-offset-2 ${accentBgClass}`}
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>Ask AI</span>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label={title}
          className="ai-panel-enter glass-panel flex h-[480px] max-h-[calc(100vh-7rem)] w-[340px] max-w-[calc(100vw-2rem)] sm:w-[380px] flex-col overflow-hidden rounded-3xl border border-slate-200/80 shadow-2xl"
        >
          <div className={`flex items-center justify-between px-4 py-3 text-white ${headerBg}`}>
            <div className="flex items-center gap-2 min-w-0">
              <Bot className="h-5 w-5 shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold leading-tight">{title}</p>
                <p className="truncate text-[11px] text-white/85">{subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {headerExtra}
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear conversation"
                title="Clear conversation"
                className="rounded-full p-1.5 hover:bg-white/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={`Close ${title}`}
                className="rounded-full p-1.5 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {statusBanner}

          <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 text-sm">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`group flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 whitespace-pre-wrap shadow-sm ${
                    msg.role === 'user'
                      ? `${headerBg} text-white`
                      : 'border border-slate-200/70 bg-white text-slate-800'
                  }`}
                >
                  {msg.role === 'assistant' ? formatAssistantText(msg.content) : msg.content}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                    <span className="text-[10px] text-slate-400">
                      MCP: {msg.toolsUsed.join(', ')}
                    </span>
                  )}
                  {msg.role === 'assistant' && idx > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleCopy(msg.content, idx)}
                      aria-label="Copy response"
                      className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-600"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {isSending && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400 [animation-delay:0.12s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400 [animation-delay:0.24s]" />
                <span className="ml-1">Thinking with SwipeBite MCP...</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 bg-slate-50/70 px-3 py-2">
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => void sendMessage(q)}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-brand-300 hover:text-brand-600 disabled:opacity-50"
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
            className="flex items-center gap-2 border-t border-slate-200 bg-white/90 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything..."
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send message"
              className={`rounded-xl p-2.5 text-white disabled:opacity-50 ${accentBgClass}`}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
});
