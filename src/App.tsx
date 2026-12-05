import { useCallback, useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { DemoFeedList } from './components/DemoFeedList.tsx';
import { MessageComposer } from './components/MessageComposer.tsx';
import { MessageInspector } from './components/MessageInspector.tsx';
import { ScamAssistantWidget } from './components/ScamAssistantWidget.tsx';
import { createInitialDemoMessages } from './data/examples.ts';
import type { Channel, MonitorMessage, ScamAnalysis, ThemeMode } from './types.ts';

function readInitialTheme(): ThemeMode {
  if (typeof document !== 'undefined') {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  }
  return 'light';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [messages, setMessages] = useState<MonitorMessage[]>(() =>
    createInitialDemoMessages()
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    () => createInitialDemoMessages()[0]?.id ?? null
  );
  const [activeFilter, setActiveFilter] = useState<Channel | 'all'>('all');
  const [mobileView, setMobileView] = useState<'feed' | 'detail'>('feed');

  const startedIdsRef = useRef<Set<string>>(new Set());

  function toggleTheme() {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        localStorage.setItem('byp-theme', next);
      } catch {
        // Ignore storage errors in restricted environments
      }
      return next;
    });
  }

  const runAnalysis = useCallback(
    async (msg: {
      id: string;
      channel: Channel;
      sender: string;
      subject?: string;
      text: string;
    }) => {
      setMessages((prev) =>
        prev.map((item) =>
          item.id === msg.id
            ? { ...item, analysisState: 'checking', errorMessage: undefined }
            : item
        )
      );

      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channel: msg.channel,
            sender: msg.sender,
            subject: msg.subject,
            text: msg.text,
          }),
        });

        const data = (await res.json()) as {
          analysis?: ScamAnalysis;
          error?: string;
        };

        if (!res.ok || !data.analysis) {
          throw new Error(
            data.error || 'Analysis could not be completed. Please try again.'
          );
        }

        setMessages((prev) =>
          prev.map((item) =>
            item.id === msg.id
              ? {
                  ...item,
                  analysisState: 'done',
                  analysis: data.analysis,
                  errorMessage: undefined,
                }
              : item
          )
        );
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : 'Analysis could not be completed. Please try again.';

        setMessages((prev) =>
          prev.map((item) =>
            item.id === msg.id
              ? {
                  ...item,
                  analysisState: 'error',
                  errorMessage,
                }
              : item
          )
        );
      }
    },
    []
  );

  // Automatically check initial simulated Demo Feed messages sequentially on mount
  useEffect(() => {
    let cancelled = false;
    const initialQueue = messages.filter(
      (msg) => msg.analysisState === 'checking' && !startedIdsRef.current.has(msg.id)
    );
    if (initialQueue.length === 0) return;

    for (const msg of initialQueue) {
      startedIdsRef.current.add(msg.id);
    }

    (async () => {
      for (const msg of initialQueue) {
        if (cancelled) break;
        await runAnalysis(msg);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [messages, runAnalysis]);

  function handleSendMessage(payload: {
    channel: Channel;
    sender: string;
    subject?: string;
    text: string;
  }) {
    const newId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newMessage: MonitorMessage = {
      id: newId,
      channel: payload.channel,
      sender: payload.sender,
      subject: payload.subject,
      text: payload.text,
      receivedAt: 'Just now',
      analysisState: 'checking',
    };

    startedIdsRef.current.add(newId);
    setMessages((prev) => [newMessage, ...prev]);
    setSelectedId(newId);
    setActiveFilter((prev) =>
      prev !== 'all' && prev !== payload.channel ? 'all' : prev
    );
    setMobileView('detail');
    void runAnalysis(newMessage);
  }

  function handleSelectMessage(id: string) {
    setSelectedId(id);
    setMobileView('detail');
  }

  function handleRetryMessage(id: string) {
    const target = messages.find((m) => m.id === id);
    if (!target) return;
    void runAnalysis(target);
  }

  function handleFocusComposer() {
    setMobileView('feed');
    window.setTimeout(() => {
      const textarea = document.getElementById(
        'test-message-input'
      ) as HTMLTextAreaElement | null;
      textarea?.focus();
      textarea?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }

  const selectedMessage =
    messages.find((m) => m.id === selectedId) ?? messages[0] ?? null;

  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#0E1116] text-[#17191E] dark:text-[#F3F4F6] flex flex-col">
      <header className="sticky top-0 z-30 h-14 bg-[#FAF8F5]/95 dark:bg-[#0E1116]/95 backdrop-blur-sm border-b border-[#E6E1D8] dark:border-[#272E3B]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <a
            href="/"
            className="font-display text-lg font-bold tracking-tight text-[#17191E] dark:text-[#F3F4F6] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
          >
            Before You Pay
          </a>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              title={
                theme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#1C212C] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {theme === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleFocusComposer}
              className="min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0E1116]"
            >
              New test
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-6 pb-24">
        <div className="lg:grid lg:grid-cols-[410px_1fr] lg:gap-6 lg:items-start">
          {/* Left column on desktop; primary feed screen on mobile */}
          <div
            className={`space-y-4 ${
              mobileView === 'detail' ? 'hidden lg:block' : 'block'
            }`}
          >
            <MessageComposer onSendMessage={handleSendMessage} />
            <DemoFeedList
              messages={messages}
              selectedId={selectedMessage?.id ?? null}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              onSelectMessage={handleSelectMessage}
              onRetryMessage={handleRetryMessage}
            />
          </div>

          {/* Right reading pane on desktop; full single-column detail screen on mobile */}
          <div
            className={`${
              mobileView === 'detail' ? 'block' : 'hidden lg:block'
            } lg:sticky lg:top-20`}
          >
            <MessageInspector
              message={selectedMessage}
              onBackMobile={() => setMobileView('feed')}
              onRetry={handleRetryMessage}
            />
          </div>
        </div>
      </main>

      <ScamAssistantWidget activeMessage={selectedMessage} />
    </div>
  );
}
