import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Loader2,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { CHANNEL_META } from '../data/examples.ts';
import type { ChatRequestPayload, ChatTurn, MonitorMessage } from '../types.ts';

interface ScamAssistantWidgetProps {
  activeMessage: MonitorMessage | null;
}

const STARTER_PROMPTS = [
  'How do I verify this safely?',
  'Why might this be a scam?',
  'What if I already replied or paid?',
];

export function ScamAssistantWidget({ activeMessage }: ScamAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      scrollContainerRef.current?.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [turns, isSending, isOpen]);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  function buildActiveContext(): ChatRequestPayload['activeMessage'] | undefined {
    if (!activeMessage) return undefined;
    return {
      channel: activeMessage.channel,
      sender: activeMessage.sender,
      subject: activeMessage.subject,
      text: activeMessage.text,
      status: activeMessage.analysis?.status,
      scamType: activeMessage.analysis?.scamType,
      nextStep: activeMessage.analysis?.nextStep,
    };
  }

  async function sendQuestion(questionText: string, existingTurns?: ChatTurn[]) {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    const baseTurns = (existingTurns ?? turns).filter((t) => !t.error);
    const userTurn: ChatTurn = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextTurns = [...baseTurns, userTurn];
    setTurns(nextTurns);
    setInput('');
    setLastFailedPrompt(null);
    setIsSending(true);

    try {
      const payload: ChatRequestPayload = {
        messages: nextTurns.map((t) => ({ role: t.role, text: t.text })),
        activeMessage: buildActiveContext(),
      };

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(
          data.error || 'Assistant could not respond right now. Please try again.'
        );
      }

      const assistantTurn: ChatTurn = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
      };
      setTurns((prev) => [...prev, assistantTurn]);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Assistant could not respond right now. Please try again.';
      setLastFailedPrompt(trimmed);
      setTurns((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: message,
          error: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void sendQuestion(input);
  }

  function handleRetry() {
    if (!lastFailedPrompt || isSending) return;
    // Remove trailing failed user + error turns before retrying cleanly
    const cleaned = turns.slice(0, Math.max(0, turns.length - 2));
    void sendQuestion(lastFailedPrompt, cleaned);
  }

  function handleClear() {
    setTurns([]);
    setLastFailedPrompt(null);
  }

  const contextLabel = activeMessage
    ? `${CHANNEL_META[activeMessage.channel].shortLabel} · ${activeMessage.sender}`
    : 'General payment safety';

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Safety Assistant chat"
          className="min-h-[48px] px-4 py-2.5 inline-flex items-center gap-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-xl shadow-md transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0E1116]"
        >
          <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Ask assistant</span>
        </button>
      ) : (
        <section
          aria-label="Safety Assistant chat"
          className="w-[calc(100vw-2rem)] sm:w-[390px] h-[min(74vh,540px)] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl shadow-xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-[#EFECE6] dark:border-[#222936] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6] truncate">
                Safety Assistant
              </h2>
              <p className="text-xs text-[#525660] dark:text-[#A1A9B8] truncate">
                {contextLabel}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {turns.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  title="Start a new chat"
                  aria-label="Reset chat"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#525660] dark:text-[#A1A9B8] hover:text-[#17191E] dark:hover:text-[#F3F4F6] hover:bg-[#FAF8F5] dark:hover:bg-[#1C212C] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Safety Assistant"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#525660] dark:text-[#A1A9B8] hover:text-[#17191E] dark:hover:text-[#F3F4F6] hover:bg-[#FAF8F5] dark:hover:bg-[#1C212C] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
          >
            {turns.length === 0 ? (
              <div className="space-y-3">
                <div className="bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-3.5 text-sm leading-relaxed text-[#17191E] dark:text-[#F3F4F6]">
                  Ask questions about the selected message, how to verify a sender safely, or what to do if you already replied.
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#525660] dark:text-[#A1A9B8]">
                    Suggested questions
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendQuestion(prompt)}
                        className="min-h-[40px] px-3 py-2 text-left text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg hover:bg-[#F3EFE9] dark:hover:bg-[#232936] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              turns.map((turn) => (
                <div
                  key={turn.id}
                  className={`flex ${
                    turn.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed border ${
                      turn.role === 'user'
                        ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border-[#DBEAFE] dark:border-[#1E40AF]/60 text-[#17191E] dark:text-[#F3F4F6]'
                        : turn.error
                          ? 'bg-[#FFFBEB] dark:bg-[#261909] border-[#F59E0B]/45 dark:border-[#D97706]/50 text-[#92400E] dark:text-[#FBBF24]'
                          : 'bg-[#FAF8F5] dark:bg-[#1C212C] border-[#E6E1D8] dark:border-[#272E3B] text-[#17191E] dark:text-[#F3F4F6]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{turn.text}</p>
                    {turn.error && lastFailedPrompt && (
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                      >
                        <RefreshCw className="w-3 h-3" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}

            {isSending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs text-[#525660] dark:text-[#A1A9B8] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B]">
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-[#1D4ED8] dark:text-[#60A5FA]"
                    aria-hidden="true"
                  />
                  <span>Thinking…</span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-[#EFECE6] dark:border-[#222936] flex items-center gap-2 shrink-0 bg-white dark:bg-[#151921]"
          >
            <label htmlFor="assistant-chat-input" className="sr-only">
              Ask a safety question
            </label>
            <input
              ref={inputRef}
              id="assistant-chat-input"
              type="text"
              maxLength={1500}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about this message…"
              className="flex-1 min-h-[44px] px-3 py-2 text-sm text-[#17191E] dark:text-[#F3F4F6] placeholder:text-[#727782] dark:placeholder:text-[#7C8596] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus:ring-[#3B82F6]"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] disabled:opacity-45 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
