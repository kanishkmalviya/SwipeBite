import { memo, useEffect, useRef, useState } from 'react';
import { Bot, Check, Copy, Mic, MicOff, Send, Sparkles, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { handleApiError } from '../../services/api/apiErrorHandler';
import type { AiChatMessage, AiChatRequest, AiChatResponse } from '../../types/ai.types';

interface RoleAssistantWidgetProps {
  title: string;
  subtitle: string;
  welcomeMessage: string;
  quickPrompts?: string[];
  accentBgClass?: string;
  headerExtra?: React.ReactNode;
  statusBanner?: React.ReactNode;
  onSend: (payload: AiChatRequest) => Promise<AiChatResponse>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function formatAssistantText(text: string): string {
  return text
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^\*\s+/gm, '• ');
}

function renderInlineBoldAndCode(line: string) {
  const parts = line.split(/(\*\*.*?\*\*|`.*?`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={i} className="rounded bg-slate-100 px-1 py-0.5 text-[12px] font-mono text-slate-800">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function renderFormattedMessage(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((raw, idx) => {
        const line = raw.trimEnd();
        if (!line.trim()) {
          return <div key={idx} className="h-1" />;
        }
        if (/^#{1,6}\s+/.test(line)) {
          const heading = line.replace(/^#{1,6}\s+/, '');
          return (
            <p key={idx} className="pt-1 text-[13px] font-extrabold text-slate-900">
              {renderInlineBoldAndCode(heading)}
            </p>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          const item = line.replace(/^[-*•]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
              <span>{renderInlineBoldAndCode(item)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBoldAndCode(line)}</p>;
      })}
    </div>
  );
}

export const RoleAssistantWidget = memo(function RoleAssistantWidget({
  title,
  subtitle,
  welcomeMessage,
  accentBgClass = 'bg-brand-500 hover:bg-brand-600',
  headerExtra,
  statusBanner,
  onSend,
}: RoleAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [messages, setMessages] = useState<AiChatMessage[]>([
    { role: 'assistant', content: welcomeMessage },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const userScrolledUpRef = useRef(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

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

  // Smart auto-scroll: scroll to latest message unless user manually scrolled up
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || userScrolledUpRef.current) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isSending]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    userScrolledUpRef.current = distanceFromBottom > 60;
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    userScrolledUpRef.current = false;
    const userMsg: AiChatMessage = { role: 'user', content: trimmed };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);

    try {
      const history = nextMessages.slice(-4).map((m) => ({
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

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Voice input is not supported in this browser. Please type your message.' },
      ]);
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setInput((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const toggleSpeak = (content: string, idx: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingIdx === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(formatAssistantText(content));
    utterance.rate = 1.0;
    utterance.onend = () => setSpeakingIdx(null);
    utterance.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utterance);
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
    userScrolledUpRef.current = false;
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
          className={`group relative flex items-center gap-2.5 rounded-full border border-white/30 px-4 py-3 text-sm font-bold text-white shadow-xl backdrop-blur-md transition-all duration-200 max-md:opacity-100 md:opacity-80 md:hover:opacity-100 hover:-translate-y-1 hover:scale-[1.04] hover:shadow-2xl focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:ring-offset-2 ${accentBgClass}`}
        >
          <span className="relative flex h-5 w-5 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-white/30 opacity-75" />
            <Sparkles className="relative h-4 w-4" />
          </span>
          <span>Ask AI</span>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label={title}
          className="ai-panel-enter glass-panel flex h-[500px] max-h-[calc(100vh-7rem)] w-[340px] max-w-[calc(100vw-2rem)] sm:w-[390px] flex-col overflow-hidden rounded-3xl border border-slate-200/80 shadow-2xl"
        >
          <div className={`flex items-center justify-between px-4 py-3 text-white ${headerBg}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 shadow-inner">
                <Bot className={`h-4 w-4 ${isSending ? 'animate-spin' : ''}`} />
              </div>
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

          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 text-sm"
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`group flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-sm ${
                    msg.role === 'user'
                      ? `${headerBg} whitespace-pre-wrap text-white`
                      : 'border border-slate-200/70 bg-white text-slate-800'
                  }`}
                >
                  {msg.role === 'assistant' ? renderFormattedMessage(msg.content) : msg.content}
                </div>
                <div className="mt-1 flex items-center gap-2.5">
                  {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                    <span className="text-[10px] text-slate-400">
                      MCP: {msg.toolsUsed.join(', ')}
                    </span>
                  )}
                  {msg.role === 'assistant' && idx > 0 && (
                    <>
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
                      <button
                        type="button"
                        onClick={() => toggleSpeak(msg.content, idx)}
                        aria-label={speakingIdx === idx ? 'Stop speaking' : 'Listen to response'}
                        className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-600"
                      >
                        {speakingIdx === idx ? (
                          <>
                            <VolumeX className="h-3 w-3 text-rose-500" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3 w-3" />
                            <span>Listen</span>
                          </>
                        )}
                      </button>
                    </>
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

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white/90 p-3"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={isListening ? 'Stop listening' : 'Start voice input'}
              title={isListening ? 'Stop listening' : 'Voice input'}
              className={`rounded-xl p-2.5 transition ${
                isListening
                  ? 'animate-pulse bg-rose-500 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isListening ? 'Listening...' : 'Ask anything...'}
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
