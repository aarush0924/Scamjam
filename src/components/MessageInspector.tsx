import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  Globe,
  HelpCircle,
  Link2Off,
  Loader2,
  PhoneCall,
  RefreshCw,
  SearchCheck,
  Share2,
  ShieldCheck,
  Square,
  UserCheck,
} from 'lucide-react';
import { CHANNEL_META } from '../data/examples.ts';
import { matchOfficialDirectory } from '../data/officialDirectory.ts';
import type {
  DomainVerificationResult,
  EvidenceItem,
  MonitorMessage,
  TrustedEntry,
} from '../types.ts';
import {
  buildSecondOpinionSummary,
  getTailoredChecklist,
} from '../utils/actionGuides.ts';
import { inspectLinksInText, inspectSender } from '../utils/linkInspection.ts';
import { detectPaymentRisks } from '../utils/paymentRisk.ts';
import {
  buildMessageSegments,
  tokenizeInactiveLinks,
  verifyEvidenceAgainstMessage,
} from '../utils/textSegments.ts';
import {
  evaluateTrustedContactContext,
  suggestEntryFromMessage,
} from '../utils/trustedVerify.ts';
import { ChannelIcon } from './ChannelIcon.tsx';

interface MessageInspectorProps {
  message: MonitorMessage | null;
  allowlist: TrustedEntry[];
  isSignedIn: boolean;
  onBackMobile: () => void;
  onRetry: (id: string) => void;
  onToggleHandled: (id: string) => void;
  onToggleChecklistAction: (messageId: string, actionId: string) => void;
  onOpenCallCompanion: () => void;
  onOpenAllowlist: () => void;
  onQuickAddTrusted: (entry: Omit<TrustedEntry, 'id'>) => Promise<void> | void;
  onSaveCheck?: (id: string) => Promise<void> | void;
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
  allowlist,
  isSignedIn,
  onBackMobile,
  onRetry,
  onToggleHandled,
  onToggleChecklistAction,
  onOpenCallCompanion,
  onOpenAllowlist,
  onQuickAddTrusted,
  onSaveCheck,
}: MessageInspectorProps) {
  const [pinnedEvidenceId, setPinnedEvidenceId] = useState<string | null>(null);
  const [hoveredEvidenceId, setHoveredEvidenceId] = useState<string | null>(null);
  const [showLinkDrawer, setShowLinkDrawer] = useState(false);
  const [showSharePanel, setShowSharePanel] = useState(false);
  const [redactSensitive, setRedactSensitive] = useState(true);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [domainResults, setDomainResults] = useState<
    Record<string, DomainVerificationResult>
  >({});
  const [domainLoading, setDomainLoading] = useState<Record<string, boolean>>({});
  const [domainErrors, setDomainErrors] = useState<Record<string, string>>({});
  const [savingHistory, setSavingHistory] = useState(false);
  const [quickAddingAllowlist, setQuickAddingAllowlist] = useState(false);

  const inlinePhraseRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setPinnedEvidenceId(null);
    setHoveredEvidenceId(null);
    setShowLinkDrawer(false);
    setShowSharePanel(false);
    setCopiedSummary(false);
    setDomainErrors({});
    setQuickAddingAllowlist(false);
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

  const linkFindings = useMemo(() => {
    if (!message) return [];
    return inspectLinksInText(message.text);
  }, [message]);

  const senderCheck = useMemo(() => {
    if (!message) return null;
    return inspectSender(message.sender, message.channel, message.text);
  }, [message]);

  const paymentRisks = useMemo(() => {
    if (!message) return [];
    return detectPaymentRisks(message.text);
  }, [message]);

  const directoryMatches = useMemo(() => {
    if (!message) return [];
    const hosts = linkFindings.map((f) => f.hostname);
    return matchOfficialDirectory(message.text, message.sender, hosts);
  }, [message, linkFindings]);

  const trustedContext = useMemo(() => {
    if (!message) return null;
    return evaluateTrustedContactContext(message, allowlist);
  }, [message, allowlist]);

  const checklistItems = useMemo(() => {
    if (!message || message.analysisState !== 'done') return [];
    return getTailoredChecklist(
      message.analysis?.scamType,
      message.channel,
      message.analysis?.status
    );
  }, [message]);

  const secondOpinionText = useMemo(() => {
    if (!message) return '';
    return buildSecondOpinionSummary(message, redactSensitive);
  }, [message, redactSensitive]);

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
  const isHandled = message.resolution === 'handled';
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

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

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(secondOpinionText);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = secondOpinionText;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(helper);
        if (ok) {
          setCopiedSummary(true);
          window.setTimeout(() => setCopiedSummary(false), 2000);
        }
      } catch {
        // Ignore if copy is completely restricted
      }
    }
  }

  async function handleNativeShare() {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: 'Before You Pay — Second Opinion',
        text: secondOpinionText,
      });
    } catch {
      // Ignore cancelled share sheet
    }
  }

  async function handleCheckDomainAge(hostname: string) {
    const clean = hostname.trim().toLowerCase();
    if (!clean || domainLoading[clean]) return;

    setDomainLoading((prev) => ({ ...prev, [clean]: true }));
    setDomainErrors((prev) => {
      const next = { ...prev };
      delete next[clean];
      return next;
    });

    try {
      const res = await fetch('/api/verify-domain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: clean }),
      });
      const data = (await res.json()) as DomainVerificationResult & {
        error?: string;
      };
      if (!res.ok || !data.domain) {
        throw new Error(data.error || 'Domain lookup failed.');
      }
      setDomainResults((prev) => ({ ...prev, [clean]: data }));
    } catch (err) {
      setDomainErrors((prev) => ({
        ...prev,
        [clean]: err instanceof Error ? err.message : 'Domain lookup failed.',
      }));
    } finally {
      setDomainLoading((prev) => ({ ...prev, [clean]: false }));
    }
  }

  async function handleSaveHistoryClick() {
    if (!message || !onSaveCheck || savingHistory || message.savedCheckId) return;
    setSavingHistory(true);
    try {
      await onSaveCheck(message.id);
    } finally {
      setSavingHistory(false);
    }
  }

  async function handleQuickSaveAllowlist() {
    if (!message || quickAddingAllowlist) return;
    const suggestion = suggestEntryFromMessage(message);
    if (!suggestion.value) {
      onOpenAllowlist();
      return;
    }
    setQuickAddingAllowlist(true);
    try {
      await onQuickAddTrusted({
        entryType: suggestion.entryType,
        label: suggestion.label,
        value: suggestion.value,
        safeWordHint: '',
      });
    } finally {
      setQuickAddingAllowlist(false);
    }
  }

  const sourceLabel =
    message.sourceKind === 'screenshot'
      ? 'Uploaded screenshot'
      : message.sourceKind === 'audio'
        ? 'Transcribed audio'
        : 'Simulated demo message';

  return (
    <article
      aria-label="Message analysis"
      className="bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl overflow-hidden"
    >
      {/* Top metadata bar with mobile back button and Handled control */}
      <div className="px-4 sm:px-6 py-3 border-b border-[#EFECE6] dark:border-[#222936] flex flex-wrap items-center justify-between gap-3">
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

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="hidden sm:inline text-xs text-[#727782] dark:text-[#7C8596] whitespace-nowrap">
            {sourceLabel}
          </span>

          {message.channel === 'call_transcript' && (
            <button
              type="button"
              onClick={onOpenCallCompanion}
              className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#232936] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>Call script</span>
            </button>
          )}

          {isSignedIn && message.analysisState === 'done' && onSaveCheck && (
            <button
              type="button"
              disabled={savingHistory || Boolean(message.savedCheckId)}
              onClick={() => void handleSaveHistoryClick()}
              className={`min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                message.savedCheckId
                  ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#93C5FD]'
                  : 'bg-[#FAF8F5] dark:bg-[#1C212C] border-[#E6E1D8] dark:border-[#272E3B] text-[#17191E] dark:text-[#F3F4F6] hover:bg-[#F3EFE9] dark:hover:bg-[#232936]'
              }`}
            >
              {message.savedCheckId ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{savingHistory ? 'Saving…' : 'Save check'}</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleHandled(message.id)}
            aria-pressed={isHandled}
            className={`min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
              isHandled
                ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#93C5FD]'
                : 'bg-[#FAF8F5] dark:bg-[#1C212C] border-[#E6E1D8] dark:border-[#272E3B] text-[#17191E] dark:text-[#F3F4F6] hover:bg-[#F3EFE9] dark:hover:bg-[#232936]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isHandled ? 'Handled' : 'Mark as handled'}</span>
          </button>
        </div>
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
        {message.analysisState === 'idle' && (
          <section className="bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6]">
                Ready to check this message
              </h2>
              <p className="text-sm text-[#525660] dark:text-[#A1A9B8] mt-1">
                Run a fraud check to see the recommended next step and highlighted phrases.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRetry(message.id)}
              className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1C212C]"
            >
              <span>Check message</span>
            </button>
          </section>
        )}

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

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#727782] dark:text-[#7C8596]">
                <Link2Off className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Links inactive</span>
              </span>

              <button
                type="button"
                onClick={() => setShowLinkDrawer((prev) => !prev)}
                aria-expanded={showLinkDrawer}
                className="min-h-[36px] px-2.5 py-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#232936] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <SearchCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Sender &amp; links
                  {linkFindings.length > 0 ? ` (${linkFindings.length})` : ''}
                </span>
                {showLinkDrawer ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowSharePanel((prev) => !prev)}
                aria-expanded={showSharePanel}
                className="min-h-[36px] px-2.5 py-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#232936] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Second opinion</span>
              </button>
            </div>
          </div>

          {/* Sender & Link Inspection Drawer */}
          {showLinkDrawer && senderCheck && (
            <div className="mb-3 bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4 space-y-4">
              <div>
                <h4 className="font-display text-xs font-semibold uppercase tracking-wide text-[#525660] dark:text-[#A1A9B8]">
                  Sender inspection
                </h4>
                <p className="mt-1 text-xs font-mono-data text-[#17191E] dark:text-[#F3F4F6] break-all">
                  {senderCheck.sender}
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-[#525660] dark:text-[#A1A9B8]">
                  {senderCheck.notes.map((note, idx) => (
                    <li
                      key={idx}
                      className={
                        senderCheck.hasRiskSignal && idx === 0
                          ? 'text-[#92400E] dark:text-[#FBBF24] font-medium'
                          : ''
                      }
                    >
                      · {note}
                    </li>
                  ))}
                </ul>
              </div>

              {directoryMatches.length > 0 && (
                <div className="pt-3 border-t border-[#E6E1D8] dark:border-[#272E3B]">
                  <h4 className="font-display text-xs font-semibold uppercase tracking-wide text-[#525660] dark:text-[#A1A9B8]">
                    Official organization directory match
                  </h4>
                  <div className="mt-2 space-y-2">
                    {directoryMatches.map(({ entry, lookalikeHosts }) => (
                      <div
                        key={entry.id}
                        className={`rounded-lg border p-3 text-xs space-y-1 ${
                          lookalikeHosts.length > 0
                            ? 'bg-[#FFFBEB] dark:bg-[#261909] border-[#F59E0B]/45 dark:border-[#D97706]/50'
                            : 'bg-white dark:bg-[#151921] border-[#E6E1D8] dark:border-[#272E3B]'
                        }`}
                      >
                        <p className="font-semibold text-[#17191E] dark:text-[#F3F4F6]">
                          {entry.organization} ({entry.category})
                        </p>
                        <p className="text-[#525660] dark:text-[#A1A9B8]">
                          Official domain:{' '}
                          <span className="font-mono-data text-[#17191E] dark:text-[#F3F4F6]">
                            {entry.officialDomain}
                          </span>
                          {' · '}Official support:{' '}
                          <span className="font-mono-data text-[#17191E] dark:text-[#F3F4F6]">
                            {entry.officialPhone}
                          </span>
                        </p>
                        {lookalikeHosts.length > 0 && (
                          <p className="text-[#92400E] dark:text-[#FBBF24] font-medium">
                            Lookalike mismatch: {lookalikeHosts.join(', ')} does not match official {entry.officialDomain}.
                          </p>
                        )}
                        <p className="text-[#727782] dark:text-[#7C8596]">{entry.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#E6E1D8] dark:border-[#272E3B]">
                <h4 className="font-display text-xs font-semibold uppercase tracking-wide text-[#525660] dark:text-[#A1A9B8]">
                  Detected web addresses &amp; domain age (kept inactive)
                </h4>
                {linkFindings.length === 0 ? (
                  <p className="mt-1 text-xs text-[#525660] dark:text-[#A1A9B8]">
                    No clickable URLs were detected inside the message body.
                  </p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {linkFindings.map((finding) => {
                      const hostKey = finding.hostname.toLowerCase();
                      const lookup = domainResults[hostKey];
                      const isCheckingDomain = Boolean(domainLoading[hostKey]);
                      const lookupErr = domainErrors[hostKey];

                      return (
                        <div
                          key={finding.rawUrl}
                          className={`rounded-lg border p-3 ${
                            finding.severity === 'warning' ||
                            lookup?.severity === 'warning'
                              ? 'bg-[#FFFBEB] dark:bg-[#261909] border-[#F59E0B]/45 dark:border-[#D97706]/50'
                              : 'bg-white dark:bg-[#151921] border-[#E6E1D8] dark:border-[#272E3B]'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-mono-data text-[#17191E] dark:text-[#F3F4F6] break-all">
                                {finding.defangedUrl}
                              </p>
                              <p className="text-[11px] text-[#727782] dark:text-[#7C8596] mt-0.5">
                                Host: {finding.hostname}
                              </p>
                            </div>

                            {!lookup && (
                              <button
                                type="button"
                                disabled={isCheckingDomain}
                                onClick={() =>
                                  void handleCheckDomainAge(finding.hostname)
                                }
                                className="min-h-[34px] px-2.5 py-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#DBEAFE] dark:border-[#1E40AF]/60 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                              >
                                {isCheckingDomain ? (
                                  <Loader2
                                    className="w-3 h-3 animate-spin"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Globe className="w-3 h-3" aria-hidden="true" />
                                )}
                                <span>
                                  {isCheckingDomain ? 'Looking up…' : 'Check domain age'}
                                </span>
                              </button>
                            )}
                          </div>

                          <ul className="mt-1.5 space-y-0.5 text-xs">
                            {finding.flags.map((flag, idx) => (
                              <li
                                key={idx}
                                className={
                                  finding.severity === 'warning'
                                    ? 'text-[#92400E] dark:text-[#FBBF24]'
                                    : 'text-[#525660] dark:text-[#A1A9B8]'
                                }
                              >
                                · {flag}
                              </li>
                            ))}
                          </ul>

                          {lookup && (
                            <div className="mt-2 pt-2 border-t border-[#EFECE6] dark:border-[#272E3B] text-xs space-y-0.5">
                              <p
                                className={
                                  lookup.severity === 'warning'
                                    ? 'font-medium text-[#92400E] dark:text-[#FBBF24]'
                                    : 'font-medium text-[#17191E] dark:text-[#F3F4F6]'
                                }
                              >
                                Registry check ({lookup.rootDomain}): {lookup.summary}
                              </p>
                              {(lookup.registrar || lookup.registeredAt) && (
                                <p className="text-[#727782] dark:text-[#7C8596] font-mono-data">
                                  {lookup.registeredAt
                                    ? `Created: ${lookup.registeredAt.slice(0, 10)}`
                                    : ''}
                                  {lookup.registeredAt && lookup.registrar ? ' · ' : ''}
                                  {lookup.registrar ? `Registrar: ${lookup.registrar}` : ''}
                                </p>
                              )}
                            </div>
                          )}

                          {lookupErr && (
                            <p className="mt-2 text-xs text-[#92400E] dark:text-[#FBBF24]">
                              {lookupErr}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Shareable Redaction-Friendly Second Opinion Drawer */}
          {showSharePanel && (
            <div className="mb-3 bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-xs font-semibold uppercase tracking-wide text-[#525660] dark:text-[#A1A9B8]">
                  Shareable second opinion summary
                </h4>
                <label className="inline-flex items-center gap-2 text-xs text-[#17191E] dark:text-[#F3F4F6] cursor-pointer min-h-[32px]">
                  <input
                    type="checkbox"
                    checked={redactSensitive}
                    onChange={(e) => setRedactSensitive(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8] rounded"
                  />
                  <span>Redact phone numbers, emails &amp; links</span>
                </label>
              </div>

              <pre className="text-xs font-mono-data leading-relaxed text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg p-3 whitespace-pre-wrap break-words max-h-56 overflow-y-auto">
                {secondOpinionText}
              </pre>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  className="min-h-[40px] px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy summary</span>
                    </>
                  )}
                </button>

                {canNativeShare && (
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    className="min-h-[40px] px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#17191E] dark:text-[#F3F4F6] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#232936] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Share</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Optional Screenshot Preview */}
          {message.screenshotPreviewUrl && (
            <div className="mb-3 bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-3">
              <img
                src={message.screenshotPreviewUrl}
                alt="Uploaded message screenshot"
                referrerPolicy="no-referrer"
                className="max-h-56 w-auto mx-auto rounded-lg border border-[#E6E1D8] dark:border-[#272E3B] object-contain"
              />
            </div>
          )}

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

        {/* 4. TAILORED REPORT & BLOCK CHECKLIST */}
        {message.analysisState === 'done' && checklistItems.length > 0 && (
          <section aria-label="Report and block checklist">
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <h3 className="font-display text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6]">
                Report &amp; block checklist
              </h3>
              <span className="text-xs text-[#727782] dark:text-[#7C8596] font-mono-data">
                {message.completedActions.length}/{checklistItems.length} done
              </span>
            </div>

            <div className="divide-y divide-[#EFECE6] dark:divide-[#222936] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl overflow-hidden bg-[#FAF8F5] dark:bg-[#1C212C]">
              {checklistItems.map((item) => {
                const checked = message.completedActions.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => onToggleChecklistAction(message.id, item.id)}
                    className="w-full min-h-[48px] px-4 py-3 text-left flex items-start gap-3 hover:bg-[#F3EFE9] dark:hover:bg-[#232936] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
                  >
                    {checked ? (
                      <CheckSquare
                        className="w-4 h-4 mt-0.5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <Square
                        className="w-4 h-4 mt-0.5 text-[#727782] dark:text-[#7C8596] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`text-sm leading-snug ${
                        checked
                          ? 'line-through text-[#727782] dark:text-[#7C8596]'
                          : 'text-[#17191E] dark:text-[#F3F4F6]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. PAYMENT METHOD RISK EXPLAINER */}
        {paymentRisks.length > 0 && (
          <section aria-label="Payment method risk breakdown">
            <div className="flex items-center gap-2 mb-3">
              <CreditCard
                className="w-4 h-4 text-[#525660] dark:text-[#A1A9B8]"
                aria-hidden="true"
              />
              <h3 className="font-display text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6]">
                Payment method risk breakdown
              </h3>
            </div>

            <div className="space-y-2.5">
              {paymentRisks.map((risk) => (
                <div
                  key={risk.id}
                  className={`rounded-xl border p-3.5 ${
                    risk.riskLevel === 'high'
                      ? 'bg-[#FFFBEB] dark:bg-[#261909] border-[#F59E0B]/45 dark:border-[#D97706]/50'
                      : 'bg-[#FAF8F5] dark:bg-[#1C212C] border-[#E6E1D8] dark:border-[#272E3B]'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6]">
                      {risk.methodName}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        risk.riskLevel === 'high'
                          ? 'text-[#92400E] dark:text-[#FBBF24]'
                          : 'text-[#525660] dark:text-[#A1A9B8]'
                      }`}
                    >
                      {risk.reversibility}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#525660] dark:text-[#A1A9B8]">
                    {risk.guidance}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 6. TRUSTED CONTACT & SAFE-WORD VERIFICATION */}
        {trustedContext &&
          (trustedContext.matchedEntries.length > 0 ||
            trustedContext.shouldPromptVerification) && (
            <section aria-label="Trusted contact verification">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <UserCheck
                    className="w-4 h-4 text-[#525660] dark:text-[#A1A9B8]"
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-sm font-semibold text-[#17191E] dark:text-[#F3F4F6]">
                    Trusted contact &amp; safe-word check
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={onOpenAllowlist}
                  className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                >
                  Manage allowlist ({allowlist.length})
                </button>
              </div>

              <div className="bg-[#FAF8F5] dark:bg-[#1C212C] border border-[#E6E1D8] dark:border-[#272E3B] rounded-xl p-4 space-y-3">
                {trustedContext.matchedEntries.length > 0 ? (
                  <div className="space-y-1.5">
                    {trustedContext.matchedEntries.map((match) => (
                      <div
                        key={match.id}
                        className="bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] rounded-lg px-3 py-2 text-xs"
                      >
                        <p className="font-medium text-[#17191E] dark:text-[#F3F4F6]">
                          Matches your allowlist: {match.label} ({match.value})
                        </p>
                        {match.safeWordHint && (
                          <p className="mt-1 text-[#525660] dark:text-[#A1A9B8]">
                            Safe-word reminder: {match.safeWordHint}
                          </p>
                        )}
                        <p className="mt-1 text-[#727782] dark:text-[#7C8596]">
                          Even known numbers can be spoofed—call back directly if money is requested.
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#525660] dark:text-[#A1A9B8]">
                      This sender or domain does not match any entry in your personal allowlist.
                    </span>
                    {!isWarning &&
                      message.analysisState === 'done' &&
                      suggestEntryFromMessage(message).value && (
                        <button
                          type="button"
                          disabled={quickAddingAllowlist}
                          onClick={() => void handleQuickSaveAllowlist()}
                          className="min-h-[34px] px-2.5 py-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] bg-white dark:bg-[#151921] border border-[#E6E1D8] dark:border-[#272E3B] hover:bg-[#F3EFE9] dark:hover:bg-[#232936] rounded-lg transition-colors whitespace-nowrap"
                        >
                          {quickAddingAllowlist ? 'Saving…' : 'Trust this sender'}
                        </button>
                      )}
                  </div>
                )}

                {trustedContext.shouldPromptVerification && (
                  <ul className="pt-2 border-t border-[#E6E1D8] dark:border-[#272E3B] space-y-1 text-xs text-[#525660] dark:text-[#A1A9B8]">
                    <li>
                      1. Call the person or company back on the number already saved in your contacts—never reply to a “new spare number.”
                    </li>
                    <li>
                      2. Ask for your pre-agreed family safe word or a private detail nobody could guess from social media.
                    </li>
                  </ul>
                )}
              </div>
            </section>
          )}
      </div>
    </article>
  );
}
