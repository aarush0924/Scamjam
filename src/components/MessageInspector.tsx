import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  HelpCircle,
  Link2Off,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { CHANNEL_META } from '../data/examples.ts';
import type { EvidenceItem, MonitorMessage } from '../types.ts';
import {
  buildMessageSegments,
  tokenizeInactiveLinks,
  verifyEvidenceAgainstMessage,
} from '../utils/textSegments.ts';
import { ChannelIcon } from './ChannelIcon.tsx';

interface MessageInspectorProps {
  message: MonitorMessage | null;
  onBackMobile: () => void;
  onRetry: (id: string) => void;
}

function InertText({ text }: { text: string }) {
  const tokens = useMemo(() => tokenizeInactiveLinks(text), [text]);

  return (
    <>
      {tokens.map((token, idx) =>
        token.type === 'inactive-link' ? (
          <span
            key={idx}
            title="Links are kept inactive for your safety"
            className="font-mono-data text-[0.92em] text-[#525660] dark:text-[#A1A9B8] underline decoration-dotted decoration-[#9CA3AF] dark:decoration-[#6B7280] underline-offset-4 break-all select-all"
          >
            {token.value}
            <span className="text-[11px] font-sans text-[#727782] dark:text-[#7C8596] ml-1 select-none">
              (inactive link)
            </span>
          </span>
        ) : (
          <span key={idx}>{token.value}</span>
        )
      )}
    </>
  );
}

export function MessageInspector({
  message,
  onBackMobile,
  onRetry,
}: MessageInspectorProps) {
  const [pinnedEvidenceId, setPinnedEvidenceId] = useState<string | null>(null);
  const [hoveredEvidenceId, setHoveredEvidenceId] = useState<string | null>(null);

  const inlinePhraseRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setPinnedEvidenceId(null);
    setHoveredEvidenceId(null);
  }, [message?.id]);

  const activeEvidenceId = hoveredEvidenceId ?? pinnedEvidenceId;

  const verifiedEvidence: EvidenceItem[] = useMemo(() => {
    if (!message || message.analysisState !== 'done' || !message.analysis) {
      return [];
    }
    return verifyEvidenceAgainstMessage(message.text, message.analysis.evidence);
  }, [message]);

  const messageSegments = useMemo(() => {
    if (!message) return [];
    return buildMessageSegments(message.text, verifiedEvidence);
  }, [message, verifiedEvidence]);

  if (!message) {
    return (
      <div className="bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-8 text-center">
        <p className="font-display text-base font-semibold text-[#17191E] dark:text-[#F3F4F6]">
          Select a message from the Demo Feed
        </p>
        <p className="text-sm text-[#525660] dark:text-[#A1A9B8] mt-1">
          Or send a test message to inspect exact phrases and recommended next steps.
        </p>
      </div>
    );
  }

  const channelMeta = CHANNEL_META[message.channel];
  const isWarning =
    message.analysisState === 'done' &&
    message.analysis?.status === 'Warning signs found';

  function handlePhraseClick(evidenceId: string) {
    const next = pinnedEvidenceId === evidenceId ? null : evidenceId;
    setPinnedEvidenceId(next);
    if (next) {
      const cardEl = cardRefs.current[next];
      cardEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function handleEvidenceCardClick(evidenceId: string) {
    const next = pinnedEvidenceId === evidenceId ? null : evidenceId;
    setPinnedEvidenceId(next);
    if (next) {
      const phraseEl = inlinePhraseRefs.current[next];
      phraseEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  return (
    <article
      aria-label="Message analysis"
      className="bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl overflow-hidden"
    >
      {/* Top metadata bar with mobile back button */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-[#EFECE6] dark:border-[#222936] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 px-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Demo Feed</span>
          </button>

          <div className="hidden lg:flex items-center gap-2 text-xs text-[#525660] dark:text-[#A1A9B8] min-w-0">
            <ChannelIcon channel={message.channel} className="w-4 h-4 shrink-0" />
            <span className="font-medium text-[#17191E] dark:text-[#F3F4F6] shrink-0">
              {channelMeta.label}
            </span>
            <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#4B5563]">
              ·
            </span>
            <span className="truncate">{message.sender}</span>
            <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#4B5563]">
              ·
            </span>
            <span className="font-mono-data text-[#727782] dark:text-[#7C8596] shrink-0">
              {message.receivedAt}
            </span>
          </div>
        </div>

        <span className="text-xs text-[#727782] dark:text-[#7C8596] whitespace-nowrap">
          Simulated demo message
        </span>
      </div>

      {/* Mobile sender metadata row */}
      <div className="lg:hidden px-4 py-2.5 bg-[#FAF8F5] dark:bg-[#1C212C] border-b border-[#EFECE6] dark:border-[#222936] flex items-center gap-2 text-xs text-[#525660] dark:text-[#A1A9B8] overflow-hidden">
        <ChannelIcon channel={message.channel} className="w-3.5 h-3.5 shrink-0" />
        <span className="font-medium text-[#17191E] dark:text-[#F3F4F6] shrink-0">
          {channelMeta.shortLabel}
        </span>
        <span aria-hidden="true">·</span>
        <span className="truncate">{message.sender}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono-data shrink-0">{message.receivedAt}</span>
      </div>

      <div className="p-4 sm:p-6 space-y-6">
        {/* 1. IMMEDIATE NEXT STEP FIRST */}
        {message.analysisState === 'checking' && (
          <section
            aria-live="polite"
            className="bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4 sm:p-5"
          >
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#17191E] dark:text-[#F3F4F6]">
              <Loader2
                className="w-4 h-4 animate-spin text-[#1D4ED8] dark:text-[#60A5FA]"
                aria-hidden="true"
              />
              <span>Checking…</span>
            </div>
            <div className="mt-3 space-y-2 animate-pulse" aria-hidden="true">
              <div className="h-3.5 bg-[#E6E1D8] dark:bg-[#272E3B] rounded w-5/6" />
              <div className="h-3.5 bg-[#E6E1D8] dark:bg-[#272E3B] rounded w-2/3" />
            </div>
          </section>
        )}

        {message.analysisState === 'error' && (
          <section
            role="alert"
            className="bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h2 className="font-display text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6]">
                Could not finish checking this message
              </h2>
              <p className="text-sm text-[#525660] dark:text-[#A1A9B8] mt-1">
                {message.errorMessage ||
                  'Please retry the check before responding to or paying this sender.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRetry(message.id)}
              className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1C212C]"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </section>
        )}

        {message.analysisState === 'done' && message.analysis && (
          <section
            aria-label="Immediate next step"
            className={`rounded-xl p-4 sm:p-5 border ${
              isWarning
                ? 'bg-[#FFFBEB] dark:bg-[#261909] border-[#F59E0B]/45 dark:border-[#D97706]/50'
                : 'bg-[#FAF8F5] dark:bg-[#1C212C] border-[#E6E1D8] dark:border-[#272E3B]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                {message.analysis.status === 'Warning signs found' && (
                  <AlertTriangle
                    className="w-4 h-4 text-[#D97706] dark:text-[#F59E0B] shrink-0"
                    aria-hidden="true"
                  />
                )}
                {message.analysis.status === 'Needs more context' && (
                  <HelpCircle
                    className="w-4 h-4 text-[#525660] dark:text-[#A1A9B8] shrink-0"
                    aria-hidden="true"
                  />
                )}
                {message.analysis.status === 'No clear warning signs' && (
                  <ShieldCheck
                    className="w-4 h-4 text-[#525660] dark:text-[#A1A9B8] shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`text-sm font-semibold ${
                    isWarning
                      ? 'text-[#92400E] dark:text-[#FBBF24]'
                      : 'text-[#17191E] dark:text-[#F3F4F6]'
                  }`}
                >
                  {message.analysis.status}
                </span>
                <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#4B5563]">
                  ·
                </span>
                <span className="text-sm text-[#525660] dark:text-[#A1A9B8]">
                  {message.analysis.scamType}
                </span>
              </div>
            </div>

            <div className="mt-3">
              <h2 className="font-display text-xs font-semibold uppercase tracking-wide text-[#525660] dark:text-[#A1A9B8]">
                Immediate next step
              </h2>
              <p className="mt-1 text-base font-medium leading-relaxed text-[#17191E] dark:text-[#F3F4F6]">
                {message.analysis.nextStep}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#525660] dark:text-[#A1A9B8]">
                {message.analysis.cautionNote}
              </p>
            </div>
          </section>
        )}

        {/* 2. SIGNATURE INTERACTION: MESSAGE BODY WITH INTERACTIVE HIGHLIGHTS */}
        <section aria-label="Incoming message text">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <h3 className="font-display text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6]">
              {message.subject ? message.subject : 'Incoming message'}
            </h3>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#727782] dark:text-[#7C8596]">
              <Link2Off className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Links inactive</span>
            </span>
          </div>

          <div className="bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4 sm:p-5 text-[15px] leading-[1.7] text-[#17191E] dark:text-[#F3F4F6] whitespace-pre-wrap break-words">
            {messageSegments.map((segment, index) => {
              if (segment.type === 'plain' || !segment.evidence) {
                return <InertText key={`plain-${index}`} text={segment.text} />;
              }

              const ev = segment.evidence;
              const isActive = activeEvidenceId === ev.id;

              const highlightClasses = isWarning
                ? isActive
                  ? 'bg-[#FDE68A] dark:bg-[#92400E]/85 text-[#78350F] dark:text-[#FEF3C7] ring-2 ring-[#D97706] dark:ring-[#F59E0B] border-b-2 border-[#B45309] dark:border-[#FBBF24]'
                  : 'bg-[#FEF3C7] dark:bg-[#78350F]/65 text-[#78350F] dark:text-[#FEF3C7] border-b-2 border-[#D97706] dark:border-[#F59E0B] hover:bg-[#FDE68A] dark:hover:bg-[#92400E]/85'
                : isActive
                  ? 'bg-[#BFDBFE] dark:bg-[#1E40AF]/80 text-[#1E3A8A] dark:text-[#EFF6FF] ring-2 ring-[#1D4ED8] dark:ring-[#60A5FA] border-b-2 border-[#1D4ED8] dark:border-[#93C5FD]'
                  : 'bg-[#DBEAFE]/75 dark:bg-[#1E3A8A]/50 text-[#1E3A8A] dark:text-[#DBEAFE] border-b-2 border-[#3B82F6] dark:border-[#60A5FA] hover:bg-[#BFDBFE] dark:hover:bg-[#1E40AF]/75';

              const badgeClasses = isWarning
                ? 'bg-[#D97706] text-white'
                : 'bg-[#1D4ED8] dark:bg-[#2563EB] text-white';

              return (
                <button
                  key={ev.id}
                  ref={(el) => {
                    inlinePhraseRefs.current[ev.id] = el;
                  }}
                  type="button"
                  onClick={() => handlePhraseClick(ev.id)}
                  onMouseEnter={() => setHoveredEvidenceId(ev.id)}
                  onMouseLeave={() => setHoveredEvidenceId(null)}
                  aria-pressed={pinnedEvidenceId === ev.id}
                  className={`inline text-left rounded-sm px-1 py-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${highlightClasses}`}
                >
                  <InertText text={segment.text} />
                  <sup
                    className={`ml-1 inline-flex items-center justify-center w-4 h-4 text-[10px] font-bold rounded-sm align-middle ${badgeClasses}`}
                  >
                    {segment.evidenceIndex}
                  </sup>
                </button>
              );
            })}
          </div>

          {verifiedEvidence.length > 0 && (
            <p className="mt-2 text-xs text-[#727782] dark:text-[#7C8596]">
              Select any highlighted phrase above or below to see what it is asking you to do.
            </p>
          )}
        </section>

        {/* 3. UP TO THREE EXACT PHRASES & WHAT EACH ASKS THE USER TO DO */}
        {message.analysisState === 'done' && message.analysis && (
          <section aria-label="Highlighted phrases">
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <h3 className="font-display text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6]">
                What the message is asking you to do
              </h3>
              {verifiedEvidence.length > 0 && (
                <span className="text-xs text-[#727782] dark:text-[#7C8596] font-mono-data">
                  {verifiedEvidence.length}{' '}
                  {verifiedEvidence.length === 1 ? 'phrase' : 'phrases'}
                </span>
              )}
            </div>

            {verifiedEvidence.length === 0 ? (
              <div className="bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4 text-sm text-[#525660] dark:text-[#A1A9B8]">
                No specific payment or pressure phrases were flagged in this message.
              </div>
            ) : (
              <div className="space-y-2.5">
                {verifiedEvidence.map((ev, idx) => {
                  const isActive = activeEvidenceId === ev.id;
                  const isPinned = pinnedEvidenceId === ev.id;

                  return (
                    <button
                      key={ev.id}
                      ref={(el) => {
                        cardRefs.current[ev.id] = el;
                      }}
                      type="button"
                      onClick={() => handleEvidenceCardClick(ev.id)}
                      onMouseEnter={() => setHoveredEvidenceId(ev.id)}
                      onMouseLeave={() => setHoveredEvidenceId(null)}
                      aria-pressed={isPinned}
                      className={`w-full text-left rounded-xl border p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                        isActive
                          ? isWarning
                            ? 'bg-[#FFFBEB] dark:bg-[#261909] border-[#D97706] dark:border-[#F59E0B]'
                            : 'bg-[#EFF6FF]/75 dark:bg-[#1E3A8A]/30 border-[#1D4ED8] dark:border-[#3B82F6]'
                          : 'bg-white dark:bg-[#151921] border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#FAF8F5] dark:hover:bg-[#1C212C]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 inline-flex items-center justify-center w-6 h-6 text-xs font-bold rounded-md shrink-0 font-mono-data ${
                            isWarning
                              ? 'bg-[#FEF3C7] dark:bg-[#78350F]/70 text-[#92400E] dark:text-[#FBBF24]'
                              : 'bg-[#DBEAFE] dark:bg-[#1E3A8A]/60 text-[#1E3A8A] dark:text-[#DBEAFE]'
                          }`}
                        >
                          {idx + 1}
                        </span>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p className="text-sm font-medium text-[#17191E] dark:text-[#F3F4F6]">
                            {ev.whatItAsks}
                          </p>
                          <p className="text-xs font-mono-data text-[#525660] dark:text-[#CBD5E1] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#EFECE6] dark:border-[#272E3B] rounded-md px-2.5 py-1.5 break-words">
                            “{ev.quote}”
                          </p>
                          <p className="text-xs leading-relaxed text-[#525660] dark:text-[#A1A9B8]">
                            {ev.reason}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </article>
  );
}
